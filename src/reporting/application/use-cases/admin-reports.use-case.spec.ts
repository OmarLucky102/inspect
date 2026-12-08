import { BadRequestException } from '@nestjs/common';
import {
  buildSafeReportFilename,
  resolveAdminReportFilter,
} from '../services/admin-report-filter.helper';
import { GetAdminReportPreviewUseCase } from './get-admin-report-preview.use-case';
import { ExportAdminReportUseCase } from './export-admin-report.use-case';
import type { IAdminReportDataProvider } from '../../domain/interfaces/admin-report-data-provider.interface';
import type { ISpreadsheetGeneratorService } from '../../domain/interfaces/spreadsheet-generator.interface';
import { AdminReportDataset } from '../../domain/models/admin-report.model';

describe('Admin Reports Use Cases & Filter Helper', () => {
  const sampleDataset: AdminReportDataset = {
    meta: {
      reportType: 'INSPECTORS',
      scope: 'SINGLE',
      targetId: 'rep-1',
      targetLabel: 'Karim Adel (REP-CAI-001)',
      from: new Date('2026-12-01T00:00:00.000Z'),
      to: new Date('2026-12-03T23:59:59.999Z'),
      dateField: 'requestedAt',
      generatedAt: new Date('2026-12-03T15:00:00.000Z'),
      generatedById: 'admin-1',
      generatedByName: 'Super Admin',
      generatedByEmail: 'super@inspect.local',
      lang: 'en',
      appliedFilters: {
        status: null,
        governorateId: null,
        bankId: null,
        representativeId: 'rep-1',
      },
    },
    overview: {
      totalEntities: 1,
      activeEntities: 1,
      totalRequests: 3,
      activePipeline: 1,
      completed: 0,
      approved: 2,
      totalCompleted: 2,
      rejected: 0,
      cancelled: 0,
      approvalRatePct: 100,
      totalValuation: 2000000,
      averageValuation: 1000000,
      avgTurnaroundHours: 10,
      avgTurnaroundDays: 0.4,
      totalAssignments: 3,
      acceptedAssignments: 3,
      rejectedAssignments: 0,
      acceptanceRatePct: 100,
      checklistPassRatePct: 95,
    },
    trend: [],
    statusBreakdown: [],
    inspectors: [],
    banks: [],
    requests: [
      { requestId: '1', requestNumber: 'REQ-1' } as any,
      { requestId: '2', requestNumber: 'REQ-2' } as any,
      { requestId: '3', requestNumber: 'REQ-3' } as any,
    ],
    assignments: [],
    bankMembers: [],
  };

  describe('resolveAdminReportFilter', () => {
    it('auto-selects SINGLE scope when representativeId is provided', () => {
      const filter = resolveAdminReportFilter({
        reportType: 'INSPECTORS',
        representativeId: '11111111-1111-1111-1111-111111111111',
        from: '2026-12-01',
        to: '2026-12-03',
      });

      expect(filter.scope).toBe('SINGLE');
      expect(filter.from?.toISOString()).toBe('2026-12-01T00:00:00.000Z');
      expect(filter.to?.toISOString()).toBe('2026-12-03T23:59:59.999Z');
    });

    it('throws BadRequestException when scope is SINGLE without target ID', () => {
      expect(() =>
        resolveAdminReportFilter({
          reportType: 'BANKS',
          scope: 'SINGLE',
        }),
      ).toThrow(BadRequestException);
    });

    it('throws BadRequestException when from date is after to date', () => {
      expect(() =>
        resolveAdminReportFilter({
          reportType: 'INSPECTORS',
          from: '2026-12-10',
          to: '2026-12-01',
        }),
      ).toThrow(BadRequestException);
    });
  });

  describe('buildSafeReportFilename', () => {
    it('builds sanitized filename for specific target and range', () => {
      const filename = buildSafeReportFilename({
        reportType: 'INSPECTORS',
        scope: 'SINGLE',
        targetLabel: 'Karim Adel (REP-CAI-001)',
        from: new Date('2026-12-01T00:00:00.000Z'),
        to: new Date('2026-12-03T23:59:59.999Z'),
        format: 'xlsx',
      });

      expect(filename).toBe(
        'EuroInspect-Inspectors-Karim_Adel_REP-CAI-001-2026-12-01_to_2026-12-03.xlsx',
      );
    });
  });

  describe('GetAdminReportPreviewUseCase', () => {
    it('paginates request rows while returning full overview and aggregates', async () => {
      const mockProvider: jest.Mocked<IAdminReportDataProvider> = {
        buildReportDataset: jest.fn().mockResolvedValue(sampleDataset),
        listReportFiltersMeta: jest.fn(),
        recordExportHistory: jest.fn(),
        listExportHistory: jest.fn(),
      };

      const useCase = new GetAdminReportPreviewUseCase(mockProvider);
      const result = await useCase.execute(
        {
          reportType: 'INSPECTORS',
          representativeId: 'rep-1',
          page: 2,
          limit: 2,
        },
        { id: 'admin-1' },
      );

      expect(result.requests.total).toBe(3);
      expect(result.requests.page).toBe(2);
      expect(result.requests.totalPages).toBe(2);
      expect(result.requests.items).toHaveLength(1);
      expect(result.requests.items[0].requestNumber).toBe('REQ-3');
    });
  });

  describe('ExportAdminReportUseCase', () => {
    it('generates XLSX buffer, logs audit history, and returns headers metadata', async () => {
      const mockProvider: jest.Mocked<IAdminReportDataProvider> = {
        buildReportDataset: jest.fn().mockResolvedValue(sampleDataset),
        listReportFiltersMeta: jest.fn(),
        recordExportHistory: jest.fn().mockResolvedValue(undefined),
        listExportHistory: jest.fn(),
      };
      const mockGenerator: jest.Mocked<ISpreadsheetGeneratorService> = {
        generateWorkbookBuffer: jest
          .fn()
          .mockResolvedValue(Buffer.from('xlsx-bytes')),
      };

      const useCase = new ExportAdminReportUseCase(mockProvider, mockGenerator);
      const result = await useCase.execute(
        {
          reportType: 'INSPECTORS',
          representativeId: 'rep-1',
          format: 'xlsx',
        },
        { id: 'admin-1', email: 'super@inspect.local' },
      );

      expect(mockGenerator.generateWorkbookBuffer).toHaveBeenCalledWith(
        sampleDataset,
        'xlsx',
      );
      expect(mockProvider.recordExportHistory).toHaveBeenCalledTimes(1);
      expect(result.contentType).toBe(
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      );
      expect(result.rowCount).toBe(3);
      expect(result.buffer.toString()).toBe('xlsx-bytes');
    });
  });
});
