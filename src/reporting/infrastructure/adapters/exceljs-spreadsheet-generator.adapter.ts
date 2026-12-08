import { Injectable } from '@nestjs/common';
import ExcelJS from 'exceljs';
import { ISpreadsheetGeneratorService } from '../../domain/interfaces/spreadsheet-generator.interface';
import {
  AdminReportDataset,
  AdminReportFormat,
} from '../../domain/models/admin-report.model';
import {
  AdminReportLabels,
  getAdminReportLabels,
} from '../i18n/admin-report-labels';

interface ColumnSpec<T> {
  key: string;
  header: string;
  value: (row: T) => string | number | Date | null | undefined;
  numFmt?: string;
  align?: 'left' | 'center' | 'right';
  totalAggregation?: 'sum' | 'avg' | 'label';
}

const CURRENCY_FMT = '#,##0.00';
const INT_FMT = '#,##0';
const DECIMAL_FMT = '#,##0.0';
const DATE_FMT = 'yyyy-mm-dd hh:mm';

const STATUS_BADGE_COLORS: Record<string, { fill: string; font: string }> = {
  APPROVED: { fill: 'FFD1FAE5', font: 'FF065F46' },
  COMPLETED: { fill: 'FFCCFBF1', font: 'FF115E59' },
  UNDER_REVIEW: { fill: 'FFE0F2FE', font: 'FF075985' },
  IN_PROGRESS: { fill: 'FFEDE9FE', font: 'FF5B21B6' },
  ASSIGNED: { fill: 'FFDBEAFE', font: 'FF1E40AF' },
  PENDING_ASSIGNMENT: { fill: 'FFFEF3C7', font: 'FF92400E' },
  PENDING: { fill: 'FFFEF3C7', font: 'FF92400E' },
  REJECTED: { fill: 'FFFFE4E6', font: 'FF9F1239' },
  CANCELLED: { fill: 'FFF1F5F9', font: 'FF475569' },
};

@Injectable()
export class ExceljsSpreadsheetGeneratorAdapter implements ISpreadsheetGeneratorService {
  async generateWorkbookBuffer(
    dataset: AdminReportDataset,
    format: AdminReportFormat,
  ): Promise<Buffer> {
    const labels = getAdminReportLabels(dataset.meta.lang);

    if (format === 'csv') {
      return this.generateCsvBuffer(dataset, labels);
    }

    return this.generateXlsxBuffer(dataset, labels);
  }

  private async generateXlsxBuffer(
    dataset: AdminReportDataset,
    labels: AdminReportLabels,
  ): Promise<Buffer> {
    const workbook = new ExcelJS.Workbook();
    workbook.creator = dataset.meta.generatedByName || 'EuroInspect 360';
    workbook.created = dataset.meta.generatedAt;
    workbook.modified = dataset.meta.generatedAt;

    const isAr = dataset.meta.lang === 'ar';

    this.buildSummarySheet(workbook, dataset, labels, isAr);

    if (dataset.meta.reportType === 'INSPECTORS') {
      this.writeTableSheet(
        workbook,
        labels.sheets.inspectorsPerformance,
        dataset.inspectors,
        this.getInspectorColumns(labels, isAr),
        isAr,
        labels.columns.totalRow,
      );
      this.buildRepresentativesBreakdownSheet(workbook, dataset, labels, isAr);
    } else {
      this.writeTableSheet(
        workbook,
        labels.sheets.banksPerformance,
        dataset.banks,
        this.getBankColumns(labels),
        isAr,
        labels.columns.totalRow,
      );
    }

    this.writeTableSheet(
      workbook,
      labels.sheets.dailyTrend,
      dataset.trend,
      this.getTrendColumns(labels),
      isAr,
      labels.columns.totalRow,
    );

    this.writeTableSheet(
      workbook,
      labels.sheets.requestDetails,
      dataset.requests,
      this.getRequestColumns(labels, isAr),
      isAr,
      labels.columns.totalRow,
      'status',
    );

    if (dataset.meta.reportType === 'INSPECTORS') {
      this.writeTableSheet(
        workbook,
        labels.sheets.assignments,
        dataset.assignments,
        this.getAssignmentColumns(labels),
        isAr,
        undefined,
        'status',
      );
    } else {
      this.writeTableSheet(
        workbook,
        labels.sheets.bankMembers,
        dataset.bankMembers,
        this.getBankMemberColumns(labels),
        isAr,
      );
    }

    const raw = await workbook.xlsx.writeBuffer();
    return Buffer.isBuffer(raw) ? raw : Buffer.from(raw);
  }

  private buildSummarySheet(
    workbook: ExcelJS.Workbook,
    dataset: AdminReportDataset,
    labels: AdminReportLabels,
    isAr: boolean,
  ): void {
    const sheet = workbook.addWorksheet(labels.sheets.summary, {
      views: [{ rightToLeft: isAr, showGridLines: true }],
    });

    const isInspectors = dataset.meta.reportType === 'INSPECTORS';
    const title = isInspectors
      ? labels.inspectorsReportTitle
      : labels.banksReportTitle;

    // Banner Title
    sheet.mergeCells('A1:D1');
    const brandCell = sheet.getCell('A1');
    brandCell.value = labels.brandTitle;
    brandCell.font = { bold: true, size: 11, color: { argb: 'FFEA580C' } };
    brandCell.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FF0F172A' },
    };
    brandCell.alignment = {
      vertical: 'middle',
      horizontal: isAr ? 'right' : 'left',
      indent: 1,
    };
    sheet.getRow(1).height = 24;

