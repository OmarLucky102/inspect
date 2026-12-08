import { Type } from 'class-transformer';
import {
  IsEnum,
  IsIn,
  IsInt,
  IsISO8601,
  IsOptional,
  IsUUID,
  Max,
  Min,
} from 'class-validator';
import { InspectionStatus } from '../../../inspection/domain/value-objects/inspection-status.enum';
import type {
  AdminReportDateField,
  AdminReportFormat,
  AdminReportScope,
  AdminReportType,
} from '../../domain/models/admin-report.model';
import type { ReportLanguage } from '../../domain/models/report-language.type';

export class AdminReportQueryDto {
  @IsIn(['INSPECTORS', 'BANKS'])
  reportType!: AdminReportType;

  @IsOptional()
  @IsIn(['ALL', 'SINGLE'])
  scope?: AdminReportScope;

  @IsOptional()
  @IsUUID()
  representativeId?: string;

  @IsOptional()
  @IsUUID()
  bankId?: string;

  @IsOptional()
  @IsUUID()
  governorateId?: string;

  @IsOptional()
  @IsEnum(InspectionStatus)
  status?: InspectionStatus;

  @IsOptional()
  @IsIn(['requestedAt', 'assignedAt', 'completedAt', 'createdAt'])
  dateField?: AdminReportDateField;

  @IsOptional()
  @IsISO8601()
  from?: string;

  @IsOptional()
  @IsISO8601()
  to?: string;

  @IsOptional()
  @IsIn(['xlsx', 'csv'])
  format?: AdminReportFormat;

  @IsOptional()
  @IsIn(['en', 'ar'])
  lang?: ReportLanguage;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(200)
  limit?: number;
}

export class AdminReportHistoryQueryDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit?: number;
}
