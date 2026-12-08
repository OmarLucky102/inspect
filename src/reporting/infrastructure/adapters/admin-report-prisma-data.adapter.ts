import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { GeneratedReportStatus, Prisma, ReportFormat } from '@prisma/client';
import { PrismaService } from '../../../database/prisma.service';
import { Role } from '../../../identity/domain/value-objects/role.enum';
import { InspectionStatus } from '../../../inspection/domain/value-objects/inspection-status.enum';
import { IAdminReportDataProvider } from '../../domain/interfaces/admin-report-data-provider.interface';
import {
  AdminReportActor,
  AdminReportAssignmentRow,
  AdminReportBankMemberRow,
  AdminReportBankSummaryRow,
  AdminReportDataset,
  AdminReportDateField,
  AdminReportFilter,
  AdminReportFiltersMeta,
  AdminReportFormat,
  AdminReportHistoryItem,
  AdminReportInspectorSummaryRow,
  AdminReportOverview,
  AdminReportRequestDetailRow,
  AdminReportStatusBreakdownItem,
  AdminReportTrendPoint,
} from '../../domain/models/admin-report.model';

interface NormalizedInspectorEntity {
  representativeId: string;
  representativeCode: string;
  userId: string | null;
  name: string;
  phone: string | null;
  email: string | null;
  governorateId: string | null;
  governorateName: string | null;
  governorateNameAr: string | null;
  cityName: string | null;
  cityNameAr: string | null;
  branchName: string | null;
  locationName: string | null;
  isActive: boolean;
}

const REQUEST_INCLUDE = {
  bank: { select: { id: true, name: true, code: true } },
  customer: { select: { fullName: true, phone: true, nationalId: true } },
  vehicle: {
    include: {
      brand: { select: { name: true } },
      model: { select: { name: true } },
      trim: { select: { name: true } },
      category: { select: { name: true } },
      color: { select: { name: true } },
    },
  },
  governorate: { select: { id: true, name: true, nameAr: true } },
  city: { select: { id: true, name: true, nameAr: true } },
  assignedRepresentative: {
    select: {
      id: true,
      firstName: true,
      lastName: true,
      representative: {
        select: { id: true, representativeId: true, name: true },
      },
    },
  },
  assignedReviewer: {
    select: { id: true, firstName: true, lastName: true },
  },
  marketingDecisions: {
    orderBy: [{ approved: 'desc' as const }, { decidedAt: 'desc' as const }],
    take: 1,
  },
  checklistItems: {
    select: { reviewDecision: true },
  },
} satisfies Prisma.InspectionRequestInclude;

type HydratedRequest = Prisma.InspectionRequestGetPayload<{
  include: typeof REQUEST_INCLUDE;
}>;

type HydratedAssignment = Prisma.InspectionAssignmentGetPayload<{
  include: {
    inspectionRequest: {
      select: {
        id: true;
        requestNumber: true;
        bank: { select: { name: true } };
      };
    };
    representative: {
      select: {
        id: true;
        firstName: true;
        lastName: true;
        representative: { select: { representativeId: true; name: true } };
      };
    };
    assigner: {
      select: { firstName: true; lastName: true };
    };
  };
}>;

@Injectable()
export class AdminReportPrismaDataAdapter implements IAdminReportDataProvider {
  private readonly logger = new Logger(AdminReportPrismaDataAdapter.name);

  constructor(private readonly prisma: PrismaService) {}

  async listReportFiltersMeta(): Promise<AdminReportFiltersMeta> {
    const [banks, representatives, governorates] = await Promise.all([
      this.prisma.bank.findMany({
        select: { id: true, name: true, code: true, isActive: true },
        orderBy: { name: 'asc' },
      }),
      this.prisma.representative.findMany({
        select: {
          id: true,
          representativeId: true,
          name: true,
          userId: true,
          isActive: true,
          governorateId: true,
          governorate: { select: { name: true, nameAr: true } },
          city: { select: { name: true, nameAr: true } },
        },
        orderBy: { representativeId: 'asc' },
      }),
      this.prisma.governorate.findMany({
        where: { isActive: true },
        select: { id: true, code: true, name: true, nameAr: true },
        orderBy: { name: 'asc' },
      }),
    ]);

    return {
      banks,
      inspectors: representatives.map((rep) => ({
        id: rep.id,
        representativeId: rep.representativeId,
        name: rep.name,
        userId: rep.userId,
        isActive: rep.isActive,
        governorateId: rep.governorateId,
        governorateName: rep.governorate?.name ?? null,
        governorateNameAr: rep.governorate?.nameAr ?? null,
        cityName: rep.city?.name ?? null,
        cityNameAr: rep.city?.nameAr ?? null,
      })),
      governorates,
    };
  }

  async buildReportDataset(
    filter: AdminReportFilter,
    actor: AdminReportActor,
  ): Promise<AdminReportDataset> {
    const actorRecord = await this.prisma.user.findUnique({
      where: { id: actor.id },
      select: { firstName: true, lastName: true, email: true },
    });

    const generatedByName = actorRecord
      ? `${actorRecord.firstName} ${actorRecord.lastName}`.trim()
      : actor.name || 'Super Admin';
    const generatedByEmail = actorRecord?.email ?? actor.email ?? null;

    if (filter.reportType === 'INSPECTORS') {
      return this.buildInspectorsReport(
        filter,
        actor.id,
        generatedByName,
        generatedByEmail,
      );
    }

    return this.buildBanksReport(
      filter,
      actor.id,
      generatedByName,
      generatedByEmail,
    );
  }

