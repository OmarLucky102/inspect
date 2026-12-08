import ExcelJS from 'exceljs';
import { ExceljsSpreadsheetGeneratorAdapter } from './exceljs-spreadsheet-generator.adapter';
import { AdminReportDataset } from '../../domain/models/admin-report.model';

describe('ExceljsSpreadsheetGeneratorAdapter', () => {
  let adapter: ExceljsSpreadsheetGeneratorAdapter;

  beforeEach(() => {
    adapter = new ExceljsSpreadsheetGeneratorAdapter();
  });

  const buildInspectorsDataset = (
    lang: 'en' | 'ar' = 'en',
  ): AdminReportDataset => ({
    meta: {
      reportType: 'INSPECTORS',
      scope: 'ALL',
      targetId: null,
      targetLabel: lang === 'ar' ? 'جميع المفتشين' : 'All Inspectors',
      from: new Date('2026-11-01T00:00:00.000Z'),
      to: new Date('2026-12-01T23:59:59.999Z'),
      dateField: 'requestedAt',
      generatedAt: new Date('2026-12-03T12:00:00.000Z'),
      generatedById: 'super-admin-1',
      generatedByName: 'Omar Super',
      generatedByEmail: 'super@inspect.local',
      lang,
      appliedFilters: {
        status: null,
        governorateId: null,
        bankId: null,
        representativeId: null,
      },
    },
    overview: {
      totalEntities: 1,
      activeEntities: 1,
      totalRequests: 1,
      activePipeline: 0,
      completed: 0,
      approved: 1,
      totalCompleted: 1,
      rejected: 0,
      cancelled: 0,
      approvalRatePct: 100,
      totalValuation: 1450000,
      averageValuation: 1450000,
      avgTurnaroundHours: 12.5,
      avgTurnaroundDays: 0.5,
      totalAssignments: 1,
      acceptedAssignments: 1,
      rejectedAssignments: 0,
      acceptanceRatePct: 100,
      checklistPassRatePct: 100,
    },
    trend: [
      {
        date: '2026-11-15',
        totalRequests: 1,
        approvedCount: 1,
        rejectedCount: 0,
        totalValuation: 1450000,
      },
    ],
    statusBreakdown: [{ status: 'APPROVED', count: 1, percentage: 100 }],
    inspectors: [
      {
        representativeId: 'rep-1',
        representativeCode: 'REP-CAI-001',
        userId: 'user-rep-1',
        name: 'Karim Adel',
        phone: '+201000000001',
        email: 'karim@inspect.local',
        governorateName: 'Cairo',
        governorateNameAr: 'القاهرة',
        cityName: 'Nasr City',
        cityNameAr: 'مدينة نصر',
        branchName: 'East Branch',
        locationName: 'Cairo East',
        isActive: true,
        totalAssigned: 1,
        inProgress: 0,
        underReview: 0,
        completed: 0,
        approved: 1,
        totalCompleted: 1,
        rejected: 0,
        cancelled: 0,
        activeDaysCount: 1,
        banksServedCount: 1,
        assignmentsSent: 1,
        assignmentsAccepted: 1,
        assignmentsRejected: 0,
        acceptanceRatePct: 100,
        approvalRatePct: 100,
        avgTurnaroundHours: 12.5,
        avgTurnaroundDays: 0.5,
        totalValuation: 1450000,
        averageValuation: 1450000,
        checklistPassCount: 8,
        checklistFailCount: 0,
        checklistReshootCount: 0,
        checklistPassRatePct: 100,
      },
    ],
    banks: [],
    requests: [
      {
        requestId: 'req-1',
        requestNumber: 'REQ-2026-0001',
        status: 'APPROVED',
        priority: 'HIGH',
        captureMode: 'STANDARD',
        bankId: 'bank-1',
        bankCode: 'NBE',
        bankName: 'National Bank',
        customerName: '=CMD|Customer',
        customerPhone: '+201099999999',
        customerNationalId: '29901010101010',
        vehicleVin: 'WBA1234567890',
        plateNumber: 'ABC-123',
        brandName: 'BMW',
        modelName: '320i',
        trimName: 'Sport',
        categoryName: 'Sedan',
        manufactureYear: 2024,
        mileage: 15000,
        colorName: 'Black',
        insuranceValue: 1400000,
        governorateName: 'Cairo',
        governorateNameAr: 'القاهرة',
        cityName: 'Nasr City',
        cityNameAr: 'مدينة نصر',
        address: '10 Abbas El Akkad',
        inspectorId: 'rep-1',
        inspectorUserId: 'user-rep-1',
        inspectorCode: 'REP-CAI-001',
        inspectorName: 'Karim Adel',
        reviewerId: 'rev-1',
        reviewerName: 'Tarek Reviewer',
        requestedAt: new Date('2026-11-15T09:00:00.000Z'),
        assignedAt: new Date('2026-11-15T10:00:00.000Z'),
        completedAt: new Date('2026-11-15T21:30:00.000Z'),
        updatedAt: new Date('2026-11-15T21:30:00.000Z'),
        turnaroundHours: 12.5,
        turnaroundDays: 0.5,
        estimatedValue: 1450000,
        valuationApproved: true,
        valuationNotes: 'Clean vehicle',
        checklistPassCount: 8,
        checklistFailCount: 0,
        checklistReshootCount: 0,
        notes: 'Urgent bank file',
      },
    ],
    assignments: [
      {
        assignmentId: 'assign-1',
        requestId: 'req-1',
        requestNumber: 'REQ-2026-0001',
        bankName: 'National Bank',
        inspectorCode: 'REP-CAI-001',
        inspectorName: 'Karim Adel',
        assignedByName: 'Tarek Reviewer',
        status: 'COMPLETED',
        rejectedReason: null,
        assignedAt: new Date('2026-11-15T10:00:00.000Z'),
        acceptedAt: new Date('2026-11-15T10:15:00.000Z'),
        rejectedAt: null,
      },
    ],
    bankMembers: [],
  });

  const buildBanksDataset = (): AdminReportDataset => ({
    meta: {
      reportType: 'BANKS',
      scope: 'SINGLE',
      targetId: 'bank-1',
      targetLabel: 'National Bank (NBE)',
      from: null,
      to: null,
      dateField: 'requestedAt',
      generatedAt: new Date('2026-12-03T12:00:00.000Z'),
      generatedById: 'super-admin-1',
      generatedByName: 'Omar Super',
      generatedByEmail: 'super@inspect.local',
      lang: 'en',
      appliedFilters: {
        status: null,
        governorateId: null,
        bankId: 'bank-1',
        representativeId: null,
      },
    },
    overview: {
      totalEntities: 1,
      activeEntities: 1,
      totalRequests: 1,
      activePipeline: 0,
      completed: 0,
      approved: 1,
      totalCompleted: 1,
      rejected: 0,
      cancelled: 0,
      approvalRatePct: 100,
      totalValuation: 1450000,
      averageValuation: 1450000,
      avgTurnaroundHours: 12.5,
      avgTurnaroundDays: 0.5,
      totalAssignments: 0,
      acceptedAssignments: 0,
      rejectedAssignments: 0,
      acceptanceRatePct: 0,
      checklistPassRatePct: 100,
    },
    trend: [
      {
        date: '2026-11-15',
        totalRequests: 1,
        approvedCount: 1,
        rejectedCount: 0,
        totalValuation: 1450000,
      },
    ],
    statusBreakdown: [{ status: 'APPROVED', count: 1, percentage: 100 }],
    inspectors: [],
    banks: [
      {
        bankId: 'bank-1',
        bankCode: 'NBE',
        bankName: 'National Bank',
        email: 'ops@nbe.local',
        phone: '+20200000000',
        isActive: true,
        createdAt: new Date('2026-01-01T00:00:00.000Z'),
        activeMembersCount: 1,
        totalRequests: 1,
        pendingInitialApproval: 0,
        pendingAssignment: 0,
        inField: 0,
        underReview: 0,
        completed: 0,
        approved: 1,
        rejected: 0,
        cancelled: 0,
        approvalRatePct: 100,
        avgTurnaroundHours: 12.5,
        avgTurnaroundDays: 0.5,
        totalValuation: 1450000,
        averageValuation: 1450000,
        checklistPassRatePct: 100,
      },
    ],
    requests: buildInspectorsDataset('en').requests,
    assignments: [],
    bankMembers: [
      {
        bankId: 'bank-1',
        bankCode: 'NBE',
        bankName: 'National Bank',
        userId: 'mgr-1',
        fullName: 'Sara Manager',
        email: 'sara@nbe.local',
        phone: '+201022222222',
        role: 'MANAGER',
        isPrimary: true,
        membershipStatus: 'ACTIVE',
        userIsActive: true,
        joinedAt: new Date('2026-02-01T00:00:00.000Z'),
      },
    ],
  });

  it('generates a readable multi-sheet XLSX workbook for INSPECTORS', async () => {
    const buffer = await adapter.generateWorkbookBuffer(
      buildInspectorsDataset('en'),
      'xlsx',
    );
    expect(Buffer.isBuffer(buffer)).toBe(true);
    expect(buffer.length).toBeGreaterThan(1000);

    const wb = new ExcelJS.Workbook();
    await wb.xlsx.load(buffer as unknown as ArrayBuffer);

    const sheetNames = wb.worksheets.map((s) => s.name);
    expect(sheetNames).toEqual([
      'Executive Summary',
      'Inspectors Performance',
      'Representatives Breakdown',
      'Daily Trend',
      'Inspection Requests',
      'Assignment History',
    ]);

    const perfSheet = wb.getWorksheet('Inspectors Performance')!;
    expect(perfSheet.getCell('A2').value).toBe('REP-CAI-001');
    expect(perfSheet.getCell('B2').value).toBe('Karim Adel');
    expect(perfSheet.getCell('A3').value).toBe('TOTAL / AVG');

    const breakdownSheet = wb.getWorksheet('Representatives Breakdown')!;
    expect(breakdownSheet).toBeDefined();
    const breakdownTexts: string[] = [];
    breakdownSheet.eachRow((row) => {
      row.eachCell((cell) => {
        if (typeof cell.value === 'string') {
          breakdownTexts.push(cell.value);
        }
      });
    });
    expect(
      breakdownTexts.some(
        (t) => t.includes('REP-CAI-001') && t.includes('Karim Adel'),
      ),
    ).toBe(true);
    expect(
      breakdownTexts.some((t) =>
        t.includes('Representative Subtotal: Karim Adel'),
      ),
    ).toBe(true);
    expect(
      breakdownTexts.some((t) =>
        t.includes('GRAND TOTAL ACROSS ALL REPRESENTATIVES'),
      ),
    ).toBe(true);
  });

  it('builds individual sections and grand total for multiple representatives including zero-activity reps', async () => {
    const base = buildInspectorsDataset('en');
    const multiDataset: AdminReportDataset = {
      ...base,
      overview: {
        ...base.overview,
        totalEntities: 2,
        activeEntities: 2,
        totalRequests: 2,
        completed: 1,
        approved: 1,
        totalCompleted: 2,
        totalValuation: 1450000,
      },
      inspectors: [
        base.inspectors[0],
        {
          representativeId: 'rep-2',
          representativeCode: 'REP-GIZ-002',
          userId: 'user-rep-2',
          name: 'Youssef Mostafa',
          phone: '+201000000002',
          email: 'youssef@inspect.local',
          governorateName: 'Giza',
          governorateNameAr: 'الجيزة',
          cityName: 'Dokki',
          cityNameAr: 'الدقي',
          branchName: 'West Branch',
          locationName: 'Giza West',
          isActive: true,
          totalAssigned: 1,
          inProgress: 0,
          underReview: 0,
          completed: 1,
          approved: 0,
          totalCompleted: 1,
          rejected: 0,
          cancelled: 0,
          activeDaysCount: 1,
          banksServedCount: 1,
          assignmentsSent: 1,
          assignmentsAccepted: 1,
          assignmentsRejected: 0,
          acceptanceRatePct: 100,
          approvalRatePct: 0,
          avgTurnaroundHours: 8,
          avgTurnaroundDays: 0.3,
          totalValuation: 0,
          averageValuation: 0,
          checklistPassCount: 6,
          checklistFailCount: 0,
          checklistReshootCount: 0,
          checklistPassRatePct: 100,
        },
        {
          representativeId: 'rep-3',
          representativeCode: 'REP-ALX-003',
          userId: 'user-rep-3',
          name: 'Mahmoud Nabil',
          phone: '+201000000003',
          email: 'mahmoud@inspect.local',
          governorateName: 'Alexandria',
          governorateNameAr: 'الإسكندرية',
          cityName: 'Smouha',
          cityNameAr: 'سموحة',
          branchName: 'Alex Branch',
          locationName: 'Alex',
          isActive: false,
          totalAssigned: 0,
          inProgress: 0,
          underReview: 0,
          completed: 0,
          approved: 0,
          totalCompleted: 0,
          rejected: 0,
          cancelled: 0,
          activeDaysCount: 0,
          banksServedCount: 0,
          assignmentsSent: 0,
          assignmentsAccepted: 0,
          assignmentsRejected: 0,
          acceptanceRatePct: 0,
          approvalRatePct: 0,
          avgTurnaroundHours: 0,
          avgTurnaroundDays: 0,
          totalValuation: 0,
          averageValuation: 0,
          checklistPassCount: 0,
          checklistFailCount: 0,
          checklistReshootCount: 0,
          checklistPassRatePct: 0,
        },
      ],
      requests: [
        base.requests[0],
        {
          ...base.requests[0],
          requestId: 'req-2',
          requestNumber: 'REQ-2026-0002',
          status: 'COMPLETED',
          inspectorId: 'rep-2',
          inspectorUserId: 'user-rep-2',
          inspectorCode: 'REP-GIZ-002',
          inspectorName: 'Youssef Mostafa',
          estimatedValue: 850000,
        },
      ],
    };

    const buffer = await adapter.generateWorkbookBuffer(multiDataset, 'xlsx');
    const wb = new ExcelJS.Workbook();
    await wb.xlsx.load(buffer as unknown as ArrayBuffer);

    const summary = wb.getWorksheet('Executive Summary')!;
    const summaryStrings: string[] = [];
    summary.eachRow((row) => {
      row.eachCell((cell) => {
        if (typeof cell.value === 'string') summaryStrings.push(cell.value);
      });
    });
    expect(
      summaryStrings.some((s) =>
        s.includes('Individual Representatives Summary & Totals'),
      ),
    ).toBe(true);
    expect(summaryStrings).toContain('Karim Adel');
    expect(summaryStrings).toContain('Youssef Mostafa');
    expect(summaryStrings).toContain('Mahmoud Nabil');

    const breakdown = wb.getWorksheet('Representatives Breakdown')!;
    const breakdownStrings: string[] = [];
    breakdown.eachRow((row) => {
      row.eachCell((cell) => {
        if (typeof cell.value === 'string') breakdownStrings.push(cell.value);
      });
    });
    expect(breakdownStrings).toContain('REQ-2026-0001');
    expect(breakdownStrings).toContain('REQ-2026-0002');
    expect(
      breakdownStrings.some((s) =>
        s.includes('Representative Subtotal: Youssef Mostafa'),
      ),
    ).toBe(true);
    expect(
      breakdownStrings.some((s) =>
        s.includes('No inspections recorded in the selected date range.'),
      ),
    ).toBe(true);
  });

  it('supports Arabic RTL worksheets for INSPECTORS', async () => {
    const buffer = await adapter.generateWorkbookBuffer(
      buildInspectorsDataset('ar'),
      'xlsx',
    );

    const wb = new ExcelJS.Workbook();
    await wb.xlsx.load(buffer as unknown as ArrayBuffer);

    const summary = wb.getWorksheet('الملخص التنفيذي')!;
    expect(summary).toBeDefined();
    expect(summary.views[0]?.rightToLeft).toBe(true);

    const breakdownAr = wb.getWorksheet('تفصيل المفتشين للرواتب')!;
    expect(breakdownAr).toBeDefined();
    expect(breakdownAr.views[0]?.rightToLeft).toBe(true);
  });

  it('generates a readable multi-sheet XLSX workbook for BANKS', async () => {
    const buffer = await adapter.generateWorkbookBuffer(
      buildBanksDataset(),
      'xlsx',
    );

    const wb = new ExcelJS.Workbook();
    await wb.xlsx.load(buffer as unknown as ArrayBuffer);

    const sheetNames = wb.worksheets.map((s) => s.name);
    expect(sheetNames).toEqual([
      'Executive Summary',
      'Banks Performance',
      'Daily Trend',
      'Inspection Requests',
      'Bank Members',
    ]);

    const membersSheet = wb.getWorksheet('Bank Members')!;
    expect(membersSheet.getCell('C2').value).toBe('Sara Manager');
  });

  it('generates UTF-8 BOM CSV and neutralizes formula injection cells', async () => {
    const buffer = await adapter.generateWorkbookBuffer(
      buildInspectorsDataset('en'),
      'csv',
    );

    const csvText = buffer.toString('utf-8');
    expect(csvText.startsWith('\uFEFF')).toBe(true);
    expect(csvText).toContain('REQ-2026-0001');
    expect(csvText).toContain("'=CMD|Customer");
  });
});
