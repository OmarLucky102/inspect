import {
  AdminReportActor,
  AdminReportDataset,
  AdminReportFilter,
  AdminReportFiltersMeta,
  AdminReportFormat,
  AdminReportHistoryItem,
} from '../models/admin-report.model';

export const ADMIN_REPORT_DATA_PROVIDER = Symbol('ADMIN_REPORT_DATA_PROVIDER');

export interface IAdminReportDataProvider {
  buildReportDataset(
    filter: AdminReportFilter,
    actor: AdminReportActor,
  ): Promise<AdminReportDataset>;

  listReportFiltersMeta(): Promise<AdminReportFiltersMeta>;

  recordExportHistory(input: {
    actorId: string;
    fileName: string;
    format: AdminReportFormat;
    metadata: Record<string, unknown>;
  }): Promise<void>;

  listExportHistory(limit?: number): Promise<AdminReportHistoryItem[]>;
}
