import { Inject, Injectable } from '@nestjs/common';
import { ADMIN_REPORT_DATA_PROVIDER } from '../../domain/interfaces/admin-report-data-provider.interface';
import type { IAdminReportDataProvider } from '../../domain/interfaces/admin-report-data-provider.interface';
import {
  AdminReportActor,
  AdminReportBankSummaryRow,
  AdminReportInspectorSummaryRow,
  AdminReportMetadata,
  AdminReportOverview,
  AdminReportRequestDetailRow,
  AdminReportStatusBreakdownItem,
  AdminReportTrendPoint,
} from '../../domain/models/admin-report.model';
import { AdminReportQueryDto } from '../../presentation/dto/admin-report-query.dto';
import { resolveAdminReportFilter } from '../services/admin-report-filter.helper';

export interface AdminReportPreviewResult {
  meta: AdminReportMetadata;
  overview: AdminReportOverview;
  trend: AdminReportTrendPoint[];
  statusBreakdown: AdminReportStatusBreakdownItem[];
  inspectors: AdminReportInspectorSummaryRow[];
  banks: AdminReportBankSummaryRow[];
  requests: {
    items: AdminReportRequestDetailRow[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
  assignmentsCount: number;
  bankMembersCount: number;
}

@Injectable()
export class GetAdminReportPreviewUseCase {
  constructor(
    @Inject(ADMIN_REPORT_DATA_PROVIDER)
    private readonly dataProvider: IAdminReportDataProvider,
  ) {}

  async execute(
    query: AdminReportQueryDto,
    actor: AdminReportActor,
  ): Promise<AdminReportPreviewResult> {
    const filter = resolveAdminReportFilter(query);
    const dataset = await this.dataProvider.buildReportDataset(filter, actor);

    const page = query.page ?? 1;
    const limit = query.limit ?? 25;
    const total = dataset.requests.length;
    const totalPages = Math.max(1, Math.ceil(total / limit));
    const safePage = Math.min(page, totalPages);
    const offset = (safePage - 1) * limit;

    return {
      meta: dataset.meta,
      overview: dataset.overview,
      trend: dataset.trend,
      statusBreakdown: dataset.statusBreakdown,
      inspectors: dataset.inspectors,
      banks: dataset.banks,
      requests: {
        items: dataset.requests.slice(offset, offset + limit),
        total,
        page: safePage,
        limit,
        totalPages,
      },
      assignmentsCount: dataset.assignments.length,
      bankMembersCount: dataset.bankMembers.length,
    };
  }
}