  async recordExportHistory(input: {
    actorId: string;
    fileName: string;
    format: AdminReportFormat;
    metadata: Record<string, unknown>;
  }): Promise<void> {
    try {
      const now = new Date();
      await this.prisma.generatedReport.create({
        data: {
          generatedById: input.actorId,
          fileName: input.fileName,
          format: input.format === 'csv' ? ReportFormat.CSV : ReportFormat.XLSX,
          status: GeneratedReportStatus.COMPLETED,
          data: input.metadata as Prisma.InputJsonValue,
          startedAt: now,
          completedAt: now,
        },
      });
    } catch (error) {
      this.logger.warn(
        `Unable to persist generated report audit entry: ${(error as Error).message}`,
      );
    }
  }

  async listExportHistory(limit = 20): Promise<AdminReportHistoryItem[]> {
    const rows = await this.prisma.generatedReport.findMany({
      where: {
        format: { in: [ReportFormat.XLSX, ReportFormat.CSV] },
      },
      orderBy: { createdAt: 'desc' },
      take: limit,
      include: {
        generatedBy: {
          select: { id: true, firstName: true, lastName: true, email: true },
        },
      },
    });

    return rows.map((row) => ({
      id: row.id,
      fileName: row.fileName,
      format: row.format,
      status: row.status,
      startedAt: row.startedAt,
      completedAt: row.completedAt,
      createdAt: row.createdAt,
      generatedBy: row.generatedBy,
      data:
        row.data && typeof row.data === 'object' && !Array.isArray(row.data)
          ? (row.data as Record<string, unknown>)
          : null,
    }));
  }

  private async buildInspectorsReport(
    filter: AdminReportFilter,
    actorId: string,
    generatedByName: string,
    generatedByEmail: string | null,
  ): Promise<AdminReportDataset> {
    const resolvedInspectors = await this.resolveTargetInspectors(filter);
    const targetUserIds = resolvedInspectors
      .map((i) => i.userId)
      .filter((id): id is string => Boolean(id));

    const dateBounds = this.buildDateBounds(filter.from, filter.to);
    const requestWhere = this.buildRequestWhere(filter, dateBounds);

    if (filter.scope === 'SINGLE') {
      if (targetUserIds.length > 0) {
        requestWhere.assignedRepresentativeId = targetUserIds[0];
      }
    } else {
      requestWhere.assignedRepresentativeId = { not: null };
    }

    const canFetchRequests = filter.scope === 'ALL' || targetUserIds.length > 0;

    const assignmentRequestFilter: Prisma.InspectionRequestWhereInput = {};
    if (filter.bankId) assignmentRequestFilter.bankId = filter.bankId;
    if (filter.governorateId) {
      assignmentRequestFilter.governorateId = filter.governorateId;
    }
    if (filter.status) assignmentRequestFilter.currentStatus = filter.status;

    const assignmentWhere: Prisma.InspectionAssignmentWhereInput = {
      ...(filter.scope === 'SINGLE' && targetUserIds.length > 0
        ? { representativeId: targetUserIds[0] }
        : {}),
      ...(dateBounds ? { assignedAt: dateBounds } : {}),
      ...(Object.keys(assignmentRequestFilter).length > 0
        ? { inspectionRequest: assignmentRequestFilter }
        : {}),
    };

    const [requests, assignments] = canFetchRequests
      ? await Promise.all([
          this.prisma.inspectionRequest.findMany({
            where: requestWhere,
            include: REQUEST_INCLUDE,
            orderBy: { [filter.dateField]: 'desc' },
          }),
          this.prisma.inspectionAssignment.findMany({
            where: assignmentWhere,
            include: {
              inspectionRequest: {
                select: {
                  id: true,
                  requestNumber: true,
                  bank: { select: { name: true } },
                },
              },
              representative: {
                select: {
                  id: true,
                  firstName: true,
                  lastName: true,
                  representative: {
                    select: { representativeId: true, name: true },
                  },
                },
              },
              assigner: {
                select: { firstName: true, lastName: true },
              },
            },
            orderBy: { assignedAt: 'desc' },
          }),
        ])
      : [[], []];

    const inspectorEntities = this.ensureUnregisteredInspectors(
      resolvedInspectors,
      requests,
      assignments,
      filter,
    );

    const requestRows = requests.map((req) => this.mapRequestDetailRow(req));
    const assignmentRows = assignments.map((a) => this.mapAssignmentRow(a));

    const inspectorRows = this.aggregateInspectors(
      inspectorEntities,
      requests,
      assignments,
      filter.dateField,
    );

    const overview = this.buildOverview({
      totalEntities: inspectorRows.length,
      activeEntities: inspectorRows.filter((i) => i.isActive).length,
      requests,
      assignments,
      turnaroundFromAssignment: true,
    });

    const singleTarget =
      filter.scope === 'SINGLE' ? inspectorEntities[0] : undefined;
    const targetLabel = singleTarget
      ? `${singleTarget.name} (${singleTarget.representativeCode})`
      : filter.lang === 'ar'
        ? 'جميع المفتشين'
        : 'All Inspectors';

    return {
      meta: {
        reportType: 'INSPECTORS',
        scope: filter.scope,
        targetId:
          filter.scope === 'SINGLE'
            ? (singleTarget?.representativeId ??
              filter.representativeId ??
              null)
            : null,
        targetLabel,
        from: filter.from ?? null,
        to: filter.to ?? null,
        dateField: filter.dateField,
        generatedAt: new Date(),
        generatedById: actorId,
        generatedByName,
        generatedByEmail,
        lang: filter.lang,
        appliedFilters: {
          status: filter.status ?? null,
          governorateId: filter.governorateId ?? null,
          bankId: filter.bankId ?? null,
          representativeId: filter.representativeId ?? null,
        },
      },
      overview,
      trend: this.buildTrend(requests, filter.dateField),
      statusBreakdown: this.buildStatusBreakdown(requests),
      inspectors: inspectorRows,
      banks: [],
      requests: requestRows,
      assignments: assignmentRows,
      bankMembers: [],
    };
  }

