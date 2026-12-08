import { api } from '@/lib/api';

export type AdminReportType = 'INSPECTORS' | 'BANKS';
export type AdminReportScope = 'ALL' | 'SINGLE';
export type AdminReportFormat = 'xlsx' | 'csv';
export type AdminReportDateField =
  | 'requestedAt'
  | 'assignedAt'
  | 'completedAt'
  | 'createdAt';

export interface AdminReportQueryParams {
  reportType: AdminReportType;
  scope?: AdminReportScope;
  representativeId?: string;
  bankId?: string;
  governorateId?: string;
  status?: string;
  dateField?: AdminReportDateField;
  from?: string;
  to?: string;
  format?: AdminReportFormat;
  lang?: 'en' | 'ar';
  page?: number;
  limit?: number;
}

export interface AdminReportFiltersMeta {
  banks: Array<{
    id: string;
    name: string;
    code: string;
    isActive: boolean;
  }>;
  inspectors: Array<{
    id: string;
    representativeId: string;
    name: string;
    userId: string | null;
    isActive: boolean;
    governorateId: string | null;
    governorateName: string | null;
    governorateNameAr: string | null;
    cityName: string | null;
    cityNameAr: string | null;
  }>;
  governorates: Array<{
    id: string;
    code: string;
    name: string;
    nameAr: string | null;
  }>;
}

export interface AdminReportInspectorSummaryRow {
  representativeId: string;
  representativeCode: string;
  userId: string | null;
  name: string;
  phone: string | null;
  email: string | null;
  governorateName: string | null;
  governorateNameAr: string | null;
  cityName: string | null;
  cityNameAr: string | null;
  branchName: string | null;
  locationName: string | null;
  isActive: boolean;
  totalAssigned: number;
  inProgress: number;
  underReview: number;
  completed: number;
  approved: number;
  totalCompleted: number;
  rejected: number;
  cancelled: number;
  activeDaysCount: number;
  banksServedCount: number;
  assignmentsSent: number;
  assignmentsAccepted: number;
  assignmentsRejected: number;
  acceptanceRatePct: number;
  approvalRatePct: number;
  avgTurnaroundHours: number;
  avgTurnaroundDays: number;
  totalValuation: number;
  averageValuation: number;
  checklistPassCount: number;
  checklistFailCount: number;
  checklistReshootCount: number;
  checklistPassRatePct: number;
}

export interface AdminReportBankSummaryRow {
  bankId: string;
  bankCode: string;
  bankName: string;
  email: string | null;
  phone: string | null;
  isActive: boolean;
  createdAt: string;
  activeMembersCount: number;
  totalRequests: number;
  pendingInitialApproval: number;
  pendingAssignment: number;
  inField: number;
  underReview: number;
  completed: number;
  approved: number;
  rejected: number;
  cancelled: number;
  approvalRatePct: number;
  avgTurnaroundHours: number;
  avgTurnaroundDays: number;
  totalValuation: number;
  averageValuation: number;
  checklistPassRatePct: number;
}

export interface AdminReportRequestDetailRow {
  requestId: string;
  requestNumber: string;
  status: string;
  priority: string;
  bankId: string;
  bankCode: string;
  bankName: string;
  customerName: string;
  customerPhone: string;
  vehicleVin: string | null;
  plateNumber: string | null;
  brandName: string | null;
  modelName: string | null;
  manufactureYear: number | null;
  governorateName: string | null;
  governorateNameAr: string | null;
  cityName: string | null;
  cityNameAr: string | null;
  inspectorId: string | null;
  inspectorCode: string | null;
  inspectorName: string | null;
  requestedAt: string;
  completedAt: string | null;
  turnaroundHours: number | null;
  estimatedValue: number | null;
}

export interface AdminReportPreviewResult {
  meta: {
    reportType: AdminReportType;
    scope: AdminReportScope;
    targetId: string | null;
    targetLabel: string;
    from: string | null;
    to: string | null;
    dateField: AdminReportDateField;
    generatedAt: string;
    lang: 'en' | 'ar';
  };
  overview: {
    totalEntities: number;
    activeEntities: number;
    totalRequests: number;
    activePipeline: number;
    completed: number;
    approved: number;
    totalCompleted: number;
    rejected: number;
    cancelled: number;
    approvalRatePct: number;
    totalValuation: number;
    averageValuation: number;
    avgTurnaroundHours: number;
    avgTurnaroundDays: number;
    totalAssignments: number;
    acceptedAssignments: number;
    rejectedAssignments: number;
    acceptanceRatePct: number;
    checklistPassRatePct: number;
  };
  trend: Array<{
    date: string;
    totalRequests: number;
    approvedCount: number;
    rejectedCount: number;
    totalValuation: number;
  }>;
  statusBreakdown: Array<{
    status: string;
    count: number;
    percentage: number;
  }>;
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

export interface AdminReportHistoryItem {
  id: string;
  fileName: string | null;
  format: string;
  status: string;
  createdAt: string;
  generatedBy: {
    id: string;
    firstName: string;
    lastName: string;
    email: string;
  };
  data: Record<string, unknown> | null;
}

function buildQueryParams(params: AdminReportQueryParams) {
  const clean: Record<string, string | number> = {
    reportType: params.reportType,
  };
  if (params.scope) clean.scope = params.scope;
  if (params.representativeId) clean.representativeId = params.representativeId;
  if (params.bankId) clean.bankId = params.bankId;
  if (params.governorateId) clean.governorateId = params.governorateId;
  if (params.status) clean.status = params.status;
  if (params.dateField) clean.dateField = params.dateField;
  if (params.from) clean.from = params.from;
  if (params.to) clean.to = params.to;
  if (params.format) clean.format = params.format;
  if (params.lang) clean.lang = params.lang;
  if (params.page) clean.page = params.page;
  if (params.limit) clean.limit = params.limit;
  return clean;
}

export async function fetchReportFilters(): Promise<AdminReportFiltersMeta> {
  const res = await api.get<{ status: string; data: AdminReportFiltersMeta }>(
    '/reports/filters',
  );
  return (res.data as any).data ?? res.data;
}

export async function fetchReportPreview(
  params: AdminReportQueryParams,
): Promise<AdminReportPreviewResult> {
  const res = await api.get<{ status: string; data: AdminReportPreviewResult }>(
    '/reports/preview',
    { params: buildQueryParams(params) },
  );
  return (res.data as any).data ?? res.data;
}

export async function fetchReportHistory(
  limit = 10,
): Promise<AdminReportHistoryItem[]> {
  const res = await api.get<{ status: string; data: AdminReportHistoryItem[] }>(
    '/reports/history',
    { params: { limit } },
  );
  return (res.data as any).data ?? res.data ?? [];
}

export async function downloadAdminReport(
  params: AdminReportQueryParams,
): Promise<{ blob: Blob; filename: string }> {
  const format = params.format ?? 'xlsx';
  const res = await api.get('/reports/export', {
    params: buildQueryParams({ ...params, format }),
    responseType: 'blob',
    timeout: 60_000,
  });

  const disposition = String(res.headers?.['content-disposition'] || '');
  const match = /filename="([^"]+)"/i.exec(disposition);
  const fallback = `EuroInspect-${params.reportType.toLowerCase()}-report.${format}`;

  return {
    blob: res.data,
    filename: match?.[1] || fallback,
  };
}
