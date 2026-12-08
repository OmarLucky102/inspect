import { Controller, Get, Query, Res, UseGuards } from '@nestjs/common';
import type { Response } from 'express';
import { JwtAuthGuard } from '../../../identity/presentation/guards/jwt-auth.guard';
import { RolesGuard } from '../../../identity/presentation/guards/roles.guard';
import { Roles } from '../../../identity/presentation/decorators/roles.decorator';
import { CurrentUser } from '../../../identity/presentation/decorators/current-user.decorator';
import { Role } from '../../../identity/domain/value-objects/role.enum';
import {
  AdminReportHistoryQueryDto,
  AdminReportQueryDto,
} from '../dto/admin-report-query.dto';
import { GetAdminReportPreviewUseCase } from '../../application/use-cases/get-admin-report-preview.use-case';
import { ExportAdminReportUseCase } from '../../application/use-cases/export-admin-report.use-case';
import { GetAdminReportMetaUseCase } from '../../application/use-cases/get-admin-report-meta.use-case';

interface AuthUserPayload {
  sub?: string;
  id?: string;
  email?: string;
  role: Role;
}

@Controller('reports')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Role.SUPER_ADMIN)
export class AdminReportsController {
  constructor(
    private readonly previewUseCase: GetAdminReportPreviewUseCase,
    private readonly exportUseCase: ExportAdminReportUseCase,
    private readonly metaUseCase: GetAdminReportMetaUseCase,
  ) {}

  @Get('filters')
  async getFilterMetadata() {
    const data = await this.metaUseCase.getFilters();
    return {
      status: 'success',
      data,
    };
  }

  @Get('preview')
  async previewReport(
    @Query() query: AdminReportQueryDto,
    @CurrentUser() user: AuthUserPayload,
  ) {
    const actorId = (user.sub || user.id)!;
    const data = await this.previewUseCase.execute(query, {
      id: actorId,
      email: user.email,
    });
    return {
      status: 'success',
      data,
    };
  }

  @Get('export')
  async exportReport(
    @Query() query: AdminReportQueryDto,
    @CurrentUser() user: AuthUserPayload,
    @Res() res: Response,
  ): Promise<void> {
    const actorId = (user.sub || user.id)!;
    const result = await this.exportUseCase.execute(query, {
      id: actorId,
      email: user.email,
    });

    res.set({
      'Content-Type': result.contentType,
      'Content-Disposition': `attachment; filename="${result.filename}"`,
      'Content-Length': String(result.buffer.length),
      'Cache-Control': 'no-cache, no-store, must-revalidate',
      Pragma: 'no-cache',
      Expires: '0',
      'X-Report-Row-Count': String(result.rowCount),
    });

    res.end(result.buffer);
  }

  @Get('history')
  async getExportHistory(@Query() query: AdminReportHistoryQueryDto) {
    const data = await this.metaUseCase.getHistory(query.limit);
    return {
      status: 'success',
      data,
    };
  }
}