  private async buildBanksReport(
    filter: AdminReportFilter,
    actorId: string,
    generatedByName: string,
    generatedByEmail: string | null,
  ): Promise<AdminReportDataset> {
    const targetBanks = await this.resolveTargetBanks(filter);
    const dateBounds = this.buildDateBounds(filter.from, filter.to);
    const requestWhere = this.buildRequestWhere(filter, dateBounds);

    if (filter.scope === 'SINGLE' && filter.bankId) {
      requestWhere.bankId = filter.bankId;
    }

    if (filter.representativeId) {
      const resolvedRepUserId = await this.resolveSingleRepUserId(
        filter.representativeId,
      );
      if (resolvedRepUserId) {
        requestWhere.assignedRepresentativeId = resolvedRepUserId;
      } else {
        // Representative exists without a linked User account, so no requests can match
        requestWhere.id = '00000000-0000-0000-0000-000000000000';
      }
    }

    const bankIds = targetBanks.map((b) => b.id);

    const [requests, memberships] = await Promise.all([
      this.prisma.inspectionRequest.findMany({
        where: requestWhere,
        include: REQUEST_INCLUDE,
        orderBy: { [filter.dateField]: 'desc' },
      }),
      bankIds.length > 0
        ? this.prisma.bankMembership.findMany({
            where: { bankId: { in: bankIds } },
            include: {
              bank: { select: { id: true, name: true, code: true } },
              user: {
                select: {
                  id: true,
                  firstName: true,
                  lastName: true,
                  email: true,
                  phone: true,
                  role: true,
                  isActive: true,
                },
              },
            },
            orderBy: [{ bank: { name: 'asc' } }, { joinedAt: 'desc' }],
          })
        : Promise.resolve([]),
    ]);

    const bankRows = this.aggregateBanks(targetBanks, requests, memberships);
    const requestRows = requests.map((req) => this.mapRequestDetailRow(req));
    const bankMemberRows: AdminReportBankMemberRow[] = memberships.map((m) => ({
      bankId: m.bankId,
      bankCode: m.bank.code,
      bankName: m.bank.name,
      userId: m.userId,
      fullName: `${m.user.firstName} ${m.user.lastName}`.trim(),
      email: m.user.email,
      phone: m.user.phone,
      role: m.user.role,
      isPrimary: m.isPrimary,
      membershipStatus: m.status,
      userIsActive: m.user.isActive,
      joinedAt: m.joinedAt,
    }));

    const overview = this.buildOverview({
      totalEntities: bankRows.length,
      activeEntities: bankRows.filter((b) => b.isActive).length,
      requests,
      assignments: [],
      turnaroundFromAssignment: false,
    });

    const singleBank = filter.scope === 'SINGLE' ? targetBanks[0] : undefined;
    const targetLabel = singleBank
      ? `${singleBank.name} (${singleBank.code})`
      : filter.lang === 'ar'
        ? 'جميع البنوك'
        : 'All Banks';

    return {
      meta: {
        reportType: 'BANKS',
        scope: filter.scope,
        targetId: filter.scope === 'SINGLE' ? (singleBank?.id ?? null) : null,
        targetLabel,
        from: filter.from ?? null,
        to: filter.to ?? null,
        dateField: filter.dateField,
        generatedAt: new Date(),
        generatedById: actorId,
        generatedByName,
        generatedByEmail,
        lang: filter.lang,
        appliedFilters: {
          status: filter.status ?? null,
          governorateId: filter.governorateId ?? null,
          bankId: filter.bankId ?? null,
          representativeId: filter.representativeId ?? null,
        },
      },
      overview,
      trend: this.buildTrend(requests, filter.dateField),
      statusBreakdown: this.buildStatusBreakdown(requests),
      inspectors: [],
      banks: bankRows,
      requests: requestRows,
      assignments: [],
      bankMembers: bankMemberRows,
    };
  }

