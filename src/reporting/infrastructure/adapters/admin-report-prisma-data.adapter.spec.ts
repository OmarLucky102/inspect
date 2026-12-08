import { NotFoundException } from '@nestjs/common';
import { AdminReportPrismaDataAdapter } from './admin-report-prisma-data.adapter';
import { InspectionStatus } from '../../../inspection/domain/value-objects/inspection-status.enum';
import { Role } from '../../../identity/domain/value-objects/role.enum';

describe('AdminReportPrismaDataAdapter', () => {
  let adapter: AdminReportPrismaDataAdapter;
  let prisma: any;

  beforeEach(() => {
    prisma = {
      user: {
        findUnique: jest.fn().mockResolvedValue({
          firstName: 'Omar',
          lastName: 'Admin',
          email: 'super@inspect.local',
        }),
        findMany: jest.fn().mockResolvedValue([]),
      },
      representative: {
        findFirst: jest.fn(),
        findMany: jest.fn().mockResolvedValue([]),
      },
      bank: {
        findUnique: jest.fn(),
        findMany: jest.fn().mockResolvedValue([]),
      },
      governorate: {
        findMany: jest.fn().mockResolvedValue([]),
      },
      inspectionRequest: {
        findMany: jest.fn().mockResolvedValue([]),
      },
      inspectionAssignment: {
        findMany: jest.fn().mockResolvedValue([]),
      },
      bankMembership: {
        findMany: jest.fn().mockResolvedValue([]),
      },
      generatedReport: {
        create: jest.fn().mockResolvedValue({ id: 'gen-1' }),
        findMany: jest.fn().mockResolvedValue([]),
      },
    };

    adapter = new AdminReportPrismaDataAdapter(prisma);
  });

  const makeRequest = (overrides: Record<string, any> = {}) => ({
    id: 'req-1',
    requestNumber: 'REQ-2026-001',
    bankId: 'bank-1',
    assignedRepresentativeId: 'user-rep-1',
    assignedReviewerId: 'user-rev-1',
    currentStatus: InspectionStatus.APPROVED,
    priority: 'HIGH',
    captureMode: 'STANDARD',
    address: 'Cairo Downtown',
    requestedAt: new Date('2026-12-01T10:00:00.000Z'),
    assignedAt: new Date('2026-12-01T12:00:00.000Z'),
    completedAt: new Date('2026-12-02T12:00:00.000Z'),
    updatedAt: new Date('2026-12-02T12:00:00.000Z'),
    notes: 'Approved cleanly',
    bank: { id: 'bank-1', name: 'NBE', code: 'NBE' },
    customer: {
      fullName: 'Ali Hassan',
      phone: '+201001112223',
      nationalId: '29901010101010',
    },
    vehicle: {
      vin: 'VIN123456',
      plateNumber: 'ABC-123',
      manufactureYear: 2024,
      mileage: 12000,
      insuranceValue: 900000,
      brand: { name: 'Toyota' },
      model: { name: 'Corolla' },
      trim: { name: 'Highline' },
      category: { name: 'Sedan' },
      color: { name: 'Silver' },
    },
    governorate: { id: 'gov-1', name: 'Cairo', nameAr: 'القاهرة' },
    city: { id: 'city-1', name: 'Maadi', nameAr: 'المعادي' },
    assignedRepresentative: {
      id: 'user-rep-1',
      firstName: 'Karim',
      lastName: 'Adel',
      representative: {
        id: 'rep-1',
        representativeId: 'REP-CAI-001',
        name: 'Karim Adel',
      },
    },
    assignedReviewer: {
      id: 'user-rev-1',
      firstName: 'Mona',
      lastName: 'Reviewer',
    },
    marketingDecisions: [
      {
        estimatedValue: 950000,
        approved: true,
        notes: 'Verified market price',
      },
    ],
    checklistItems: [
      { reviewDecision: 'PASS' },
      { reviewDecision: 'PASS' },
      { reviewDecision: 'FAIL' },
    ],
    ...overrides,
  });

  it('aggregates single inspector report including assignments and checklist pass rate', async () => {
    prisma.representative.findFirst.mockResolvedValue({
      id: 'rep-1',
      representativeId: 'REP-CAI-001',
      userId: 'user-rep-1',
      name: 'Karim Adel',
      phone: '+201000000001',
      email: 'karim@inspect.local',
      governorateId: 'gov-1',
      branchName: 'Maadi Hub',
      locationName: 'South Cairo',
      isActive: true,
      governorate: { name: 'Cairo', nameAr: 'القاهرة' },
      city: { name: 'Maadi', nameAr: 'المعادي' },
      user: {
        id: 'user-rep-1',
        firstName: 'Karim',
        lastName: 'Adel',
        email: 'karim@inspect.local',
      },
    });

    prisma.inspectionRequest.findMany.mockResolvedValue([makeRequest()]);
    prisma.inspectionAssignment.findMany.mockResolvedValue([
      {
        id: 'a-1',
        inspectionRequestId: 'req-1',
        representativeId: 'user-rep-1',
        status: 'COMPLETED',
        rejectedReason: null,
        assignedAt: new Date('2026-12-01T12:00:00.000Z'),
        acceptedAt: new Date('2026-12-01T12:10:00.000Z'),
        rejectedAt: null,
        inspectionRequest: {
          id: 'req-1',
          requestNumber: 'REQ-2026-001',
          bank: { name: 'NBE' },
        },
        representative: {
          id: 'user-rep-1',
          firstName: 'Karim',
          lastName: 'Adel',
          representative: {
            representativeId: 'REP-CAI-001',
            name: 'Karim Adel',
          },
        },
        assigner: { firstName: 'Mona', lastName: 'Reviewer' },
      },
      {
        id: 'a-2',
        inspectionRequestId: 'req-2',
        representativeId: 'user-rep-1',
        status: 'REJECTED',
        rejectedReason: 'Out of coverage area',
        assignedAt: new Date('2026-12-01T15:00:00.000Z'),
        acceptedAt: null,
        rejectedAt: new Date('2026-12-01T15:30:00.000Z'),
        inspectionRequest: {
          id: 'req-2',
          requestNumber: 'REQ-2026-002',
          bank: { name: 'CIB' },
        },
        representative: {
          id: 'user-rep-1',
          firstName: 'Karim',
          lastName: 'Adel',
          representative: {
            representativeId: 'REP-CAI-001',
            name: 'Karim Adel',
          },
        },
        assigner: { firstName: 'Mona', lastName: 'Reviewer' },
      },
    ]);

    const dataset = await adapter.buildReportDataset(
      {
        reportType: 'INSPECTORS',
        scope: 'SINGLE',
        representativeId: 'rep-1',
        dateField: 'requestedAt',
        from: new Date('2026-12-01T00:00:00.000Z'),
        to: new Date('2026-12-03T23:59:59.999Z'),
        lang: 'en',
      },
      { id: 'admin-1' },
    );

    expect(dataset.meta.targetLabel).toBe('Karim Adel (REP-CAI-001)');
    expect(dataset.inspectors).toHaveLength(1);
    expect(dataset.inspectors[0].totalAssigned).toBe(1);
    expect(dataset.inspectors[0].approved).toBe(1);
    expect(dataset.inspectors[0].totalCompleted).toBe(1);
    expect(dataset.inspectors[0].activeDaysCount).toBe(1);
    expect(dataset.inspectors[0].banksServedCount).toBe(1);
    expect(dataset.overview.totalCompleted).toBe(1);
    expect(dataset.inspectors[0].assignmentsSent).toBe(2);
    expect(dataset.inspectors[0].assignmentsAccepted).toBe(1);
    expect(dataset.inspectors[0].assignmentsRejected).toBe(1);
    expect(dataset.inspectors[0].acceptanceRatePct).toBe(50);
    expect(dataset.inspectors[0].totalValuation).toBe(950000);
    expect(dataset.inspectors[0].avgTurnaroundHours).toBe(24);
    expect(dataset.inspectors[0].checklistPassRatePct).toBe(66.7);
  });

  it('handles representative with no linked user account cleanly without errors', async () => {
    prisma.representative.findFirst.mockResolvedValue({
      id: 'rep-unlinked',
      representativeId: 'REP-GIZ-005',
      userId: null,
      name: 'Unlinked Inspector',
      phone: null,
      email: null,
      governorateId: null,
      branchName: null,
      locationName: null,
      isActive: true,
      governorate: null,
      city: null,
      user: null,
    });

    const dataset = await adapter.buildReportDataset(
      {
        reportType: 'INSPECTORS',
        scope: 'SINGLE',
        representativeId: 'rep-unlinked',
        dateField: 'requestedAt',
        lang: 'en',
      },
      { id: 'admin-1' },
    );

    expect(prisma.inspectionRequest.findMany).not.toHaveBeenCalled();
    expect(dataset.inspectors).toHaveLength(1);
    expect(dataset.inspectors[0].totalAssigned).toBe(0);
    expect(dataset.requests).toHaveLength(0);
  });

  it('throws NotFoundException when single inspector is not found', async () => {
    prisma.representative.findFirst.mockResolvedValue(null);
    prisma.user.findUnique
      .mockResolvedValueOnce({
        firstName: 'Omar',
        lastName: 'Admin',
        email: 'super@inspect.local',
      })
      .mockResolvedValueOnce({ id: 'not-a-rep', role: Role.MANAGER });

    await expect(
      adapter.buildReportDataset(
        {
          reportType: 'INSPECTORS',
          scope: 'SINGLE',
          representativeId: 'not-a-rep',
          dateField: 'requestedAt',
          lang: 'en',
        },
        { id: 'admin-1' },
      ),
    ).rejects.toThrow(NotFoundException);
  });

  it('aggregates all banks report with memberships and valuation metrics', async () => {
    prisma.bank.findMany.mockResolvedValue([
      {
        id: 'bank-1',
        code: 'NBE',
        name: 'National Bank of Egypt',
        email: 'ops@nbe.local',
        phone: '+202000',
        isActive: true,
        createdAt: new Date('2026-01-01T00:00:00.000Z'),
      },
      {
        id: 'bank-2',
        code: 'CIB',
        name: 'Commercial International Bank',
        email: 'ops@cib.local',
        phone: '+202111',
        isActive: true,
        createdAt: new Date('2026-01-02T00:00:00.000Z'),
      },
    ]);

    prisma.inspectionRequest.findMany.mockResolvedValue([makeRequest()]);
    prisma.bankMembership.findMany.mockResolvedValue([
      {
        bankId: 'bank-1',
        userId: 'u-1',
        isPrimary: true,
        status: 'ACTIVE',
        joinedAt: new Date('2026-02-01T00:00:00.000Z'),
        bank: { id: 'bank-1', code: 'NBE', name: 'National Bank of Egypt' },
        user: {
          id: 'u-1',
          firstName: 'Heba',
          lastName: 'Manager',
          email: 'heba@nbe.local',
          phone: '+201055555555',
          role: Role.MANAGER,
          isActive: true,
        },
      },
    ]);

    const dataset = await adapter.buildReportDataset(
      {
        reportType: 'BANKS',
        scope: 'ALL',
        dateField: 'requestedAt',
        lang: 'en',
      },
      { id: 'admin-1' },
    );

    expect(dataset.banks).toHaveLength(2);
    expect(dataset.banks[0].bankCode).toBe('NBE');
    expect(dataset.banks[0].totalRequests).toBe(1);
    expect(dataset.banks[0].activeMembersCount).toBe(1);
    expect(dataset.banks[0].totalValuation).toBe(950000);
    expect(dataset.banks[1].bankCode).toBe('CIB');
    expect(dataset.banks[1].totalRequests).toBe(0);
    expect(dataset.bankMembers).toHaveLength(1);
  });

  it('swallows persistence errors when recording export history so download never fails', async () => {
    prisma.generatedReport.create.mockRejectedValue(new Error('FK mismatch'));

    await expect(
      adapter.recordExportHistory({
        actorId: 'admin-1',
        fileName: 'test.xlsx',
        format: 'xlsx',
        metadata: {},
      }),
    ).resolves.toBeUndefined();
  });
});
