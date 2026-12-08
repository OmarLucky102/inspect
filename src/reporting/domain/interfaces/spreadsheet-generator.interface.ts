import {
  AdminReportDataset,
  AdminReportFormat,
} from '../models/admin-report.model';

export const SPREADSHEET_GENERATOR_SERVICE = Symbol(
  'SPREADSHEET_GENERATOR_SERVICE',
);

export interface ISpreadsheetGeneratorService {
  generateWorkbookBuffer(
    dataset: AdminReportDataset,
    format: AdminReportFormat,
  ): Promise<Buffer>;
}
