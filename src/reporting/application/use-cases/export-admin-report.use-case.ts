import { Inject, Injectable } from '@nestjs/common';
import { ADMIN_REPORT_DATA_PROVIDER } from '../../domain/interfaces/admin-report-data-provider.interface';
import type { IAdminReportDataProvider } from '../../domain/interfaces/admin-report-data-provider.interface';
import { SPREADSHEET_GENERATOR_SERVICE } from '../../domain/interfaces/spreadsheet-generator.interface';
import type { ISpreadsheetGeneratorService } from '../../domain/interfaces/spreadsheet-generator.interface';
import { AdminReportActor } from '../../domain/models/admin-report.model';
import { AdminReportQueryDto } from '../../presentation/dto/admin-report-query.dto';
import {
  buildSafeReportFilename,
  resolveAdminReportFilter,
  resolveExportFormat,
} from '../services/admin-report-filter.helper';

export interface ExportAdminReportResult {
  buffer: Buffer;
  filename: string;
  contentType: string;
  rowCount: number;
  targetLabel: string;
}

@Injectable()
export class ExportAdminReportUseCase {
  constructor(
    @Inject(ADMIN_REPORT_DATA_PROVIDER)
    private readonly dataProvider: IAdminReportDataProvider,
    @Inject(SPREADSHEET_GENERATOR_SERVICE)
    private readonly spreadsheetGenerator: ISpreadsheetGeneratorService,
  ) {}

  async execute(
    query: AdminReportQueryDto,
    actor: AdminReportActor,
  ): Promise<ExportAdminReportResult> {
    const filter = resolveAdminReportFilter(query);
    const format = resolveExportFormat(query.format);

    const dataset = await this.dataProvider.buildReportDataset(filter, actor);
    const buffer = await this.spreadsheetGenerator.generateWorkbookBuffer(
      dataset,
      format,
    );

    const filename = buildSafeReportFilename({
      reportType: dataset.meta.reportType,
      scope: dataset.meta.scope,
      targetLabel: dataset.meta.targetLabel,
      from: dataset.meta.from,
      to: dataset.meta.to,
      format,
    });

    await this.dataProvider.recordExportHistory({
      actorId: actor.id,
      fileName: filename,
      format,
      metadata: {
        reportType: dataset.meta.reportType,
        scope: dataset.meta.scope,
        targetId: dataset.meta.targetId,
        targetLabel: dataset.meta.targetLabel,
        from: dataset.meta.from?.toISOString() ?? null,
        to: dataset.meta.to?.toISOString() ?? null,
        dateField: dataset.meta.dateField,
        lang: dataset.meta.lang,
        totalRequests: dataset.overview.totalRequests,
        totalEntities: dataset.overview.totalEntities,
      },
    });

    const contentType =
      format === 'csv'
        ? 'text/csv; charset=utf-8'
        : 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';

    return {
      buffer,
      filename,
      contentType,
      rowCount: dataset.requests.length,
      targetLabel: dataset.meta.targetLabel,
    };
  }
}