  private async resolveTargetInspectors(
    filter: AdminReportFilter,
  ): Promise<NormalizedInspectorEntity[]> {
    if (filter.scope === 'SINGLE') {
      const targetId = filter.representativeId!;
      const rep = await this.prisma.representative.findFirst({
        where: { OR: [{ id: targetId }, { userId: targetId }] },
        include: {
          governorate: { select: { name: true, nameAr: true } },
          city: { select: { name: true, nameAr: true } },
          user: {
            select: { id: true, firstName: true, lastName: true, email: true },
          },
        },
      });

      if (rep) {
        return [
          {
            representativeId: rep.id,
            representativeCode: rep.representativeId,
            userId: rep.userId,
            name:
              rep.name ||
              (rep.user
                ? `${rep.user.firstName} ${rep.user.lastName}`.trim()
                : rep.representativeId),
            phone: rep.phone,
            email: rep.email || rep.user?.email || null,
            governorateId: rep.governorateId,
            governorateName: rep.governorate?.name ?? null,
            governorateNameAr: rep.governorate?.nameAr ?? null,
            cityName: rep.city?.name ?? null,
            cityNameAr: rep.city?.nameAr ?? null,
            branchName: rep.branchName,
            locationName: rep.locationName,
            isActive: rep.isActive,
          },
        ];
      }

      const user = await this.prisma.user.findUnique({
        where: { id: targetId },
      });
      if (!user || user.role !== Role.REPRESENTATIVE) {
        throw new NotFoundException(
          `Inspector with ID '${targetId}' was not found`,
        );
      }

      return [
        {
          representativeId: user.id,
          representativeCode: `USR-${user.id.slice(0, 6).toUpperCase()}`,
          userId: user.id,
          name: `${user.firstName} ${user.lastName}`.trim(),
          phone: user.phone,
          email: user.email,
          governorateId: null,
          governorateName: null,
          governorateNameAr: null,
          cityName: null,
          cityNameAr: null,
          branchName: null,
          locationName: null,
          isActive: user.isActive,
        },
      ];
    }

    const [reps, repUsers] = await Promise.all([
      this.prisma.representative.findMany({
        include: {
          governorate: { select: { name: true, nameAr: true } },
          city: { select: { name: true, nameAr: true } },
          user: { select: { firstName: true, lastName: true, email: true } },
        },
        orderBy: { representativeId: 'asc' },
      }),
      this.prisma.user.findMany({
        where: { role: Role.REPRESENTATIVE },
        orderBy: { firstName: 'asc' },
      }),
    ]);

    const entities: NormalizedInspectorEntity[] = reps.map((rep) => ({
      representativeId: rep.id,
      representativeCode: rep.representativeId,
      userId: rep.userId,
      name:
        rep.name ||
        (rep.user
          ? `${rep.user.firstName} ${rep.user.lastName}`.trim()
          : rep.representativeId),
      phone: rep.phone,
      email: rep.email || rep.user?.email || null,
      governorateId: rep.governorateId,
      governorateName: rep.governorate?.name ?? null,
      governorateNameAr: rep.governorate?.nameAr ?? null,
      cityName: rep.city?.name ?? null,
      cityNameAr: rep.city?.nameAr ?? null,
      branchName: rep.branchName,
      locationName: rep.locationName,
      isActive: rep.isActive,
    }));

    const knownUserIds = new Set(
      entities.map((e) => e.userId).filter((id): id is string => Boolean(id)),
    );

    for (const u of repUsers) {
      if (!knownUserIds.has(u.id)) {
        entities.push({
          representativeId: u.id,
          representativeCode: `USR-${u.id.slice(0, 6).toUpperCase()}`,
          userId: u.id,
          name: `${u.firstName} ${u.lastName}`.trim(),
          phone: u.phone,
          email: u.email,
          governorateId: null,
          governorateName: null,
          governorateNameAr: null,
          cityName: null,
          cityNameAr: null,
          branchName: null,
          locationName: null,
          isActive: u.isActive,
        });
      }
    }

    return entities;
  }

  private async resolveSingleRepUserId(
    representativeId: string,
  ): Promise<string | null> {
    const rep = await this.prisma.representative.findFirst({
      where: { OR: [{ id: representativeId }, { userId: representativeId }] },
      select: { id: true, userId: true },
    });
    if (rep) {
      return rep.userId;
    }

    const user = await this.prisma.user.findUnique({
      where: { id: representativeId },
      select: { id: true, role: true },
    });
    if (!user || user.role !== Role.REPRESENTATIVE) {
      throw new NotFoundException(
        `Inspector with ID '${representativeId}' was not found`,
      );
    }
    return user.id;
  }

  private async resolveTargetBanks(filter: AdminReportFilter) {
    if (filter.scope === 'SINGLE') {
      const bank = await this.prisma.bank.findUnique({
        where: { id: filter.bankId! },
      });
      if (!bank) {
        throw new NotFoundException(
          `Bank with ID '${filter.bankId}' was not found`,
        );
      }
      return [bank];
    }

    return this.prisma.bank.findMany({
      orderBy: { name: 'asc' },
    });
  }