    sheet.mergeCells('A2:D2');
    const titleCell = sheet.getCell('A2');
    titleCell.value = title;
    titleCell.font = { bold: true, size: 15, color: { argb: 'FFFFFFFF' } };
    titleCell.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FF0F172A' },
    };
    titleCell.alignment = {
      vertical: 'middle',
      horizontal: isAr ? 'right' : 'left',
      indent: 1,
    };
    sheet.getRow(2).height = 30;

    const rangeDisplay =
      dataset.meta.from || dataset.meta.to
        ? `${dataset.meta.from ? dataset.meta.from.toISOString().slice(0, 16).replace('T', ' ') : labels.meta.fromStart} ${labels.meta.toLabel} ${dataset.meta.to ? dataset.meta.to.toISOString().slice(0, 16).replace('T', ' ') : labels.meta.untilNow}`
        : labels.meta.allTime;

    const metaPairs: Array<[string, string]> = [
      [labels.meta.reportType, dataset.meta.reportType],
      [labels.meta.scope, dataset.meta.scope],
      [labels.meta.target, dataset.meta.targetLabel],
      [labels.meta.dateRange, rangeDisplay],
      [labels.meta.dateBasis, dataset.meta.dateField],
      [
        labels.meta.generatedBy,
        dataset.meta.generatedByEmail
          ? `${dataset.meta.generatedByName} (${dataset.meta.generatedByEmail})`
          : dataset.meta.generatedByName,
      ],
      [
        labels.meta.generatedAt,
        dataset.meta.generatedAt.toISOString().slice(0, 19).replace('T', ' '),
      ],
    ];

    let rowIdx = 4;
    for (const [k, v] of metaPairs) {
      const row = sheet.getRow(rowIdx);
      row.getCell(1).value = k;
      row.getCell(1).font = { bold: true, color: { argb: 'FF334155' } };
      row.getCell(1).fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: 'FFF1F5F9' },
      };
      sheet.mergeCells(rowIdx, 2, rowIdx, 4);
      row.getCell(2).value = v;
      row.getCell(2).font = { color: { argb: 'FF0F172A' } };
      row.height = 20;
      this.applyBorder(row.getCell(1));
      this.applyBorder(row.getCell(2));
      this.applyBorder(row.getCell(3));
      this.applyBorder(row.getCell(4));
      rowIdx += 1;
    }

    rowIdx += 1;
    sheet.mergeCells(rowIdx, 1, rowIdx, 4);
    const kpiSection = sheet.getCell(rowIdx, 1);
    kpiSection.value = labels.kpis.sectionTitle;
    kpiSection.font = { bold: true, size: 12, color: { argb: 'FFFFFFFF' } };
    kpiSection.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FF1E293B' },
    };
    sheet.getRow(rowIdx).height = 24;
    rowIdx += 1;

    const ov = dataset.overview;
    const totalCompletedOv = ov.totalCompleted ?? ov.completed + ov.approved;
    const kpiRows: Array<[string, number, string]> = [
      [
        isInspectors ? labels.kpis.totalInspectors : labels.kpis.totalBanks,
        ov.totalEntities,
        INT_FMT,
      ],
      [
        isInspectors ? labels.kpis.activeInspectors : labels.kpis.activeBanks,
        ov.activeEntities,
        INT_FMT,
      ],
      [labels.kpis.totalRequests, ov.totalRequests, INT_FMT],
      [labels.kpis.activePipeline, ov.activePipeline, INT_FMT],
      [labels.kpis.totalCompleted, totalCompletedOv, INT_FMT],
      [labels.kpis.completed, ov.completed, INT_FMT],
      [labels.kpis.approved, ov.approved, INT_FMT],
      [labels.kpis.rejected, ov.rejected, INT_FMT],
      [labels.kpis.cancelled, ov.cancelled, INT_FMT],
      [labels.kpis.approvalRate, ov.approvalRatePct, DECIMAL_FMT],
      ...(isInspectors
        ? ([
            [labels.kpis.acceptanceRate, ov.acceptanceRatePct, DECIMAL_FMT],
          ] as Array<[string, number, string]>)
        : []),
      [labels.kpis.totalValuation, ov.totalValuation, CURRENCY_FMT],
      [labels.kpis.averageValuation, ov.averageValuation, CURRENCY_FMT],
      [labels.kpis.avgTurnaroundHours, ov.avgTurnaroundHours, DECIMAL_FMT],
      [labels.kpis.avgTurnaroundDays, ov.avgTurnaroundDays, DECIMAL_FMT],
      [labels.kpis.checklistPassRate, ov.checklistPassRatePct, DECIMAL_FMT],
    ];

    for (let i = 0; i < kpiRows.length; i += 1) {
      const [label, value, fmt] = kpiRows[i];
      const row = sheet.getRow(rowIdx);
      sheet.mergeCells(rowIdx, 1, rowIdx, 2);
      sheet.mergeCells(rowIdx, 3, rowIdx, 4);
      row.getCell(1).value = label;
      row.getCell(1).font = { bold: true, color: { argb: 'FF1E293B' } };
      row.getCell(3).value = value;
      row.getCell(3).numFmt = fmt;
      row.getCell(3).font = { bold: true, color: { argb: 'FF0F172A' } };
      row.getCell(3).alignment = { horizontal: isAr ? 'left' : 'right' };

      const bg = i % 2 === 0 ? 'FFFFFFFF' : 'FFF8FAFC';
      for (let c = 1; c <= 4; c += 1) {
        row.getCell(c).fill = {
          type: 'pattern',
          pattern: 'solid',
          fgColor: { argb: bg },
        };
        this.applyBorder(row.getCell(c));
      }
      row.height = 20;
      rowIdx += 1;
    }

    sheet.getColumn(1).width = 28;
    sheet.getColumn(2).width = 26;
    sheet.getColumn(3).width = 22;
    sheet.getColumn(4).width = 22;

    if (isInspectors && dataset.inspectors.length > 0) {
      rowIdx += 1;
      const summaryCols = 13;
      sheet.mergeCells(rowIdx, 1, rowIdx, summaryCols);
      const secCell = sheet.getCell(rowIdx, 1);
      secCell.value = labels.kpis.inspectorsSummarySection;
      secCell.font = { bold: true, size: 12, color: { argb: 'FFFFFFFF' } };
      secCell.fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: 'FF1E293B' },
      };
      secCell.alignment = {
        vertical: 'middle',
        horizontal: isAr ? 'right' : 'left',
        indent: 1,
      };
      sheet.getRow(rowIdx).height = 24;
      rowIdx += 1;

      const c = labels.columns;
      const repHeaders = [
        c.inspectorCode,
        c.inspectorName,
        c.status,
        c.governorate,
        c.activeDays,
        c.totalAssigned,
        c.totalCompleted,
        c.approved,
        c.completed,
        c.inProgress,
        c.underReview,
        c.rejected,
        c.totalValuation,
      ];

      const headerRow = sheet.getRow(rowIdx);
      repHeaders.forEach((h, idx) => {
        const cell = headerRow.getCell(idx + 1);
        cell.value = h;
        cell.font = { bold: true, size: 10, color: { argb: 'FFFFFFFF' } };
        cell.fill = {
          type: 'pattern',
          pattern: 'solid',
          fgColor: { argb: 'FF0F172A' },
        };
        cell.alignment = {
          vertical: 'middle',
          horizontal: idx >= 4 ? 'right' : isAr ? 'right' : 'left',
          wrapText: true,
        };
        this.applyBorder(cell, 'FF334155');
      });
      headerRow.height = 24;
      rowIdx += 1;

      const firstRepRow = rowIdx;
      dataset.inspectors.forEach((rep, idx) => {
        const row = sheet.getRow(rowIdx);
        const totalCompleted =
          rep.totalCompleted ?? rep.completed + rep.approved;
        const govName =
          (isAr
            ? rep.governorateNameAr || rep.governorateName
            : rep.governorateName) ??
          rep.branchName ??
          '';
        const vals: Array<string | number> = [
          rep.representativeCode,
          rep.name,
          rep.isActive ? c.active : c.inactive,
          govName,
          rep.activeDaysCount ?? 0,
          rep.totalAssigned,
          totalCompleted,
          rep.approved,
          rep.completed,
          rep.inProgress,
          rep.underReview,
          rep.rejected,
          rep.totalValuation,
        ];

        const bg = idx % 2 === 0 ? 'FFFFFFFF' : 'FFF8FAFC';
        vals.forEach((val, colIdx) => {
          const cell = row.getCell(colIdx + 1);
          cell.value = val;
          if (colIdx === 12) {
            cell.numFmt = CURRENCY_FMT;
          } else if (colIdx >= 4) {
            cell.numFmt = INT_FMT;
          }
          cell.alignment = {
            vertical: 'middle',
            horizontal:
              colIdx === 2
                ? 'center'
                : colIdx >= 4
                  ? 'right'
                  : isAr
                    ? 'right'
                    : 'left',
          };
          if (colIdx === 6) {
            cell.fill = {
              type: 'pattern',
              pattern: 'solid',
              fgColor: { argb: 'FFD1FAE5' },
            };
            cell.font = { bold: true, color: { argb: 'FF065F46' } };
          } else {
            cell.fill = {
              type: 'pattern',
              pattern: 'solid',
              fgColor: { argb: bg },
            };
            cell.font = {
              bold: colIdx === 1,
              color: { argb: 'FF0F172A' },
            };
          }
          this.applyBorder(cell);
        });
        row.height = 20;
        rowIdx += 1;
      });
      const lastRepRow = rowIdx - 1;

      const totalRow = sheet.getRow(rowIdx);
      for (let colIdx = 0; colIdx < summaryCols; colIdx += 1) {
        const cell = totalRow.getCell(colIdx + 1);
        const colLetter = this.columnIndexToLetter(colIdx + 1);
        if (colIdx === 0) {
          cell.value = labels.columns.totalRow;
        } else if (colIdx >= 4) {
          cell.value = {
            formula: `SUM(${colLetter}${firstRepRow}:${colLetter}${lastRepRow})`,
          };
          cell.numFmt = colIdx === 12 ? CURRENCY_FMT : INT_FMT;
        } else {
          cell.value = '';
        }
        cell.font = { bold: true, color: { argb: 'FF0F172A' } };
        cell.fill = {
          type: 'pattern',
          pattern: 'solid',
          fgColor: { argb: 'FFE2E8F0' },
        };
        cell.alignment = {
          vertical: 'middle',
          horizontal: colIdx >= 4 ? 'right' : isAr ? 'right' : 'left',
        };
        this.applyBorder(cell, 'FF94A3B8');
      }
      totalRow.height = 22;

      for (let colIdx = 5; colIdx <= summaryCols; colIdx += 1) {
        sheet.getColumn(colIdx).width = colIdx === 13 ? 22 : 16;
      }
    }
  }

  private buildRepresentativesBreakdownSheet(
    workbook: ExcelJS.Workbook,
    dataset: AdminReportDataset,
    labels: AdminReportLabels,
    isAr: boolean,
  ): void {
    const safeName = labels.sheets.representativesBreakdown.slice(0, 31);
    const sheet = workbook.addWorksheet(safeName, {
      views: [{ rightToLeft: isAr, showGridLines: true }],
    });

    const totalCols = 18;
    const rangeDisplay =
      dataset.meta.from || dataset.meta.to
        ? `${dataset.meta.from ? dataset.meta.from.toISOString().slice(0, 16).replace('T', ' ') : labels.meta.fromStart} ${labels.meta.toLabel} ${dataset.meta.to ? dataset.meta.to.toISOString().slice(0, 16).replace('T', ' ') : labels.meta.untilNow}`
        : labels.meta.allTime;

    sheet.mergeCells(1, 1, 1, totalCols);
    const brandCell = sheet.getCell(1, 1);
    brandCell.value = labels.brandTitle;
    brandCell.font = { bold: true, size: 11, color: { argb: 'FFEA580C' } };
    brandCell.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FF0F172A' },
    };
    brandCell.alignment = {
      vertical: 'middle',
      horizontal: isAr ? 'right' : 'left',
      indent: 1,
    };
    sheet.getRow(1).height = 22;

    sheet.mergeCells(2, 1, 2, totalCols);
    const titleCell = sheet.getCell(2, 1);
    titleCell.value = `${labels.breakdown.sheetTitle}  —  ${dataset.meta.targetLabel}  (${rangeDisplay})`;
    titleCell.font = { bold: true, size: 13, color: { argb: 'FFFFFFFF' } };
    titleCell.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FF0F172A' },
    };
    titleCell.alignment = {
      vertical: 'middle',
      horizontal: isAr ? 'right' : 'left',
      indent: 1,
    };
    sheet.getRow(2).height = 28;

    const c = labels.columns;
    let rowIdx = 4;

    const reqMatchesInspector = (
      req: AdminReportDataset['requests'][number],
      rep: AdminReportDataset['inspectors'][number],
    ): boolean => {
      if (req.inspectorId === rep.representativeId) return true;
      if (
        rep.userId &&
        (req.inspectorUserId === rep.userId || req.inspectorId === rep.userId)
      ) {
        return true;
      }
      if (
        rep.representativeCode &&
        req.inspectorCode === rep.representativeCode
      ) {
        return true;
      }
      return false;
    };

    const requestHeaders = [
      c.rowNumber,
      c.requestNumber,
      c.status,
      c.priority,
      c.bankName,
      c.customerName,
      c.customerPhone,
      c.vehicleSummary,
      c.vin,
      c.plateNumber,
      c.governorate,
      c.city,
      c.requestedAt,
      c.completedAt,
      c.turnaroundHours,
      c.estimatedValue,
      c.checklistSummary,
      c.notes,
    ];

    for (const rep of dataset.inspectors) {
      const repRequests = dataset.requests.filter((r) =>
        reqMatchesInspector(r, rep),
      );
      const totalCompleted = rep.totalCompleted ?? rep.completed + rep.approved;
      const govText = isAr
        ? rep.governorateNameAr || rep.governorateName
        : rep.governorateName;
      const cityText = isAr ? rep.cityNameAr || rep.cityName : rep.cityName;
      const regionParts = [rep.branchName, govText, cityText, rep.locationName]
        .filter(Boolean)
        .join(' • ');
      const contactParts = [rep.phone, rep.email].filter(Boolean).join(' | ');

      // Representative Identity Header Banner
      sheet.mergeCells(rowIdx, 1, rowIdx, totalCols);
      const repBanner = sheet.getCell(rowIdx, 1);
      const statusText = rep.isActive ? c.active : c.inactive;
      repBanner.value = `[${rep.representativeCode}]  ${rep.name}  (${statusText})${contactParts ? `   |   ${contactParts}` : ''}${regionParts ? `   |   ${regionParts}` : ''}`;
      repBanner.font = { bold: true, size: 11, color: { argb: 'FFFFFFFF' } };
      repBanner.fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: 'FF1E293B' },
      };
      repBanner.alignment = {
        vertical: 'middle',
        horizontal: isAr ? 'right' : 'left',
        indent: 1,
      };
      sheet.getRow(rowIdx).height = 24;
      rowIdx += 1;

      // Representative Salary & Performance Summary Strip (Labels + Values)
      const metricPairs: Array<{
        label: string;
        value: number;
        fmt: string;
        highlight?: boolean;
      }> = [
        { label: c.totalAssigned, value: rep.totalAssigned, fmt: INT_FMT },
        {
          label: c.totalCompleted,
          value: totalCompleted,
          fmt: INT_FMT,
          highlight: true,
        },
        { label: c.approved, value: rep.approved, fmt: INT_FMT },
        { label: c.completed, value: rep.completed, fmt: INT_FMT },
        { label: c.inProgress, value: rep.inProgress, fmt: INT_FMT },
        { label: c.underReview, value: rep.underReview, fmt: INT_FMT },
        { label: c.rejected, value: rep.rejected, fmt: INT_FMT },
        { label: c.cancelled, value: rep.cancelled, fmt: INT_FMT },
        {
          label: c.activeDays,
          value: rep.activeDaysCount ?? 0,
          fmt: INT_FMT,
        },
        {
          label: c.banksServed,
          value: rep.banksServedCount ?? 0,
          fmt: INT_FMT,
        },
        { label: c.assignmentsSent, value: rep.assignmentsSent, fmt: INT_FMT },
        {
          label: c.assignmentsAccepted,
          value: rep.assignmentsAccepted,
          fmt: INT_FMT,
        },
        {
          label: c.assignmentsRejected,
          value: rep.assignmentsRejected,
          fmt: INT_FMT,
        },
        {
          label: c.acceptanceRatePct,
          value: rep.acceptanceRatePct,
          fmt: DECIMAL_FMT,
        },
        {
          label: c.approvalRatePct,
          value: rep.approvalRatePct,
          fmt: DECIMAL_FMT,
        },
        {
          label: c.avgTurnaroundHours,
          value: rep.avgTurnaroundHours,
          fmt: DECIMAL_FMT,
        },
        {
          label: c.checklistPassRatePct,
          value: rep.checklistPassRatePct,
          fmt: DECIMAL_FMT,
        },
        {
          label: c.totalValuation,
          value: rep.totalValuation,
          fmt: CURRENCY_FMT,
        },
      ];

      const metricLabelRow = sheet.getRow(rowIdx);
      const metricValueRow = sheet.getRow(rowIdx + 1);
      metricPairs.forEach((m, idx) => {
        const lCell = metricLabelRow.getCell(idx + 1);
        lCell.value = m.label;
        lCell.font = { bold: true, size: 9, color: { argb: 'FF334155' } };
        lCell.fill = {
          type: 'pattern',
          pattern: 'solid',
          fgColor: { argb: m.highlight ? 'FFD1FAE5' : 'FFF1F5F9' },
        };
        lCell.alignment = {
          vertical: 'middle',
          horizontal: 'center',
          wrapText: true,
        };
        this.applyBorder(lCell, 'FFCBD5E1');

        const vCell = metricValueRow.getCell(idx + 1);
        vCell.value = m.value;
        vCell.numFmt = m.fmt;
        vCell.font = {
          bold: true,
          size: 10,
          color: { argb: m.highlight ? 'FF065F46' : 'FF0F172A' },
        };
        vCell.fill = {
          type: 'pattern',
          pattern: 'solid',
          fgColor: { argb: m.highlight ? 'FFECFDF5' : 'FFFFFFFF' },
        };
        vCell.alignment = { vertical: 'middle', horizontal: 'center' };
        this.applyBorder(vCell, 'FFCBD5E1');
      });
      metricLabelRow.height = 24;
      metricValueRow.height = 20;
      rowIdx += 2;

      // Inspection Detail Table Header
      const subHeaderRow = sheet.getRow(rowIdx);
      requestHeaders.forEach((h, idx) => {
        const cell = subHeaderRow.getCell(idx + 1);
        cell.value = h;
        cell.font = { bold: true, size: 9.5, color: { argb: 'FFFFFFFF' } };
        cell.fill = {
          type: 'pattern',
          pattern: 'solid',
          fgColor: { argb: 'FF334155' },
        };
        cell.alignment = {
          vertical: 'middle',
          horizontal:
            idx === 0 || idx === 2 || idx === 3 || idx === 16
              ? 'center'
              : idx === 14 || idx === 15
                ? 'right'
                : isAr
                  ? 'right'
                  : 'left',
          wrapText: true,
        };
        this.applyBorder(cell, 'FF475569');
      });
      subHeaderRow.height = 22;
      rowIdx += 1;

      if (repRequests.length > 0) {
        const firstDataRow = rowIdx;
        repRequests.forEach((req, idx) => {
          const row = sheet.getRow(rowIdx);
          const bg = idx % 2 === 0 ? 'FFFFFFFF' : 'FFF8FAFC';
          const vehicleParts = [
            req.brandName,
            req.modelName,
            req.trimName,
            req.manufactureYear,
          ]
            .filter(Boolean)
            .join(' ');
          const govVal =
            (isAr
              ? req.governorateNameAr || req.governorateName
              : req.governorateName) ?? '';
          const cityVal =
            (isAr ? req.cityNameAr || req.cityName : req.cityName) ?? '';
          const checklistVal = `${req.checklistPassCount}/${req.checklistFailCount}/${req.checklistReshootCount}`;

          const vals: Array<string | number | Date | null> = [
            idx + 1,
            req.requestNumber,
            req.status,
            req.priority,
            `${req.bankName} (${req.bankCode})`,
            req.customerName,
            req.customerPhone,
            vehicleParts,
            req.vehicleVin ?? '',
            req.plateNumber ?? '',
            govVal,
            cityVal,
            req.requestedAt,
            req.completedAt ?? '',
            req.turnaroundHours ?? '',
            req.estimatedValue ?? '',
            checklistVal,
            req.notes ?? '',
          ];

          vals.forEach((val, colIdx) => {
            const cell = row.getCell(colIdx + 1);
            cell.value = val ?? '';
            if (colIdx === 0) {
              cell.numFmt = INT_FMT;
            } else if (
              (colIdx === 12 || colIdx === 13) &&
              val instanceof Date
            ) {
              cell.numFmt = DATE_FMT;
            } else if (colIdx === 14 && typeof val === 'number') {
              cell.numFmt = DECIMAL_FMT;
            } else if (colIdx === 15 && typeof val === 'number') {
              cell.numFmt = CURRENCY_FMT;
            }

            cell.alignment = {
              vertical: 'middle',
              horizontal:
                colIdx === 0 || colIdx === 2 || colIdx === 3 || colIdx === 16
                  ? 'center'
                  : colIdx === 14 || colIdx === 15
                    ? 'right'
                    : isAr
                      ? 'right'
                      : 'left',
            };

            if (colIdx === 2 && STATUS_BADGE_COLORS[req.status]) {
              const badge = STATUS_BADGE_COLORS[req.status];
              cell.fill = {
                type: 'pattern',
                pattern: 'solid',
                fgColor: { argb: badge.fill },
              };
              cell.font = { bold: true, color: { argb: badge.font } };
            } else {
              cell.fill = {
                type: 'pattern',
                pattern: 'solid',
                fgColor: { argb: bg },
              };
              cell.font = { color: { argb: 'FF0F172A' } };
            }
            this.applyBorder(cell);
          });
          row.height = 19;
          rowIdx += 1;
        });
        const lastDataRow = rowIdx - 1;

        // Representative Subtotal Row
        const subtotalRow = sheet.getRow(rowIdx);
        for (let colIdx = 0; colIdx < totalCols; colIdx += 1) {
          const cell = subtotalRow.getCell(colIdx + 1);
          if (colIdx === 0) {
            cell.value = {
              formula: `COUNTA(B${firstDataRow}:B${lastDataRow})`,
            };
            cell.numFmt = INT_FMT;
          } else if (colIdx === 1) {
            cell.value = `${labels.breakdown.repSubtotal}: ${rep.name}`;
          } else if (colIdx === 2) {
            cell.value = `${c.totalCompleted}: ${totalCompleted}`;
          } else if (colIdx === 14) {
            cell.value = {
              formula: `IFERROR(AVERAGE(O${firstDataRow}:O${lastDataRow}),0)`,
            };
            cell.numFmt = DECIMAL_FMT;
          } else if (colIdx === 15) {
            cell.value = {
              formula: `SUM(P${firstDataRow}:P${lastDataRow})`,
            };
            cell.numFmt = CURRENCY_FMT;
          } else {
            cell.value = '';
          }
          cell.font = { bold: true, color: { argb: 'FF0F172A' } };
          cell.fill = {
            type: 'pattern',
            pattern: 'solid',
            fgColor: { argb: 'FFE2E8F0' },
          };
          cell.alignment = {
            vertical: 'middle',
            horizontal:
              colIdx === 0 || colIdx === 2
                ? 'center'
                : colIdx === 14 || colIdx === 15
                  ? 'right'
                  : isAr
                    ? 'right'
                    : 'left',
          };
          this.applyBorder(cell, 'FF94A3B8');
        }
        subtotalRow.height = 21;
        rowIdx += 1;
      } else {
        sheet.mergeCells(rowIdx, 1, rowIdx, totalCols);
        const emptyCell = sheet.getCell(rowIdx, 1);
        emptyCell.value = `${labels.breakdown.repSubtotal}: ${rep.name} — ${labels.breakdown.noInspections}`;
        emptyCell.font = { italic: true, color: { argb: 'FF64748B' } };
        emptyCell.fill = {
          type: 'pattern',
          pattern: 'solid',
          fgColor: { argb: 'FFF8FAFC' },
        };
        emptyCell.alignment = {
          vertical: 'middle',
          horizontal: isAr ? 'right' : 'left',
          indent: 1,
        };
        for (let colIdx = 1; colIdx <= totalCols; colIdx += 1) {
          this.applyBorder(sheet.getRow(rowIdx).getCell(colIdx));
        }
        sheet.getRow(rowIdx).height = 20;
        rowIdx += 1;
      }

      rowIdx += 1;
    }

    // Grand Total Across All Representatives Section
    sheet.mergeCells(rowIdx, 1, rowIdx, totalCols);
    const gtBanner = sheet.getCell(rowIdx, 1);
    gtBanner.value = labels.breakdown.grandTotalTitle;
    gtBanner.font = { bold: true, size: 11, color: { argb: 'FFEA580C' } };
    gtBanner.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FF0F172A' },
    };
    gtBanner.alignment = {
      vertical: 'middle',
      horizontal: isAr ? 'right' : 'left',
      indent: 1,
    };
    sheet.getRow(rowIdx).height = 24;
    rowIdx += 1;

    const reps = dataset.inspectors;
    const sumField = (
      fn: (r: AdminReportDataset['inspectors'][number]) => number,
    ) => reps.reduce((acc, r) => acc + fn(r), 0);
    const gtOv = dataset.overview;

    const grandTotals: Array<{
      label: string;
      value: number;
      fmt: string;
      highlight?: boolean;
    }> = [
      { label: labels.breakdown.totalReps, value: reps.length, fmt: INT_FMT },
      {
        label: labels.breakdown.activeReps,
        value: reps.filter((r) => r.isActive).length,
        fmt: INT_FMT,
      },
      {
        label: c.totalAssigned,
        value: sumField((r) => r.totalAssigned),
        fmt: INT_FMT,
      },
      {
        label: c.totalCompleted,
        value: sumField((r) => r.totalCompleted ?? r.completed + r.approved),
        fmt: INT_FMT,
        highlight: true,
      },
      { label: c.approved, value: sumField((r) => r.approved), fmt: INT_FMT },
      { label: c.completed, value: sumField((r) => r.completed), fmt: INT_FMT },
      {
        label: c.inProgress,
        value: sumField((r) => r.inProgress),
        fmt: INT_FMT,
      },
      {
        label: c.underReview,
        value: sumField((r) => r.underReview),
        fmt: INT_FMT,
      },
      { label: c.rejected, value: sumField((r) => r.rejected), fmt: INT_FMT },
      { label: c.cancelled, value: sumField((r) => r.cancelled), fmt: INT_FMT },
      {
        label: c.activeDays,
        value: sumField((r) => r.activeDaysCount ?? 0),
        fmt: INT_FMT,
      },
      {
        label: c.assignmentsSent,
        value: sumField((r) => r.assignmentsSent),
        fmt: INT_FMT,
      },
      {
        label: c.assignmentsAccepted,
        value: sumField((r) => r.assignmentsAccepted),
        fmt: INT_FMT,
      },
      {
        label: c.assignmentsRejected,
        value: sumField((r) => r.assignmentsRejected),
        fmt: INT_FMT,
      },
      {
        label: c.acceptanceRatePct,
        value: gtOv.acceptanceRatePct,
        fmt: DECIMAL_FMT,
      },
      {
        label: c.approvalRatePct,
        value: gtOv.approvalRatePct,
        fmt: DECIMAL_FMT,
      },
      {
        label: c.avgTurnaroundHours,
        value: gtOv.avgTurnaroundHours,
        fmt: DECIMAL_FMT,
      },
      {
        label: c.totalValuation,
        value: sumField((r) => r.totalValuation),
        fmt: CURRENCY_FMT,
        highlight: true,
      },
    ];

    const gtLabelRow = sheet.getRow(rowIdx);
    const gtValueRow = sheet.getRow(rowIdx + 1);
    grandTotals.forEach((g, idx) => {
      const lCell = gtLabelRow.getCell(idx + 1);
      lCell.value = g.label;
      lCell.font = { bold: true, size: 9, color: { argb: 'FFFFFFFF' } };
      lCell.fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: 'FF1E293B' },
      };
      lCell.alignment = {
        vertical: 'middle',
        horizontal: 'center',
        wrapText: true,
      };
      this.applyBorder(lCell, 'FF475569');

      const vCell = gtValueRow.getCell(idx + 1);
      vCell.value = g.value;
      vCell.numFmt = g.fmt;
      vCell.font = {
        bold: true,
        size: 11,
        color: { argb: g.highlight ? 'FF065F46' : 'FF0F172A' },
      };
      vCell.fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: g.highlight ? 'FFD1FAE5' : 'FFE2E8F0' },
      };
      vCell.alignment = { vertical: 'middle', horizontal: 'center' };
      this.applyBorder(vCell, 'FF94A3B8');
    });
    gtLabelRow.height = 24;
    gtValueRow.height = 24;

    const colWidths = [
      12, 22, 16, 12, 24, 22, 16, 26, 20, 15, 16, 16, 18, 18, 16, 22, 15, 28,
    ];
    colWidths.forEach((w, idx) => {
      sheet.getColumn(idx + 1).width = w;
    });
  }

  private writeTableSheet<T>(
    workbook: ExcelJS.Workbook,
    sheetName: string,
    rows: T[],
    columns: ColumnSpec<T>[],
    isAr: boolean,
    totalsLabel?: string,
    statusColumnKey?: string,
  ): void {
    const safeName = sheetName.slice(0, 31);
    const sheet = workbook.addWorksheet(safeName, {
      views: [{ state: 'frozen', ySplit: 1, rightToLeft: isAr }],
    });

    const headerRow = sheet.getRow(1);
    columns.forEach((col, idx) => {
      const cell = headerRow.getCell(idx + 1);
      cell.value = col.header;
      cell.font = { bold: true, size: 11, color: { argb: 'FFFFFFFF' } };
      cell.fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: 'FF0F172A' },
      };
      cell.alignment = {
        vertical: 'middle',
        horizontal: col.align ?? (isAr ? 'right' : 'left'),
        wrapText: true,
      };
      this.applyBorder(cell, 'FF334155');
    });
    headerRow.height = 26;

    if (columns.length > 0) {
      sheet.autoFilter = {
        from: { row: 1, column: 1 },
        to: { row: 1, column: columns.length },
      };
    }

    rows.forEach((item, rIdx) => {
      const rowNumber = rIdx + 2;
      const row = sheet.getRow(rowNumber);
      const bg = rIdx % 2 === 0 ? 'FFFFFFFF' : 'FFF8FAFC';

      columns.forEach((col, cIdx) => {
        const cell = row.getCell(cIdx + 1);
        const rawVal = col.value(item);
        cell.value = rawVal ?? '';
        if (col.numFmt && typeof rawVal === 'number') {
          cell.numFmt = col.numFmt;
        } else if (col.numFmt && rawVal instanceof Date) {
          cell.numFmt = col.numFmt;
        }

        cell.alignment = {
          vertical: 'middle',
          horizontal: col.align ?? (isAr ? 'right' : 'left'),
        };

        if (
          statusColumnKey &&
          col.key === statusColumnKey &&
          typeof rawVal === 'string' &&
          STATUS_BADGE_COLORS[rawVal]
        ) {
          const badge = STATUS_BADGE_COLORS[rawVal];
          cell.fill = {
            type: 'pattern',
            pattern: 'solid',
            fgColor: { argb: badge.fill },
          };
          cell.font = { bold: true, color: { argb: badge.font } };
        } else {
          cell.fill = {
            type: 'pattern',
            pattern: 'solid',
            fgColor: { argb: bg },
          };
          cell.font = { color: { argb: 'FF0F172A' } };
        }
        this.applyBorder(cell);
      });
      row.height = 20;
    });

    if (
      totalsLabel &&
      rows.length > 0 &&
      columns.some((c) => c.totalAggregation)
    ) {
      const totalRowIdx = rows.length + 2;
      const totalRow = sheet.getRow(totalRowIdx);
      const lastDataRow = rows.length + 1;

      columns.forEach((col, cIdx) => {
        const cell = totalRow.getCell(cIdx + 1);
        const colLetter = this.columnIndexToLetter(cIdx + 1);

        if (col.totalAggregation === 'label') {
          cell.value = totalsLabel;
        } else if (col.totalAggregation === 'sum') {
          cell.value = {
            formula: `SUM(${colLetter}2:${colLetter}${lastDataRow})`,
          };
          if (col.numFmt) cell.numFmt = col.numFmt;
        } else if (col.totalAggregation === 'avg') {
          cell.value = {
            formula: `IFERROR(AVERAGE(${colLetter}2:${colLetter}${lastDataRow}),0)`,
          };
          if (col.numFmt) cell.numFmt = col.numFmt;
        } else {
          cell.value = '';
        }

        cell.font = { bold: true, color: { argb: 'FF0F172A' } };
        cell.fill = {
          type: 'pattern',
          pattern: 'solid',
          fgColor: { argb: 'FFE2E8F0' },
        };
        cell.alignment = {
          vertical: 'middle',
          horizontal: col.align ?? (isAr ? 'right' : 'left'),
        };
        this.applyBorder(cell, 'FF94A3B8');
      });
      totalRow.height = 22;
    }

    this.autoFitColumns(sheet, columns, rows);
  }

  private autoFitColumns<T>(
    sheet: ExcelJS.Worksheet,
    columns: ColumnSpec<T>[],
    rows: T[],
  ): void {
    columns.forEach((col, idx) => {
      let maxLen = col.header.length;
      const sample = rows.slice(0, 100);
      for (const item of sample) {
        const val = col.value(item);
        const text =
          val instanceof Date
            ? '2026-01-01 12:00'
            : val !== null && val !== undefined
              ? String(val)
              : '';
        if (text.length > maxLen) {
          maxLen = text.length;
        }
      }
      sheet.getColumn(idx + 1).width = Math.min(44, Math.max(13, maxLen + 4));
    });
  }

  private applyBorder(cell: ExcelJS.Cell, color = 'FFE2E8F0'): void {
    cell.border = {
      top: { style: 'thin', color: { argb: color } },
      left: { style: 'thin', color: { argb: color } },
      bottom: { style: 'thin', color: { argb: color } },
      right: { style: 'thin', color: { argb: color } },
    };
  }

  private columnIndexToLetter(colIndex: number): string {
    let dividend = colIndex;
    let name = '';
    while (dividend > 0) {
      const modulo = (dividend - 1) % 26;
      name = String.fromCharCode(65 + modulo) + name;
      dividend = Math.floor((dividend - modulo) / 26);
    }
    return name;
  }

  private generateCsvBuffer(
    dataset: AdminReportDataset,
    labels: AdminReportLabels,
  ): Buffer {
    const isAr = dataset.meta.lang === 'ar';
    const columns = this.getRequestColumns(labels, isAr);

    const lines: string[] = [];
    lines.push(columns.map((c) => this.escapeCsvCell(c.header)).join(','));

    for (const row of dataset.requests) {
      const line = columns
        .map((c) => {
          const val = c.value(row);
          if (val instanceof Date) {
            return this.escapeCsvCell(val.toISOString());
          }
          return this.escapeCsvCell(val);
        })
        .join(',');
      lines.push(line);
    }

    // UTF-8 BOM ensures Excel opens Arabic and UTF-8 characters properly
    const csvContent = `\uFEFF${lines.join('\r\n')}`;
    return Buffer.from(csvContent, 'utf-8');
  }

  private escapeCsvCell(
    value: string | number | boolean | null | undefined,
  ): string {
    if (value === null || value === undefined) return '';
    let str = String(value);
    // Guard against spreadsheet formula injection on untrusted strings
    if (/^[=+\-@\t\r]/.test(str)) {
      str = `'${str}`;
    }
    if (/[",\r\n]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  }

  private getInspectorColumns(
    labels: AdminReportLabels,
    isAr: boolean,
  ): ColumnSpec<AdminReportDataset['inspectors'][number]>[] {
    const c = labels.columns;
    return [
      {
        key: 'code',
        header: c.inspectorCode,
        value: (r) => r.representativeCode,
        totalAggregation: 'label',
      },
      { key: 'name', header: c.inspectorName, value: (r) => r.name },
      { key: 'phone', header: c.phone, value: (r) => r.phone ?? '' },
      { key: 'email', header: c.email, value: (r) => r.email ?? '' },
      {
        key: 'governorate',
        header: c.governorate,
        value: (r) =>
          (isAr
            ? r.governorateNameAr || r.governorateName
            : r.governorateName) ?? '',
      },
      {
        key: 'city',
        header: c.city,
        value: (r) => (isAr ? r.cityNameAr || r.cityName : r.cityName) ?? '',
      },
      { key: 'branch', header: c.branch, value: (r) => r.branchName ?? '' },
      {
        key: 'location',
        header: c.location,
        value: (r) => r.locationName ?? '',
      },
      {
        key: 'active',
        header: c.status,
        value: (r) => (r.isActive ? c.active : c.inactive),
        align: 'center',
      },
      {
        key: 'activeDaysCount',
        header: c.activeDays,
        value: (r) => r.activeDaysCount ?? 0,
        numFmt: INT_FMT,
        align: 'right',
        totalAggregation: 'sum',
      },
      {
        key: 'banksServedCount',
        header: c.banksServed,
        value: (r) => r.banksServedCount ?? 0,
        numFmt: INT_FMT,
        align: 'right',
        totalAggregation: 'sum',
      },
      {
        key: 'totalAssigned',
        header: c.totalAssigned,
        value: (r) => r.totalAssigned,
        numFmt: INT_FMT,
        align: 'right',
        totalAggregation: 'sum',
      },
      {
        key: 'totalCompleted',
        header: c.totalCompleted,
        value: (r) => r.totalCompleted ?? r.completed + r.approved,
        numFmt: INT_FMT,
        align: 'right',
        totalAggregation: 'sum',
      },
      {
        key: 'inProgress',
        header: c.inProgress,
        value: (r) => r.inProgress,
        numFmt: INT_FMT,
        align: 'right',
        totalAggregation: 'sum',
      },
      {
        key: 'underReview',
        header: c.underReview,
        value: (r) => r.underReview,
        numFmt: INT_FMT,
        align: 'right',
        totalAggregation: 'sum',
      },
      {
        key: 'completed',
        header: c.completed,
        value: (r) => r.completed,
        numFmt: INT_FMT,
        align: 'right',
        totalAggregation: 'sum',
      },
      {
        key: 'approved',
        header: c.approved,
        value: (r) => r.approved,
        numFmt: INT_FMT,
        align: 'right',
        totalAggregation: 'sum',
      },
      {
        key: 'rejected',
        header: c.rejected,
        value: (r) => r.rejected,
        numFmt: INT_FMT,
        align: 'right',
        totalAggregation: 'sum',
      },
      {
        key: 'cancelled',
        header: c.cancelled,
        value: (r) => r.cancelled,
        numFmt: INT_FMT,
        align: 'right',
        totalAggregation: 'sum',
      },
      {
        key: 'assignmentsSent',
        header: c.assignmentsSent,
        value: (r) => r.assignmentsSent,
        numFmt: INT_FMT,
        align: 'right',
        totalAggregation: 'sum',
      },
      {
        key: 'assignmentsAccepted',
        header: c.assignmentsAccepted,
        value: (r) => r.assignmentsAccepted,
        numFmt: INT_FMT,
        align: 'right',
        totalAggregation: 'sum',
      },
      {
        key: 'assignmentsRejected',
        header: c.assignmentsRejected,
        value: (r) => r.assignmentsRejected,
        numFmt: INT_FMT,
        align: 'right',
        totalAggregation: 'sum',
      },
      {
        key: 'acceptanceRatePct',
        header: c.acceptanceRatePct,
        value: (r) => r.acceptanceRatePct,
        numFmt: DECIMAL_FMT,
        align: 'right',
        totalAggregation: 'avg',
      },
      {
        key: 'approvalRatePct',
        header: c.approvalRatePct,
        value: (r) => r.approvalRatePct,
        numFmt: DECIMAL_FMT,
        align: 'right',
        totalAggregation: 'avg',
      },
      {
        key: 'avgTurnaroundHours',
        header: c.avgTurnaroundHours,
        value: (r) => r.avgTurnaroundHours,
        numFmt: DECIMAL_FMT,
        align: 'right',
        totalAggregation: 'avg',
      },
      {
        key: 'avgTurnaroundDays',
        header: c.avgTurnaroundDays,
        value: (r) => r.avgTurnaroundDays,
        numFmt: DECIMAL_FMT,
        align: 'right',
        totalAggregation: 'avg',
      },
      {
        key: 'totalValuation',
        header: c.totalValuation,
        value: (r) => r.totalValuation,
        numFmt: CURRENCY_FMT,
        align: 'right',
        totalAggregation: 'sum',
      },
      {
        key: 'averageValuation',
        header: c.averageValuation,
        value: (r) => r.averageValuation,
        numFmt: CURRENCY_FMT,
        align: 'right',
        totalAggregation: 'avg',
      },
      {
        key: 'checklistPassCount',
        header: c.checklistPass,
        value: (r) => r.checklistPassCount,
        numFmt: INT_FMT,
        align: 'right',
        totalAggregation: 'sum',
      },
      {
        key: 'checklistFailCount',
        header: c.checklistFail,
        value: (r) => r.checklistFailCount,
        numFmt: INT_FMT,
        align: 'right',
        totalAggregation: 'sum',
      },
      {
        key: 'checklistReshootCount',
        header: c.checklistReshoot,
        value: (r) => r.checklistReshootCount,
        numFmt: INT_FMT,
        align: 'right',
        totalAggregation: 'sum',
      },
      {
        key: 'checklistPassRatePct',
        header: c.checklistPassRatePct,
        value: (r) => r.checklistPassRatePct,
        numFmt: DECIMAL_FMT,
        align: 'right',
        totalAggregation: 'avg',
      },
    ];
  }

  private getBankColumns(
    labels: AdminReportLabels,
  ): ColumnSpec<AdminReportDataset['banks'][number]>[] {
    const c = labels.columns;
    return [
      {
        key: 'bankCode',
        header: c.bankCode,
        value: (r) => r.bankCode,
        totalAggregation: 'label',
      },
      { key: 'bankName', header: c.bankName, value: (r) => r.bankName },
      { key: 'email', header: c.email, value: (r) => r.email ?? '' },
      { key: 'phone', header: c.phone, value: (r) => r.phone ?? '' },
      {
        key: 'status',
        header: c.status,
        value: (r) => (r.isActive ? c.active : c.inactive),
        align: 'center',
      },
      {
        key: 'activeMembersCount',
        header: c.activeMembers,
        value: (r) => r.activeMembersCount,
        numFmt: INT_FMT,
        align: 'right',
        totalAggregation: 'sum',
      },
      {
        key: 'totalRequests',
        header: c.totalRequests,
        value: (r) => r.totalRequests,
        numFmt: INT_FMT,
        align: 'right',
        totalAggregation: 'sum',
      },
      {
        key: 'pendingInitialApproval',
        header: c.pendingInitial,
        value: (r) => r.pendingInitialApproval,
        numFmt: INT_FMT,
        align: 'right',
        totalAggregation: 'sum',
      },
      {
        key: 'pendingAssignment',
        header: c.pendingAssignment,
        value: (r) => r.pendingAssignment,
        numFmt: INT_FMT,
        align: 'right',
        totalAggregation: 'sum',
      },
      {
        key: 'inField',
        header: c.inField,
        value: (r) => r.inField,
        numFmt: INT_FMT,
        align: 'right',
        totalAggregation: 'sum',
      },
      {
        key: 'underReview',
        header: c.underReview,
        value: (r) => r.underReview,
        numFmt: INT_FMT,
        align: 'right',
        totalAggregation: 'sum',
      },
      {
        key: 'completed',
        header: c.completed,
        value: (r) => r.completed,
        numFmt: INT_FMT,
        align: 'right',
        totalAggregation: 'sum',
      },
      {
        key: 'approved',
        header: c.approved,
        value: (r) => r.approved,
        numFmt: INT_FMT,
        align: 'right',
        totalAggregation: 'sum',
      },
      {
        key: 'rejected',
        header: c.rejected,
        value: (r) => r.rejected,
        numFmt: INT_FMT,
        align: 'right',
        totalAggregation: 'sum',
      },
      {
        key: 'cancelled',
        header: c.cancelled,
        value: (r) => r.cancelled,
        numFmt: INT_FMT,
        align: 'right',
        totalAggregation: 'sum',
      },
      {
        key: 'approvalRatePct',
        header: c.approvalRatePct,
        value: (r) => r.approvalRatePct,
        numFmt: DECIMAL_FMT,
        align: 'right',
        totalAggregation: 'avg',
      },
      {
        key: 'avgTurnaroundHours',
        header: c.avgTurnaroundHours,
        value: (r) => r.avgTurnaroundHours,
        numFmt: DECIMAL_FMT,
        align: 'right',
        totalAggregation: 'avg',
      },
      {
        key: 'avgTurnaroundDays',
        header: c.avgTurnaroundDays,
        value: (r) => r.avgTurnaroundDays,
        numFmt: DECIMAL_FMT,
        align: 'right',
        totalAggregation: 'avg',
      },
      {
        key: 'totalValuation',
        header: c.totalValuation,
        value: (r) => r.totalValuation,
        numFmt: CURRENCY_FMT,
        align: 'right',
        totalAggregation: 'sum',
      },
      {
        key: 'averageValuation',
        header: c.averageValuation,
        value: (r) => r.averageValuation,
        numFmt: CURRENCY_FMT,
        align: 'right',
        totalAggregation: 'avg',
      },
      {
        key: 'checklistPassRatePct',
        header: c.checklistPassRatePct,
        value: (r) => r.checklistPassRatePct,
        numFmt: DECIMAL_FMT,
        align: 'right',
        totalAggregation: 'avg',
      },
    ];
  }

  private getTrendColumns(
    labels: AdminReportLabels,
  ): ColumnSpec<AdminReportDataset['trend'][number]>[] {
    const c = labels.columns;
    return [
      {
        key: 'date',
        header: c.date,
        value: (r) => r.date,
        totalAggregation: 'label',
      },
      {
        key: 'totalRequests',
        header: c.totalRequests,
        value: (r) => r.totalRequests,
        numFmt: INT_FMT,
        align: 'right',
        totalAggregation: 'sum',
      },
      {
        key: 'approvedCount',
        header: c.approvedCount,
        value: (r) => r.approvedCount,
        numFmt: INT_FMT,
        align: 'right',
        totalAggregation: 'sum',
      },
      {
        key: 'rejectedCount',
        header: c.rejectedCount,
        value: (r) => r.rejectedCount,
        numFmt: INT_FMT,
        align: 'right',
        totalAggregation: 'sum',
      },
      {
        key: 'totalValuation',
        header: c.totalValuation,
        value: (r) => r.totalValuation,
        numFmt: CURRENCY_FMT,
        align: 'right',
        totalAggregation: 'sum',
      },
    ];
  }

  private getRequestColumns(
    labels: AdminReportLabels,
    isAr: boolean,
  ): ColumnSpec<AdminReportDataset['requests'][number]>[] {
    const c = labels.columns;
    return [
      {
        key: 'requestNumber',
        header: c.requestNumber,
        value: (r) => r.requestNumber,
        totalAggregation: 'label',
      },
      {
        key: 'status',
        header: c.status,
        value: (r) => r.status,
        align: 'center',
      },
      {
        key: 'priority',
        header: c.priority,
        value: (r) => r.priority,
        align: 'center',
      },
      { key: 'bankCode', header: c.bankCode, value: (r) => r.bankCode },
      { key: 'bankName', header: c.bankName, value: (r) => r.bankName },
      {
        key: 'inspectorCode',
        header: c.inspectorCode,
        value: (r) => r.inspectorCode ?? '',
      },
      {
        key: 'inspectorName',
        header: c.inspectorName,
        value: (r) => r.inspectorName ?? '',
      },
      {
        key: 'reviewerName',
        header: c.reviewerName,
        value: (r) => r.reviewerName ?? '',
      },
      {
        key: 'customerName',
        header: c.customerName,
        value: (r) => r.customerName,
      },
      {
        key: 'customerPhone',
        header: c.customerPhone,
        value: (r) => r.customerPhone,
      },
      {
        key: 'customerNationalId',
        header: c.nationalId,
        value: (r) => r.customerNationalId ?? '',
      },
      { key: 'vin', header: c.vin, value: (r) => r.vehicleVin ?? '' },
      {
        key: 'plateNumber',
        header: c.plateNumber,
        value: (r) => r.plateNumber ?? '',
      },
      { key: 'brand', header: c.brand, value: (r) => r.brandName ?? '' },
      { key: 'model', header: c.model, value: (r) => r.modelName ?? '' },
      { key: 'trim', header: c.trim, value: (r) => r.trimName ?? '' },
      {
        key: 'category',
        header: c.category,
        value: (r) => r.categoryName ?? '',
      },
      {
        key: 'year',
        header: c.year,
        value: (r) => r.manufactureYear,
        numFmt: '0',
        align: 'center',
      },
      {
        key: 'mileage',
        header: c.mileage,
        value: (r) => r.mileage,
        numFmt: INT_FMT,
        align: 'right',
      },
      { key: 'color', header: c.color, value: (r) => r.colorName ?? '' },
      {
        key: 'governorate',
        header: c.governorate,
        value: (r) =>
          (isAr
            ? r.governorateNameAr || r.governorateName
            : r.governorateName) ?? '',
      },
      {
        key: 'city',
        header: c.city,
        value: (r) => (isAr ? r.cityNameAr || r.cityName : r.cityName) ?? '',
      },
      { key: 'address', header: c.address, value: (r) => r.address ?? '' },
      {
        key: 'insuranceValue',
        header: c.insuranceValue,
        value: (r) => r.insuranceValue,
        numFmt: CURRENCY_FMT,
        align: 'right',
        totalAggregation: 'sum',
      },
      {
        key: 'estimatedValue',
        header: c.estimatedValue,
        value: (r) => r.estimatedValue,
        numFmt: CURRENCY_FMT,
        align: 'right',
        totalAggregation: 'sum',
      },
      {
        key: 'valuationApproved',
        header: c.valuationApproved,
        value: (r) =>
          r.valuationApproved === null
            ? ''
            : r.valuationApproved
              ? c.yes
              : c.no,
        align: 'center',
      },
      {
        key: 'checklistPass',
        header: c.checklistPass,
        value: (r) => r.checklistPassCount,
        numFmt: INT_FMT,
        align: 'right',
        totalAggregation: 'sum',
      },
      {
        key: 'checklistFail',
        header: c.checklistFail,
        value: (r) => r.checklistFailCount,
        numFmt: INT_FMT,
        align: 'right',
        totalAggregation: 'sum',
      },
      {
        key: 'checklistReshoot',
        header: c.checklistReshoot,
        value: (r) => r.checklistReshootCount,
        numFmt: INT_FMT,
        align: 'right',
        totalAggregation: 'sum',
      },
      {
        key: 'requestedAt',
        header: c.requestedAt,
        value: (r) => r.requestedAt,
        numFmt: DATE_FMT,
      },
      {
        key: 'assignedAt',
        header: c.assignedAt,
        value: (r) => r.assignedAt,
        numFmt: DATE_FMT,
      },
      {
        key: 'completedAt',
        header: c.completedAt,
        value: (r) => r.completedAt,
        numFmt: DATE_FMT,
      },
      {
        key: 'turnaroundHours',
        header: c.turnaroundHours,
        value: (r) => r.turnaroundHours,
        numFmt: DECIMAL_FMT,
        align: 'right',
        totalAggregation: 'avg',
      },
      { key: 'notes', header: c.notes, value: (r) => r.notes ?? '' },
    ];
  }

  private getAssignmentColumns(
    labels: AdminReportLabels,
  ): ColumnSpec<AdminReportDataset['assignments'][number]>[] {
    const c = labels.columns;
    return [
      {
        key: 'requestNumber',
        header: c.requestNumber,
        value: (r) => r.requestNumber,
      },
      { key: 'bankName', header: c.bankName, value: (r) => r.bankName },
      {
        key: 'inspectorCode',
        header: c.inspectorCode,
        value: (r) => r.inspectorCode ?? '',
      },
      {
        key: 'inspectorName',
        header: c.inspectorName,
        value: (r) => r.inspectorName,
      },
      {
        key: 'assignedByName',
        header: c.assignedBy,
        value: (r) => r.assignedByName ?? '',
      },
      {
        key: 'status',
        header: c.status,
        value: (r) => r.status,
        align: 'center',
      },
      {
        key: 'rejectedReason',
        header: c.rejectedReason,
        value: (r) => r.rejectedReason ?? '',
      },
      {
        key: 'assignedAt',
        header: c.assignedAt,
        value: (r) => r.assignedAt,
        numFmt: DATE_FMT,
      },
      {
        key: 'acceptedAt',
        header: c.acceptedAt,
        value: (r) => r.acceptedAt,
        numFmt: DATE_FMT,
      },
      {
        key: 'rejectedAt',
        header: c.rejectedAt,
        value: (r) => r.rejectedAt,
        numFmt: DATE_FMT,
      },
    ];
  }

  private getBankMemberColumns(
    labels: AdminReportLabels,
  ): ColumnSpec<AdminReportDataset['bankMembers'][number]>[] {
    const c = labels.columns;
    return [
      { key: 'bankCode', header: c.bankCode, value: (r) => r.bankCode },
      { key: 'bankName', header: c.bankName, value: (r) => r.bankName },
      { key: 'fullName', header: c.memberName, value: (r) => r.fullName },
      { key: 'email', header: c.email, value: (r) => r.email },
      { key: 'phone', header: c.phone, value: (r) => r.phone },
      { key: 'role', header: c.role, value: (r) => r.role, align: 'center' },
      {
        key: 'isPrimary',
        header: c.primaryBank,
        value: (r) => (r.isPrimary ? c.yes : c.no),
        align: 'center',
      },
      {
        key: 'membershipStatus',
        header: c.membershipStatus,
        value: (r) => r.membershipStatus,
        align: 'center',
      },
      {
        key: 'userIsActive',
        header: c.status,
        value: (r) => (r.userIsActive ? c.active : c.inactive),
        align: 'center',
      },
      {
        key: 'joinedAt',
        header: c.joinedAt,
        value: (r) => r.joinedAt,
        numFmt: DATE_FMT,
      },
    ];
  }
}
