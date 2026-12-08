import { Inject, Injectable } from '@nestjs/common';
import { ADMIN_REPORT_DATA_PROVIDER } from '../../domain/interfaces/admin-report-data-provider.interface';
import type { IAdminReportDataProvider } from '../../domain/interfaces/admin-report-data-provider.interface';
import {
  AdminReportFiltersMeta,
  AdminReportHistoryItem,
} from '../../domain/models/admin-report.model';

@Injectable()
export class GetAdminReportMetaUseCase {
  constructor(
    @Inject(ADMIN_REPORT_DATA_PROVIDER)
    private readonly dataProvider: IAdminReportDataProvider,
  ) {}

  async getFilters(): Promise<AdminReportFiltersMeta> {
    return this.dataProvider.listReportFiltersMeta();
  }

  async getHistory(limit?: number): Promise<AdminReportHistoryItem[]> {
    return this.dataProvider.listExportHistory(limit);
  }
}