  /**
   * Ensures inspectors who were assigned requests in the dataset still appear in
   * the leaderboard even if their user role changed or a governorate filter excluded their home region.
   */
  private ensureUnregisteredInspectors(
    base: NormalizedInspectorEntity[],
    requests: HydratedRequest[],
    assignments: HydratedAssignment[],
    filter: AdminReportFilter,
  ): NormalizedInspectorEntity[] {
    if (filter.scope === 'SINGLE') {
      return base;
    }

    const activeUserIdsFromData = new Set<string>();
    for (const r of requests) {
      if (r.assignedRepresentativeId) {
        activeUserIdsFromData.add(r.assignedRepresentativeId);
      }
    }
    for (const a of assignments) {
      activeUserIdsFromData.add(a.representativeId);
    }

    const mapByUserId = new Map<string, NormalizedInspectorEntity>();
    const result: NormalizedInspectorEntity[] = [];

    for (const entity of base) {
      const matchesGov =
        !filter.governorateId ||
        entity.governorateId === filter.governorateId ||
        (entity.userId ? activeUserIdsFromData.has(entity.userId) : false);

      if (matchesGov) {
        result.push(entity);
        if (entity.userId) {
          mapByUserId.set(entity.userId, entity);
        }
      }
    }

    for (const req of requests) {
      const repUser = req.assignedRepresentative;
      if (repUser && !mapByUserId.has(repUser.id)) {
        const entity: NormalizedInspectorEntity = {
          representativeId: repUser.representative?.id ?? repUser.id,
          representativeCode:
            repUser.representative?.representativeId ??
            `USR-${repUser.id.slice(0, 6).toUpperCase()}`,
          userId: repUser.id,
          name:
            repUser.representative?.name ||
            `${repUser.firstName} ${repUser.lastName}`.trim(),
          phone: null,
          email: null,
          governorateId: null,
          governorateName: null,
          governorateNameAr: null,
          cityName: null,
          cityNameAr: null,
          branchName: null,
          locationName: null,
          isActive: true,
        };
        result.push(entity);
        mapByUserId.set(repUser.id, entity);
      }
    }

    return result;
  }

  private buildDateBounds(from?: Date, to?: Date) {
    if (!from && !to) return undefined;
    const range: Prisma.DateTimeFilter = {};
    if (from) range.gte = from;
    if (to) range.lte = to;
    return range;
  }

  private buildRequestWhere(
    filter: AdminReportFilter,
    dateBounds: Prisma.DateTimeFilter | undefined,
  ): Prisma.InspectionRequestWhereInput {
    const where: Prisma.InspectionRequestWhereInput = {};
    if (dateBounds) {
      where[filter.dateField] = dateBounds;
    }
    if (filter.bankId && filter.reportType === 'INSPECTORS') {
      where.bankId = filter.bankId;
    }
    if (filter.governorateId) {
      where.governorateId = filter.governorateId;
    }
    if (filter.status) {
      where.currentStatus = filter.status;
    }
    return where;
  }

  private aggregateInspectors(
    entities: NormalizedInspectorEntity[],
    requests: HydratedRequest[],
    assignments: HydratedAssignment[],
    dateField: AdminReportDateField,
  ): AdminReportInspectorSummaryRow[] {
    const reqByUser = new Map<string, HydratedRequest[]>();
    for (const req of requests) {
      if (!req.assignedRepresentativeId) continue;
      const list = reqByUser.get(req.assignedRepresentativeId) ?? [];
      list.push(req);
      reqByUser.set(req.assignedRepresentativeId, list);
    }

    const assignByUser = new Map<string, HydratedAssignment[]>();
    for (const assignment of assignments) {
      const list = assignByUser.get(assignment.representativeId) ?? [];
      list.push(assignment);
      assignByUser.set(assignment.representativeId, list);
    }

    return entities
      .map((entity) => {
        const userRequests = entity.userId
          ? (reqByUser.get(entity.userId) ?? [])
          : [];
        const userAssignments = entity.userId
          ? (assignByUser.get(entity.userId) ?? [])
          : [];

        const counts = this.countStatuses(userRequests);
        const valuation = this.computeValuationStats(userRequests);
        const turnaround = this.computeTurnaroundStats(userRequests, true);
        const checklist = this.computeChecklistStats(userRequests);

        const activeDays = new Set<string>();
        const banksServed = new Set<string>();
        for (const req of userRequests) {
          const activityDate =
            req.completedAt ?? req[dateField] ?? req.requestedAt;
          if (activityDate) {
            activeDays.add(activityDate.toISOString().slice(0, 10));
          }
          if (req.bankId) {
            banksServed.add(req.bankId);
          }
        }

        const totalCompleted = counts.completed + counts.approved;

        const assignmentsSent = userAssignments.length;
        const assignmentsAccepted = userAssignments.filter(
          (a) => a.status === 'ACCEPTED' || a.status === 'COMPLETED',
        ).length;
        const assignmentsRejected = userAssignments.filter(
          (a) => a.status === 'REJECTED',
        ).length;
        const decidedAssignments = assignmentsAccepted + assignmentsRejected;
        const acceptanceRatePct =
          decidedAssignments > 0
            ? this.round1((assignmentsAccepted / decidedAssignments) * 100)
            : 0;

        const decisiveRequests =
          counts.approved + counts.rejected + counts.cancelled;
        const approvalRatePct =
          decisiveRequests > 0
            ? this.round1((counts.approved / decisiveRequests) * 100)
            : 0;

        return {
          representativeId: entity.representativeId,
          representativeCode: entity.representativeCode,
          userId: entity.userId,
          name: entity.name,
          phone: entity.phone,
          email: entity.email,
          governorateName: entity.governorateName,
          governorateNameAr: entity.governorateNameAr,
          cityName: entity.cityName,
          cityNameAr: entity.cityNameAr,
          branchName: entity.branchName,
          locationName: entity.locationName,
          isActive: entity.isActive,
          totalAssigned: userRequests.length,
          inProgress: counts.inField,
          underReview: counts.underReview,
          completed: counts.completed,
          approved: counts.approved,
          totalCompleted,
          rejected: counts.rejected,
          cancelled: counts.cancelled,
          activeDaysCount: activeDays.size,
          banksServedCount: banksServed.size,
          assignmentsSent,
          assignmentsAccepted,
          assignmentsRejected,
          acceptanceRatePct,
          approvalRatePct,
          avgTurnaroundHours: turnaround.avgHours,
          avgTurnaroundDays: turnaround.avgDays,
          totalValuation: valuation.totalValuation,
          averageValuation: valuation.averageValuation,
          checklistPassCount: checklist.pass,
          checklistFailCount: checklist.fail,
          checklistReshootCount: checklist.reshoot,
          checklistPassRatePct: checklist.passRatePct,
        };
      })
      .sort(
        (a, b) =>
          b.totalCompleted - a.totalCompleted ||
          b.totalAssigned - a.totalAssigned ||
          a.name.localeCompare(b.name),
      );
  }

