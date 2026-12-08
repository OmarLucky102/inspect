import { BadRequestException } from '@nestjs/common';
import {
  AdminReportDateField,
  AdminReportFilter,
  AdminReportFormat,
  AdminReportScope,
} from '../../domain/models/admin-report.model';
import { AdminReportQueryDto } from '../../presentation/dto/admin-report-query.dto';

const DATE_ONLY_REGEX = /^\d{4}-\d{2}-\d{2}$/;

export function parseReportDateBound(
  raw: string | undefined,
  bound: 'start' | 'end',
): Date | undefined {
  if (!raw) return undefined;
  const trimmed = raw.trim();
  if (!trimmed) return undefined;

  const iso = DATE_ONLY_REGEX.test(trimmed)
    ? `${trimmed}${bound === 'start' ? 'T00:00:00.000Z' : 'T23:59:59.999Z'}`
    : trimmed;

  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) {
    throw new BadRequestException(`Invalid date value: '${raw}'`);
  }
  return parsed;
}

export function resolveAdminReportFilter(
  query: AdminReportQueryDto,
): AdminReportFilter {
  const reportType = query.reportType;

  let scope: AdminReportScope = query.scope ?? 'ALL';
  if (!query.scope) {
    if (reportType === 'INSPECTORS' && query.representativeId) {
      scope = 'SINGLE';
    } else if (reportType === 'BANKS' && query.bankId) {
      scope = 'SINGLE';
    }
  }

  if (
    scope === 'SINGLE' &&
    reportType === 'INSPECTORS' &&
    !query.representativeId
  ) {
    throw new BadRequestException(
      'representativeId is required when scope is SINGLE for INSPECTORS reports',
    );
  }

  if (scope === 'SINGLE' && reportType === 'BANKS' && !query.bankId) {
    throw new BadRequestException(
      'bankId is required when scope is SINGLE for BANKS reports',
    );
  }

  const from = parseReportDateBound(query.from, 'start');
  const to = parseReportDateBound(query.to, 'end');

  if (from && to && from.getTime() > to.getTime()) {
    throw new BadRequestException(
      "'from' date must be earlier than or equal to 'to' date",
    );
  }

  const dateField: AdminReportDateField = query.dateField ?? 'requestedAt';
  const lang = query.lang === 'ar' ? 'ar' : 'en';

  return {
    reportType,
    scope,
    representativeId: query.representativeId,
    bankId: query.bankId,
    governorateId: query.governorateId,
    status: query.status,
    dateField,
    from,
    to,
    lang,
  };
}

export function resolveExportFormat(
  format?: AdminReportFormat,
): AdminReportFormat {
  return format === 'csv' ? 'csv' : 'xlsx';
}

export function buildSafeReportFilename(input: {
  reportType: 'INSPECTORS' | 'BANKS';
  scope: 'ALL' | 'SINGLE';
  targetLabel: string;
  from: Date | null;
  to: Date | null;
  format: AdminReportFormat;
}): string {
  const domainPart = input.reportType === 'INSPECTORS' ? 'Inspectors' : 'Banks';
  const scopePart =
    input.scope === 'ALL'
      ? 'All'
      : input.targetLabel
          .replace(/[^a-zA-Z0-9_-]+/g, '_')
          .replace(/^_+|_+$/g, '')
          .slice(0, 40) || 'Selected';

  const formatDay = (d: Date) => d.toISOString().slice(0, 10);
  const rangePart =
    input.from && input.to
      ? `${formatDay(input.from)}_to_${formatDay(input.to)}`
      : input.from
        ? `from_${formatDay(input.from)}`
        : input.to
          ? `until_${formatDay(input.to)}`
          : 'AllTime';

  return `EuroInspect-${domainPart}-${scopePart}-${rangePart}.${input.format}`;
}
