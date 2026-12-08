import { ReportLanguage } from './report-language.type';
import { InspectionStatus } from '../../../inspection/domain/value-objects/inspection-status.enum';

export type AdminReportType = 'INSPECTORS' | 'BANKS';
export type AdminReportScope = 'ALL' | 'SINGLE';
export type AdminReportFormat = 'xlsx' | 'csv';
export type AdminReportDateField =
  'requestedAt' | 'assignedAt' | 'completedAt' | 'createdAt';

export interface AdminReportFilter {
  reportType: AdminReportType;
  scope: AdminReportScope;
  representativeId?: string;
  bankId?: string;
  governorateId?: string;
  status?: InspectionStatus;
  dateField: AdminReportDateField;
  from?: Date;
  to?: Date;
  lang: ReportLanguage;
}

export interface AdminReportActor {
  id: string;
  email?: string;
  name?: string;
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
  createdAt: Date;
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
  captureMode: string;
  bankId: string;
  bankCode: string;
  bankName: string;
  customerName: string;
  customerPhone: string;
  customerNationalId: string | null;
  vehicleVin: string | null;
  plateNumber: string | null;
  brandName: string | null;
  modelName: string | null;
  trimName: string | null;
  categoryName: string | null;
  manufactureYear: number | null;
  mileage: number | null;
  colorName: string | null;
  insuranceValue: number | null;
  governorateName: string | null;
  governorateNameAr: string | null;
  cityName: string | null;
  cityNameAr: string | null;
  address: string | null;
  inspectorId: string | null;
  inspectorUserId?: string | null;
  inspectorCode: string | null;
  inspectorName: string | null;
  reviewerId: string | null;
  reviewerName: string | null;
  requestedAt: Date;
  assignedAt: Date | null;
  completedAt: Date | null;
  updatedAt: Date;
  turnaroundHours: number | null;
  turnaroundDays: number | null;
  estimatedValue: number | null;
  valuationApproved: boolean | null;
  valuationNotes: string | null;
  checklistPassCount: number;
  checklistFailCount: number;
  checklistReshootCount: number;
  notes: string | null;
}

export interface AdminReportAssignmentRow {
  assignmentId: string;
  requestId: string;
  requestNumber: string;
  bankName: string;
  inspectorCode: string | null;
  inspectorName: string;
  assignedByName: string | null;
  status: string;
  rejectedReason: string | null;
  assignedAt: Date;
  acceptedAt: Date | null;
  rejectedAt: Date | null;
}

export interface AdminReportBankMemberRow {
  bankId: string;
  bankCode: string;
  bankName: string;
  userId: string;
  fullName: string;
  email: string;
  phone: string;
  role: string;
  isPrimary: boolean;
  membershipStatus: string;
  userIsActive: boolean;
  joinedAt: Date;
}

export interface AdminReportTrendPoint {
  date: string;
  totalRequests: number;
  approvedCount: number;
  rejectedCount: number;
  totalValuation: number;
}

export interface AdminReportStatusBreakdownItem {
  status: string;
  count: number;
  percentage: number;
}

export interface AdminReportOverview {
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
}

export interface AdminReportMetadata {
  reportType: AdminReportType;
  scope: AdminReportScope;
  targetId: string | null;
  targetLabel: string;
  from: Date | null;
  to: Date | null;
  dateField: AdminReportDateField;
  generatedAt: Date;
  generatedById: string;
  generatedByName: string;
  generatedByEmail: string | null;
  lang: ReportLanguage;
  appliedFilters: {
    status: string | null;
    governorateId: string | null;
    bankId: string | null;
    representativeId: string | null;
  };
}

export interface AdminReportDataset {
  meta: AdminReportMetadata;
  overview: AdminReportOverview;
  trend: AdminReportTrendPoint[];
  statusBreakdown: AdminReportStatusBreakdownItem[];
  inspectors: AdminReportInspectorSummaryRow[];
  banks: AdminReportBankSummaryRow[];
  requests: AdminReportRequestDetailRow[];
  assignments: AdminReportAssignmentRow[];
  bankMembers: AdminReportBankMemberRow[];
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

export interface AdminReportHistoryItem {
  id: string;
  fileName: string | null;
  format: string;
  status: string;
  startedAt: Date;
  completedAt: Date | null;
  createdAt: Date;
  generatedBy: {
    id: string;
    firstName: string;
    lastName: string;
    email: string;
  };
  data: Record<string, unknown> | null;
}