  private aggregateBanks(
    banks: Array<{
      id: string;
      code: string;
      name: string;
      email: string | null;
      phone: string | null;
      isActive: boolean;
      createdAt: Date;
    }>,
    requests: HydratedRequest[],
    memberships: Array<{ bankId: string; status: string }>,
  ): AdminReportBankSummaryRow[] {
    const reqByBank = new Map<string, HydratedRequest[]>();
    for (const req of requests) {
      const list = reqByBank.get(req.bankId) ?? [];
      list.push(req);
      reqByBank.set(req.bankId, list);
    }

    const activeMembersByBank = new Map<string, number>();
    for (const m of memberships) {
      if (m.status === 'ACTIVE') {
        activeMembersByBank.set(
          m.bankId,
          (activeMembersByBank.get(m.bankId) ?? 0) + 1,
        );
      }
    }

    return banks
      .map((bank) => {
        const bankRequests = reqByBank.get(bank.id) ?? [];
        const counts = this.countStatuses(bankRequests);
        const valuation = this.computeValuationStats(bankRequests);
        const turnaround = this.computeTurnaroundStats(bankRequests, false);
        const checklist = this.computeChecklistStats(bankRequests);

        const decisiveRequests =
          counts.approved + counts.rejected + counts.cancelled;
        const approvalRatePct =
          decisiveRequests > 0
            ? this.round1((counts.approved / decisiveRequests) * 100)
            : 0;

        return {
          bankId: bank.id,
          bankCode: bank.code,
          bankName: bank.name,
          email: bank.email,
          phone: bank.phone,
          isActive: bank.isActive,
          createdAt: bank.createdAt,
          activeMembersCount: activeMembersByBank.get(bank.id) ?? 0,
          totalRequests: bankRequests.length,
          pendingInitialApproval: counts.pending,
          pendingAssignment: counts.pendingAssignment,
          inField: counts.inField,
          underReview: counts.underReview,
          completed: counts.completed,
          approved: counts.approved,
          rejected: counts.rejected,
          cancelled: counts.cancelled,
          approvalRatePct,
          avgTurnaroundHours: turnaround.avgHours,
          avgTurnaroundDays: turnaround.avgDays,
          totalValuation: valuation.totalValuation,
          averageValuation: valuation.averageValuation,
          checklistPassRatePct: checklist.passRatePct,
        };
      })
      .sort(
        (a, b) =>
          b.totalRequests - a.totalRequests ||
          a.bankName.localeCompare(b.bankName),
      );
  }

