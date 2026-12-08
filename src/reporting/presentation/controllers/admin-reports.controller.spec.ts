import { Test, TestingModule } from '@nestjs/testing';
import type { Response } from 'express';
import { AdminReportsController } from './admin-reports.controller';
import { GetAdminReportPreviewUseCase } from '../../application/use-cases/get-admin-report-preview.use-case';
import { ExportAdminReportUseCase } from '../../application/use-cases/export-admin-report.use-case';
import { GetAdminReportMetaUseCase } from '../../application/use-cases/get-admin-report-meta.use-case';
import { JwtAuthGuard } from '../../../identity/presentation/guards/jwt-auth.guard';
import { RolesGuard } from '../../../identity/presentation/guards/roles.guard';
import { ROLES_KEY } from '../../../identity/presentation/decorators/roles.decorator';
import { Role } from '../../../identity/domain/value-objects/role.enum';

describe('AdminReportsController', () => {
  let controller: AdminReportsController;
  let previewUseCase: jest.Mocked<GetAdminReportPreviewUseCase>;
  let exportUseCase: jest.Mocked<ExportAdminReportUseCase>;
  let metaUseCase: jest.Mocked<GetAdminReportMetaUseCase>;

  beforeEach(async () => {
    previewUseCase = {
      execute: jest.fn().mockResolvedValue({ overview: { totalRequests: 5 } }),
    } as any;

    exportUseCase = {
      execute: jest.fn().mockResolvedValue({
        buffer: Buffer.from('excel-binary'),
        filename: 'EuroInspect-Banks-All-AllTime.xlsx',
        contentType:
          'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        rowCount: 5,
        targetLabel: 'All Banks',
      }),
    } as any;

    metaUseCase = {
      getFilters: jest
        .fn()
        .mockResolvedValue({ banks: [], inspectors: [], governorates: [] }),
      getHistory: jest.fn().mockResolvedValue([]),
    } as any;

    const module: TestingModule = await Test.createTestingModule({
      controllers: [AdminReportsController],
      providers: [
        { provide: GetAdminReportPreviewUseCase, useValue: previewUseCase },
        { provide: ExportAdminReportUseCase, useValue: exportUseCase },
        { provide: GetAdminReportMetaUseCase, useValue: metaUseCase },
      ],
    })
      .overrideGuard(JwtAuthGuard)
      .useValue({ canActivate: () => true })
      .overrideGuard(RolesGuard)
      .useValue({ canActivate: () => true })
      .compile();

    controller = module.get<AdminReportsController>(AdminReportsController);
  });

  it('restricts access strictly to SUPER_ADMIN', () => {
    const roles = Reflect.getMetadata(ROLES_KEY, AdminReportsController);
    expect(roles).toEqual([Role.SUPER_ADMIN]);
  });

  it('returns filter metadata', async () => {
    const res = await controller.getFilterMetadata();
    expect(res).toEqual({
      status: 'success',
      data: { banks: [], inspectors: [], governorates: [] },
    });
  });

  it('returns report preview payload', async () => {
    const res = await controller.previewReport(
      { reportType: 'BANKS', scope: 'ALL' },
      { sub: 'super-1', email: 'super@inspect.local', role: Role.SUPER_ADMIN },
    );
    expect(previewUseCase.execute).toHaveBeenCalledWith(
      { reportType: 'BANKS', scope: 'ALL' },
      { id: 'super-1', email: 'super@inspect.local' },
    );
    expect(res).toEqual({
      status: 'success',
      data: { overview: { totalRequests: 5 } },
    });
  });

  it('streams spreadsheet download with attachment headers', async () => {
    const res = {
      set: jest.fn(),
      end: jest.fn(),
    } as unknown as Response;

    await controller.exportReport(
      { reportType: 'BANKS', scope: 'ALL', format: 'xlsx' },
      { id: 'super-1', role: Role.SUPER_ADMIN },
      res,
    );

    expect(res.set).toHaveBeenCalledWith(
      expect.objectContaining({
        'Content-Type':
          'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'Content-Disposition':
          'attachment; filename="EuroInspect-Banks-All-AllTime.xlsx"',
        'X-Report-Row-Count': '5',
      }),
    );
    expect(res.end).toHaveBeenCalledWith(Buffer.from('excel-binary'));
  });

  it('returns recent export history', async () => {
    const res = await controller.getExportHistory({ limit: 10 });
    expect(metaUseCase.getHistory).toHaveBeenCalledWith(10);
    expect(res).toEqual({ status: 'success', data: [] });
  });
});