  private mapRequestDetailRow(
    req: HydratedRequest,
  ): AdminReportRequestDetailRow {
    const latestDecision = req.marketingDecisions[0] ?? null;
    const insuranceValue = req.vehicle?.insuranceValue
      ? Number(req.vehicle.insuranceValue)
      : null;
    const estimatedValue = latestDecision?.estimatedValue
      ? Number(latestDecision.estimatedValue)
      : insuranceValue;

    const checklist = this.computeChecklistStats([req]);
    const isFinished =
      req.currentStatus === InspectionStatus.COMPLETED ||
      req.currentStatus === InspectionStatus.APPROVED;

    let turnaroundHours: number | null = null;
    let turnaroundDays: number | null = null;
    if (isFinished) {
      const start = req.requestedAt.getTime();
      const end = (req.completedAt ?? req.updatedAt).getTime();
      const hours = Math.max(0, (end - start) / (1000 * 60 * 60));
      turnaroundHours = this.round1(hours);
      turnaroundDays = this.round1(hours / 24);
    }

    const repUser = req.assignedRepresentative;
    const inspectorName = repUser
      ? repUser.representative?.name ||
        `${repUser.firstName} ${repUser.lastName}`.trim()
      : null;

    const reviewerName = req.assignedReviewer
      ? `${req.assignedReviewer.firstName} ${req.assignedReviewer.lastName}`.trim()
      : null;

    return {
      requestId: req.id,
      requestNumber: req.requestNumber,
      status: req.currentStatus,
      priority: req.priority,
      captureMode: req.captureMode,
      bankId: req.bankId,
      bankCode: req.bank.code,
      bankName: req.bank.name,
      customerName: req.customer.fullName,
      customerPhone: req.customer.phone,
      customerNationalId: req.customer.nationalId,
      vehicleVin: req.vehicle?.vin ?? null,
      plateNumber: req.vehicle?.plateNumber ?? null,
      brandName: req.vehicle?.brand?.name ?? null,
      modelName: req.vehicle?.model?.name ?? null,
      trimName: req.vehicle?.trim?.name ?? null,
      categoryName: req.vehicle?.category?.name ?? null,
      manufactureYear: req.vehicle?.manufactureYear ?? null,
      mileage: req.vehicle?.mileage ?? null,
      colorName: req.vehicle?.color?.name ?? null,
      insuranceValue,
      governorateName: req.governorate?.name ?? null,
      governorateNameAr: req.governorate?.nameAr ?? null,
      cityName: req.city?.name ?? null,
      cityNameAr: req.city?.nameAr ?? null,
      address: req.address,
      inspectorId:
        repUser?.representative?.id ?? req.assignedRepresentativeId ?? null,
      inspectorUserId: req.assignedRepresentativeId ?? null,
      inspectorCode:
        repUser?.representative?.representativeId ??
        (repUser ? `USR-${repUser.id.slice(0, 6).toUpperCase()}` : null),
      inspectorName,
      reviewerId: req.assignedReviewerId ?? null,
      reviewerName,
      requestedAt: req.requestedAt,
      assignedAt: req.assignedAt,
      completedAt: req.completedAt,
      updatedAt: req.updatedAt,
      turnaroundHours,
      turnaroundDays,
      estimatedValue,
      valuationApproved: latestDecision?.approved ?? null,
      valuationNotes: latestDecision?.notes ?? null,
      checklistPassCount: checklist.pass,
      checklistFailCount: checklist.fail,
      checklistReshootCount: checklist.reshoot,
      notes: req.notes,
    };
  }

  private mapAssignmentRow(a: HydratedAssignment): AdminReportAssignmentRow {
    const inspectorName =
      a.representative.representative?.name ||
      `${a.representative.firstName} ${a.representative.lastName}`.trim();

    return {
      assignmentId: a.id,
      requestId: a.inspectionRequestId,
      requestNumber: a.inspectionRequest.requestNumber,
      bankName: a.inspectionRequest.bank.name,
      inspectorCode: a.representative.representative?.representativeId ?? null,
      inspectorName,
      assignedByName: `${a.assigner.firstName} ${a.assigner.lastName}`.trim(),
      status: a.status,
      rejectedReason: a.rejectedReason,
      assignedAt: a.assignedAt,
      acceptedAt: a.acceptedAt,
      rejectedAt: a.rejectedAt,
    };
  }

  private buildOverview(input: {
    totalEntities: number;
    activeEntities: number;
    requests: HydratedRequest[];
    assignments: HydratedAssignment[];
    turnaroundFromAssignment: boolean;
  }): AdminReportOverview {
    const counts = this.countStatuses(input.requests);
    const valuation = this.computeValuationStats(input.requests);
    const turnaround = this.computeTurnaroundStats(
      input.requests,
      input.turnaroundFromAssignment,
    );
    const checklist = this.computeChecklistStats(input.requests);

    const activePipeline =
      counts.pending +
      counts.pendingAssignment +
      counts.inField +
      counts.underReview +
      counts.completed;

    const decisive = counts.approved + counts.rejected + counts.cancelled;
    const approvalRatePct =
      decisive > 0 ? this.round1((counts.approved / decisive) * 100) : 0;

    const totalAssignments = input.assignments.length;
    const acceptedAssignments = input.assignments.filter(
      (a) => a.status === 'ACCEPTED' || a.status === 'COMPLETED',
    ).length;
    const rejectedAssignments = input.assignments.filter(
      (a) => a.status === 'REJECTED',
    ).length;
    const decidedAssignments = acceptedAssignments + rejectedAssignments;
    const acceptanceRatePct =
      decidedAssignments > 0
        ? this.round1((acceptedAssignments / decidedAssignments) * 100)
        : 0;

    return {
      totalEntities: input.totalEntities,
      activeEntities: input.activeEntities,
      totalRequests: input.requests.length,
      activePipeline,
      completed: counts.completed,
      approved: counts.approved,
      totalCompleted: counts.completed + counts.approved,
      rejected: counts.rejected,
      cancelled: counts.cancelled,
      approvalRatePct,
      totalValuation: valuation.totalValuation,
      averageValuation: valuation.averageValuation,
      avgTurnaroundHours: turnaround.avgHours,
      avgTurnaroundDays: turnaround.avgDays,
      totalAssignments,
      acceptedAssignments,
      rejectedAssignments,
      acceptanceRatePct,
      checklistPassRatePct: checklist.passRatePct,
    };
  }

  private buildTrend(
    requests: HydratedRequest[],
    dateField: AdminReportDateField,
  ): AdminReportTrendPoint[] {
    const byDay = new Map<string, AdminReportTrendPoint>();

    for (const req of requests) {
      const targetDate = req[dateField] ?? req.requestedAt;
      const dayKey = targetDate.toISOString().slice(0, 10);
      const entry = byDay.get(dayKey) ?? {
        date: dayKey,
        totalRequests: 0,
        approvedCount: 0,
        rejectedCount: 0,
        totalValuation: 0,
      };
      entry.totalRequests += 1;

      if (req.currentStatus === InspectionStatus.APPROVED) {
        entry.approvedCount += 1;
        entry.totalValuation += this.extractEffectiveValuation(req);
      } else if (
        req.currentStatus === InspectionStatus.REJECTED ||
        req.currentStatus === InspectionStatus.CANCELLED
      ) {
        entry.rejectedCount += 1;
      }

      byDay.set(dayKey, entry);
    }

    return Array.from(byDay.values()).sort((a, b) =>
      a.date.localeCompare(b.date),
    );
  }

  private buildStatusBreakdown(
    requests: HydratedRequest[],
  ): AdminReportStatusBreakdownItem[] {
    const counts = new Map<string, number>();
    for (const req of requests) {
      counts.set(req.currentStatus, (counts.get(req.currentStatus) ?? 0) + 1);
    }

    const total = requests.length;
    return Array.from(counts.entries())
      .map(([status, count]) => ({
        status,
        count,
        percentage: total > 0 ? this.round1((count / total) * 100) : 0,
      }))
      .sort((a, b) => b.count - a.count);
  }

  private countStatuses(requests: HydratedRequest[]) {
    let pending = 0;
    let pendingAssignment = 0;
    let inField = 0;
    let underReview = 0;
    let completed = 0;
    let approved = 0;
    let rejected = 0;
    let cancelled = 0;

    for (const req of requests) {
      switch (req.currentStatus) {
        case InspectionStatus.PENDING:
        case InspectionStatus.DRAFT:
          pending += 1;
          break;
        case InspectionStatus.PENDING_ASSIGNMENT:
          pendingAssignment += 1;
          break;
        case InspectionStatus.ASSIGNED:
        case InspectionStatus.IN_PROGRESS:
          inField += 1;
          break;
        case InspectionStatus.UNDER_REVIEW:
          underReview += 1;
          break;
        case InspectionStatus.COMPLETED:
          completed += 1;
          break;
        case InspectionStatus.APPROVED:
          approved += 1;
          break;
        case InspectionStatus.REJECTED:
          rejected += 1;
          break;
        case InspectionStatus.CANCELLED:
          cancelled += 1;
          break;
      }
    }

    return {
      pending,
      pendingAssignment,
      inField,
      underReview,
      completed,
      approved,
      rejected,
      cancelled,
    };
  }

  private extractEffectiveValuation(req: HydratedRequest): number {
    if (req.marketingDecisions[0]?.estimatedValue) {
      return Number(req.marketingDecisions[0].estimatedValue);
    }
    if (req.vehicle?.insuranceValue) {
      return Number(req.vehicle.insuranceValue);
    }
    return 0;
  }

  private computeValuationStats(requests: HydratedRequest[]) {
    let totalValuation = 0;
    let valuedApprovedCount = 0;

    for (const req of requests) {
      if (req.currentStatus !== InspectionStatus.APPROVED) continue;
      const val = this.extractEffectiveValuation(req);
      if (val > 0) {
        totalValuation += val;
        valuedApprovedCount += 1;
      }
    }

    return {
      totalValuation: Math.round(totalValuation * 100) / 100,
      averageValuation:
        valuedApprovedCount > 0
          ? Math.round((totalValuation / valuedApprovedCount) * 100) / 100
          : 0,
    };
  }

  private computeTurnaroundStats(
    requests: HydratedRequest[],
    fromAssignment: boolean,
  ) {
    let totalHours = 0;
    let count = 0;

    for (const req of requests) {
      const isComplete =
        req.currentStatus === InspectionStatus.APPROVED ||
        req.currentStatus === InspectionStatus.COMPLETED ||
        (fromAssignment && req.currentStatus === InspectionStatus.UNDER_REVIEW);

      if (!isComplete) continue;

      const start = (
        fromAssignment && req.assignedAt ? req.assignedAt : req.requestedAt
      ).getTime();
      const end = (req.completedAt ?? req.updatedAt).getTime();
      const hours = Math.max(0, (end - start) / (1000 * 60 * 60));
      totalHours += hours;
      count += 1;
    }

    const avgHours = count > 0 ? this.round1(totalHours / count) : 0;
    return {
      avgHours,
      avgDays: this.round1(avgHours / 24),
    };
  }

  private computeChecklistStats(requests: HydratedRequest[]) {
    let pass = 0;
    let fail = 0;
    let reshoot = 0;

    for (const req of requests) {
      for (const item of req.checklistItems) {
        if (item.reviewDecision === 'PASS') pass += 1;
        else if (item.reviewDecision === 'FAIL') fail += 1;
        else if (item.reviewDecision === 'RESHOOT') reshoot += 1;
      }
    }

    const total = pass + fail + reshoot;
    return {
      pass,
      fail,
      reshoot,
      passRatePct: total > 0 ? this.round1((pass / total) * 100) : 0,
    };
  }

  private round1(value: number): number {
    return Math.round(value * 10) / 10;
  }
}
