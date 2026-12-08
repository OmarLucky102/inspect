import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import {
  Bank,
  CalendarBlank,
  CaretLeft,
  CaretRight,
  ChartBar,
  CircleNotch,
  Clock,
  DownloadSimple,
  FileCsv,
  FileXls,
  Funnel,
  IdentificationBadge,
  ShieldCheck,
} from '@phosphor-icons/react';
import { Area, AreaChart, CartesianGrid, XAxis, YAxis } from 'recharts';
import { toast } from 'sonner';
import { useWorkspace } from '@/features/workspaces/workspace-context';
import { ErrorView } from '@/components/errors/ErrorView';
import { Badge, type BadgeProps } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Select } from '@/components/ui/select';
import { SearchableSelect } from '@/components/ui/searchable-select';
import { Skeleton } from '@/components/ui/skeleton';
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from '@/components/ui/chart';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  downloadAdminReport,
  fetchReportFilters,
  fetchReportHistory,
  fetchReportPreview,
  type AdminReportDateField,
  type AdminReportFormat,
  type AdminReportQueryParams,
  type AdminReportType,
} from '@/features/reports/api';
import { cn } from '@/lib/cn';

type TimePreset = 'today' | '7d' | '30d' | 'month' | 'all' | 'custom';

function toLocalDateTimeInput(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function getPresetBounds(preset: TimePreset): { from?: string; to?: string } {
  const now = new Date();
  const endOfToday = new Date(now);
  endOfToday.setHours(23, 59, 59, 999);

  if (preset === 'today') {
    const start = new Date(now);
    start.setHours(0, 0, 0, 0);
    return {
      from: toLocalDateTimeInput(start),
      to: toLocalDateTimeInput(endOfToday),
    };
  }
  if (preset === '7d') {
    const start = new Date(now);
    start.setDate(start.getDate() - 6);
    start.setHours(0, 0, 0, 0);
    return {
      from: toLocalDateTimeInput(start),
      to: toLocalDateTimeInput(endOfToday),
    };
  }
  if (preset === '30d') {
    const start = new Date(now);
    start.setDate(start.getDate() - 29);
    start.setHours(0, 0, 0, 0);
    return {
      from: toLocalDateTimeInput(start),
      to: toLocalDateTimeInput(endOfToday),
    };
  }
  if (preset === 'month') {
    const start = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0);
    return {
      from: toLocalDateTimeInput(start),
      to: toLocalDateTimeInput(endOfToday),
    };
  }
  return {};
}

function statusBadgeVariant(status: string): BadgeProps['variant'] {
  switch (status) {
    case 'APPROVED':
      return 'emerald';
    case 'COMPLETED':
    case 'PENDING':
      return 'amber';
    case 'REJECTED':
    case 'CANCELLED':
      return 'rose';
    case 'IN_PROGRESS':
    case 'ASSIGNED':
      return 'purple';
    case 'UNDER_REVIEW':
    case 'PENDING_ASSIGNMENT':
      return 'cyan';
    default:
      return 'neutral';
  }
}

export function ReportsPage() {
  const { t, i18n } = useTranslation();
  const isArabic = i18n.language?.startsWith('ar');
  const { user } = useWorkspace();

  const [reportType, setReportType] = useState<AdminReportType>('INSPECTORS');
  const [selectedInspectorId, setSelectedInspectorId] = useState<string>('ALL');
  const [selectedBankId, setSelectedBankId] = useState<string>('ALL');
  const [selectedGovernorateId, setSelectedGovernorateId] =
    useState<string>('ALL');
  const [selectedStatus, setSelectedStatus] = useState<string>('ALL');
  const [dateField, setDateField] =
    useState<AdminReportDateField>('requestedAt');

  const [timePreset, setTimePreset] = useState<TimePreset>('30d');
  const initialBounds = useMemo(() => getPresetBounds('30d'), []);
  const [fromInput, setFromInput] = useState<string>(initialBounds.from ?? '');
  const [toInput, setToInput] = useState<string>(initialBounds.to ?? '');

  const [exportFormat, setExportFormat] = useState<AdminReportFormat>('xlsx');
  const [reportLang, setReportLang] = useState<'en' | 'ar'>(
    isArabic ? 'ar' : 'en',
  );
  const [page, setPage] = useState<number>(1);
  const [isExporting, setIsExporting] = useState<boolean>(false);

  const isSuperAdmin = user?.role === 'SUPER_ADMIN';

  const { data: filtersMeta } = useQuery({
    queryKey: ['reports', 'filters'],
    queryFn: fetchReportFilters,
    enabled: isSuperAdmin,
  });

  const handlePresetSelect = (preset: TimePreset) => {
    setTimePreset(preset);
    setPage(1);
    if (preset === 'all') {
      setFromInput('');
      setToInput('');
      return;
    }
    if (preset !== 'custom') {
      const bounds = getPresetBounds(preset);
      setFromInput(bounds.from ?? '');
      setToInput(bounds.to ?? '');
    }
  };

  const queryParams = useMemo<AdminReportQueryParams>(() => {
    const isInspectors = reportType === 'INSPECTORS';
    const isSingle = isInspectors
      ? selectedInspectorId !== 'ALL'
      : selectedBankId !== 'ALL';

    const toIsoOrUndefined = (val: string) => {
      if (!val.trim()) return undefined;
      const d = new Date(val);
      return Number.isNaN(d.getTime()) ? undefined : d.toISOString();
    };

    return {
      reportType,
      scope: isSingle ? 'SINGLE' : 'ALL',
      representativeId:
        isInspectors && selectedInspectorId !== 'ALL'
          ? selectedInspectorId
          : undefined,
      bankId:
        !isInspectors && selectedBankId !== 'ALL'
          ? selectedBankId
          : isInspectors && selectedBankId !== 'ALL'
            ? selectedBankId
            : undefined,
      governorateId:
        selectedGovernorateId !== 'ALL' ? selectedGovernorateId : undefined,
      status: selectedStatus !== 'ALL' ? selectedStatus : undefined,
      dateField,
      from: toIsoOrUndefined(fromInput),
      to: toIsoOrUndefined(toInput),
      lang: reportLang,
      page,
      limit: 15,
    };
  }, [
    reportType,
    selectedInspectorId,
    selectedBankId,
    selectedGovernorateId,
    selectedStatus,
    dateField,
    fromInput,
    toInput,
    reportLang,
    page,
  ]);

  const {
    data: preview,
    isLoading: isPreviewLoading,
    isError,
    error,
    refetch,
  } = useQuery({
    queryKey: ['reports', 'preview', queryParams],
    queryFn: () => fetchReportPreview(queryParams),
    enabled: isSuperAdmin,
  });

  const { data: historyItems, refetch: refetchHistory } = useQuery({
    queryKey: ['reports', 'history'],
    queryFn: () => fetchReportHistory(8),
    enabled: isSuperAdmin,
  });

  const chartData = useMemo(
    () =>
      (preview?.trend ?? []).map((pt) => ({
        ...pt,
        label: new Date(pt.date).toLocaleDateString(
          isArabic ? 'ar-EG-u-nu-latn' : 'en-US',
          { month: 'short', day: 'numeric' },
        ),
      })),
    [preview?.trend, isArabic],
  );

  const chartConfig = useMemo<ChartConfig>(
    () => ({
      totalRequests: {
        label: t('reports.requestsCount', 'Requests'),
        color: '#f8fafc',
      },
    }),
    [t],
  );

  const inspectorOptions = useMemo(
    () => [
      {
        value: 'ALL',
        label: t('reports.allInspectors', 'All Inspectors'),
      },
      ...(filtersMeta?.inspectors ?? []).map((ins) => ({
        value: ins.id,
        label: ins.name,
        badge: ins.representativeId,
        secondaryLabel:
          (isArabic ? ins.governorateNameAr : ins.governorateName) ?? undefined,
        keywords: `${ins.name} ${ins.representativeId} ${ins.governorateName ?? ''}`,
      })),
    ],
    [filtersMeta?.inspectors, isArabic, t],
  );

  const bankOptions = useMemo(
    () => [
      {
        value: 'ALL',
        label: t('reports.allBanks', 'All Partner Banks'),
      },
      ...(filtersMeta?.banks ?? []).map((b) => ({
        value: b.id,
        label: b.name,
        badge: b.code,
        keywords: `${b.name} ${b.code}`,
      })),
    ],
    [filtersMeta?.banks, t],
  );

  const governorateOptions = useMemo(
    () => [
      {
        value: 'ALL',
        label: t('reports.allGovernorates', 'All Governorates'),
      },
      ...(filtersMeta?.governorates ?? []).map((g) => ({
        value: g.id,
        label: isArabic && g.nameAr ? g.nameAr : g.name,
        keywords: `${g.name} ${g.nameAr ?? ''}`,
      })),
    ],
    [filtersMeta?.governorates, isArabic, t],
  );

  const handleExport = async () => {
    try {
      setIsExporting(true);
      const { blob, filename } = await downloadAdminReport({
        ...queryParams,
        format: exportFormat,
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      toast.success(
        t('reports.exportSuccess', 'Report exported successfully ({{file}})', {
          file: filename,
        }),
      );
      void refetchHistory();
    } catch {
      toast.error(
        t('reports.exportFailed', 'Failed to generate report export'),
      );
    } finally {
      setIsExporting(false);
    }
  };

  if (!isSuperAdmin) {
    return (
      <div className="py-12">
        <ErrorView
          status={403}
          title={t('errors.forbiddenTitle', 'Access Restricted')}
          message={t(
            'reports.restricted',
            'Executive reports and Excel exports are restricted to Superadmin accounts.',
          )}
          backUrl="/"
          backLabel={t('errors.backToDashboard', 'Back to Dashboard')}
        />
      </div>
    );
  }

  const overview = preview?.overview;

  return (
    <div className="space-y-5 pb-16 animate-in fade-in-0 duration-200">
      {/* Top Action Header */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#e3242c]/35 bg-[#e3242c]/12 px-2.5 py-0.5 font-mono text-[10px] font-semibold text-red-300">
              <ShieldCheck className="size-3.5 text-[#e3242c]" weight="fill" />
              SUPER_ADMIN
            </span>
            {preview?.meta.targetLabel && (
              <span className="rounded-full border border-white/[0.09] bg-[#0d0f14] px-2.5 py-0.5 font-mono text-[10px] text-zinc-300">
                {preview.meta.targetLabel}
              </span>
            )}
          </div>
          <h1 className="mt-2 text-xl font-bold tracking-tight text-white sm:text-2xl">
            {t('reports.title', 'Executive Reports & Excel Export')}
          </h1>
          <p className="mt-0.5 text-xs text-zinc-400">
            {t(
              'reports.subtitle',
              'Export live operational spreadsheets for all or individual inspectors and partner banks across any exact time window.',
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {/* Format Switcher */}
          <div className="flex items-center rounded-full border border-white/[0.09] bg-[#0d0f14] p-1 text-xs">
            <button
              type="button"
              onClick={() => setExportFormat('xlsx')}
              className={cn(
                'inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3 py-1 font-medium transition-colors',
                exportFormat === 'xlsx'
                  ? 'bg-[#ffffff] font-semibold text-[#07080c]'
                  : 'text-zinc-400 hover:text-white',
              )}
            >
              <FileXls
                className={cn(
                  'size-3.5',
                  exportFormat === 'xlsx' ? 'text-[#e3242c]' : 'text-zinc-400',
                )}
              />
              <span>Excel (.xlsx)</span>
            </button>
            <button
              type="button"
              onClick={() => setExportFormat('csv')}
              className={cn(
                'inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3 py-1 font-medium transition-colors',
                exportFormat === 'csv'
                  ? 'bg-[#ffffff] font-semibold text-[#07080c]'
                  : 'text-zinc-400 hover:text-white',
              )}
            >
              <FileCsv
                className={cn(
                  'size-3.5',
                  exportFormat === 'csv' ? 'text-[#e3242c]' : 'text-zinc-400',
                )}
              />
              <span>CSV</span>
            </button>
          </div>

          {/* Report Sheet Language */}
          <div className="flex items-center rounded-full border border-white/[0.09] bg-[#0d0f14] p-1 text-xs">
            {(['en', 'ar'] as const).map((langOpt) => (
              <button
                key={langOpt}
                type="button"
                onClick={() => setReportLang(langOpt)}
                className={cn(
                  'cursor-pointer rounded-full px-2.5 py-1 font-mono text-[11px] font-semibold uppercase transition-colors',
                  reportLang === langOpt
                    ? 'bg-[#ffffff] text-[#07080c]'
                    : 'text-zinc-400 hover:text-white',
                )}
              >
                {langOpt}
              </button>
            ))}
          </div>

          {/* Primary Export CTA */}
          <Button
            type="button"
            size="md"
            disabled={isExporting || isPreviewLoading}
            onClick={() => void handleExport()}
            className="text-xs font-semibold"
          >
            {isExporting ? (
              <CircleNotch className="size-4 animate-spin" />
            ) : (
              <DownloadSimple className="size-4" weight="bold" />
            )}
            <span>
              {isExporting
                ? t('reports.exporting', 'Generating...')
                : t('reports.exportAction', 'Export Report')}
            </span>
          </Button>
        </div>
      </div>

      {/* Filters Bento Bar */}
      <div className="rounded-3xl border border-white/[0.08] bg-[#0d0f14] p-5 space-y-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          {/* Domain Toggle: Inspectors vs Banks */}
          <div className="inline-flex rounded-full border border-white/[0.09] bg-[#07080c] p-1 text-xs self-start">
            <button
              type="button"
              onClick={() => {
                setReportType('INSPECTORS');
                setPage(1);
              }}
              className={cn(
                'inline-flex cursor-pointer items-center gap-2 rounded-full px-4 py-1.5 font-medium transition-colors',
                reportType === 'INSPECTORS'
                  ? 'bg-[#ffffff] font-semibold text-[#07080c]'
                  : 'text-zinc-400 hover:text-white',
              )}
            >
              <IdentificationBadge
                className={cn(
                  'size-4',
                  reportType === 'INSPECTORS'
                    ? 'text-[#e3242c]'
                    : 'text-zinc-400',
                )}
                weight={reportType === 'INSPECTORS' ? 'fill' : 'regular'}
              />
              <span>{t('reports.inspectorsTab', 'Inspectors Data')}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setReportType('BANKS');
                setPage(1);
              }}
              className={cn(
                'inline-flex cursor-pointer items-center gap-2 rounded-full px-4 py-1.5 font-medium transition-colors',
                reportType === 'BANKS'
                  ? 'bg-[#ffffff] font-semibold text-[#07080c]'
                  : 'text-zinc-400 hover:text-white',
              )}
            >
              <Bank
                className={cn(
                  'size-4',
                  reportType === 'BANKS' ? 'text-[#e3242c]' : 'text-zinc-400',
                )}
                weight={reportType === 'BANKS' ? 'fill' : 'regular'}
              />
              <span>{t('reports.banksTab', 'Partner Banks Data')}</span>
            </button>
          </div>

          {/* Time Window Presets */}
          <div className="flex flex-wrap items-center gap-1 rounded-full border border-white/[0.08] bg-[#07080c] p-1 text-xs">
            <CalendarBlank className="ms-2 me-1 size-3.5 text-zinc-400" />
            {(
              [
                { key: 'today', label: t('reports.presetToday', 'Today') },
                { key: '7d', label: t('reports.preset7d', '7 Days') },
                { key: '30d', label: t('reports.preset30d', '30 Days') },
                { key: 'month', label: t('reports.presetMonth', 'This Month') },
                { key: 'all', label: t('reports.presetAll', 'All Time') },
                { key: 'custom', label: t('reports.presetCustom', 'Custom') },
              ] as const
            ).map((p) => (
              <button
                key={p.key}
                type="button"
                onClick={() => handlePresetSelect(p.key)}
                className={cn(
                  'cursor-pointer rounded-full px-3 py-1 font-medium transition-colors',
                  timePreset === p.key
                    ? 'bg-[#e3242c] font-semibold text-white'
                    : 'text-zinc-400 hover:text-white',
                )}
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>

        {/* Granular Filter Grid */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-6">
          {reportType === 'INSPECTORS' ? (
            <div className="lg:col-span-2">
              <label className="mb-1.5 block font-mono text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
                {t('reports.targetInspector', 'Inspector Scope')}
              </label>
              <SearchableSelect
                size="sm"
                clearable={false}
                value={selectedInspectorId}
                onChange={(val) => {
                  setSelectedInspectorId(val || 'ALL');
                  setPage(1);
                }}
                options={inspectorOptions}
                leadingIcon={<IdentificationBadge className="size-3.5" />}
              />
            </div>
          ) : (
            <div className="lg:col-span-2">
              <label className="mb-1.5 block font-mono text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
                {t('reports.targetBank', 'Partner Bank Scope')}
              </label>
              <SearchableSelect
                size="sm"
                clearable={false}
                value={selectedBankId}
                onChange={(val) => {
                  setSelectedBankId(val || 'ALL');
                  setPage(1);
                }}
                options={bankOptions}
                leadingIcon={<Bank className="size-3.5" />}
              />
            </div>
          )}

          {/* Exact From Date/Time */}
          <div>
            <label className="mb-1.5 block font-mono text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
              {t('reports.fromDateTime', 'From Date & Time')}
            </label>
            <input
              type="datetime-local"
              value={fromInput}
              onChange={(e) => {
                setFromInput(e.target.value);
                setTimePreset('custom');
                setPage(1);
              }}
              className="h-9 w-full rounded-xl border border-white/[0.09] bg-[#12151d] px-2.5 text-xs text-white outline-none focus:border-[#e3242c] ltr-force"
            />
          </div>

          {/* Exact To Date/Time */}
          <div>
            <label className="mb-1.5 block font-mono text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
              {t('reports.toDateTime', 'To Date & Time')}
            </label>
            <input
              type="datetime-local"
              value={toInput}
              onChange={(e) => {
                setToInput(e.target.value);
                setTimePreset('custom');
                setPage(1);
              }}
              className="h-9 w-full rounded-xl border border-white/[0.09] bg-[#12151d] px-2.5 text-xs text-white outline-none focus:border-[#e3242c] ltr-force"
            />
          </div>

          {/* Date Basis */}
          <div>
            <label className="mb-1.5 block font-mono text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
              {t('reports.dateBasis', 'Time Basis')}
            </label>
            <Select
              size="sm"
              value={dateField}
              onChange={(val) => {
                setDateField(val as AdminReportDateField);
                setPage(1);
              }}
              leadingIcon={<Clock className="size-3.5" />}
              options={[
                {
                  value: 'requestedAt',
                  label: t('reports.basisRequested', 'Requested At'),
                },
                {
                  value: 'assignedAt',
                  label: t('reports.basisAssigned', 'Assigned At'),
                },
                {
                  value: 'completedAt',
                  label: t('reports.basisCompleted', 'Completed At'),
                },
                {
                  value: 'createdAt',
                  label: t('reports.basisCreated', 'Created At'),
                },
              ]}
            />
          </div>

          {/* Governorate / Status Filter */}
          <div>
            <label className="mb-1.5 block font-mono text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
              {t('reports.statusFilter', 'Status')}
            </label>
            <Select
              size="sm"
              value={selectedStatus}
              onChange={(val) => {
                setSelectedStatus(val || 'ALL');
                setPage(1);
              }}
              leadingIcon={<Funnel className="size-3.5" />}
              options={[
                { value: 'ALL', label: t('reports.allStatuses', 'All Statuses') },
                { value: 'PENDING', label: t('statuses.pending', 'Pending') },
                {
                  value: 'PENDING_ASSIGNMENT',
                  label: t('statuses.pending_assignment', 'Pending Assignment'),
                },
                { value: 'ASSIGNED', label: t('statuses.assigned', 'Assigned') },
                {
                  value: 'IN_PROGRESS',
                  label: t('statuses.in_progress', 'In Progress'),
                },
                {
                  value: 'UNDER_REVIEW',
                  label: t('statuses.under_review', 'Under Review'),
                },
                {
                  value: 'COMPLETED',
                  label: t('statuses.completed', 'Completed'),
                },
                { value: 'APPROVED', label: t('statuses.approved', 'Approved') },
                { value: 'REJECTED', label: t('statuses.rejected', 'Rejected') },
                {
                  value: 'CANCELLED',
                  label: t('statuses.cancelled', 'Cancelled'),
                },
              ]}
            />
          </div>
        </div>

        {/* Optional Cross-Filter Row (Bank filter for Inspectors, Governorate filter for both) */}
        <div className="grid grid-cols-1 gap-3 border-t border-white/[0.06] pt-3 sm:grid-cols-2 lg:grid-cols-4">
          {reportType === 'INSPECTORS' && (
            <div>
              <label className="mb-1.5 block font-mono text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
                {t('reports.filterByBankOptional', 'Filter by Bank (Optional)')}
              </label>
              <SearchableSelect
                size="sm"
                clearable={false}
                value={selectedBankId}
                onChange={(val) => {
                  setSelectedBankId(val || 'ALL');
                  setPage(1);
                }}
                options={bankOptions}
                leadingIcon={<Bank className="size-3.5" />}
              />
            </div>
          )}

          <div>
            <label className="mb-1.5 block font-mono text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
              {t('reports.governorateFilter', 'Governorate (Optional)')}
            </label>
            <SearchableSelect
              size="sm"
              clearable={false}
              value={selectedGovernorateId}
              onChange={(val) => {
                setSelectedGovernorateId(val || 'ALL');
                setPage(1);
              }}
              options={governorateOptions}
            />
          </div>
        </div>
      </div>

      {isError ? (
        <ErrorView error={error} onRetry={() => void refetch()} />
      ) : (
        <>
          {/* Live Preview 4 KPI Cards */}
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <div className="rounded-3xl border border-white/[0.08] bg-[#0d0f14] p-5">
              <p className="text-xs font-medium text-zinc-400">
                {reportType === 'INSPECTORS'
                  ? t('reports.kpiInspectorsCount', 'Inspectors Included')
                  : t('reports.kpiBanksCount', 'Partner Banks Included')}
              </p>
              <div className="mt-3 flex items-baseline gap-2">
                <span className="text-3xl font-bold text-white tabular-nums">
                  {isPreviewLoading ? '—' : (overview?.totalEntities ?? 0)}
                </span>
                <span className="rounded-full bg-[#84cc16]/15 px-2 py-0.5 font-mono text-[10px] font-semibold text-[#84cc16]">
                  {overview?.activeEntities ?? 0} {t('common.active', 'Active')}
                </span>
              </div>
            </div>

            <div className="rounded-3xl border border-white/[0.08] bg-[#0d0f14] p-5">
              <p className="text-xs font-medium text-zinc-400">
                {t('reports.kpiTotalRequests', 'Matched Requests')}
              </p>
              <div className="mt-3 flex items-baseline gap-2">
                <span className="text-3xl font-bold text-white tabular-nums">
                  {isPreviewLoading ? '—' : (overview?.totalRequests ?? 0)}
                </span>
                <span className="rounded-full bg-[#e3242c]/20 px-2 py-0.5 font-mono text-[10px] font-semibold text-red-300">
                  {overview?.totalCompleted ??
                    (overview?.completed ?? 0) + (overview?.approved ?? 0)}{' '}
                  {t('reports.thCompletedTotal', 'Completed')}
                </span>
              </div>
            </div>

            <div className="rounded-3xl border border-white/[0.08] bg-[#0d0f14] p-5">
              <p className="text-xs font-medium text-zinc-400">
                {t('reports.kpiTotalValuation', 'Approved Valuation')}
              </p>
              <div className="mt-3 flex items-baseline gap-1.5">
                <span className="text-2xl font-bold text-white tabular-nums">
                  {isPreviewLoading
                    ? '—'
                    : (overview?.totalValuation ?? 0).toLocaleString('en-US')}
                </span>
                <span className="font-mono text-xs text-zinc-400">
                  {isArabic ? 'ج.م' : 'EGP'}
                </span>
              </div>
            </div>

            <div className="rounded-3xl border border-white/[0.08] bg-[#0d0f14] p-5">
              <p className="text-xs font-medium text-zinc-400">
                {reportType === 'INSPECTORS'
                  ? t('reports.kpiAcceptanceRate', 'Assignment Acceptance')
                  : t('reports.kpiAvgTurnaround', 'Avg Turnaround')}
              </p>
              <div className="mt-3 flex items-baseline gap-2">
                <span className="text-3xl font-bold text-white tabular-nums">
                  {isPreviewLoading
                    ? '—'
                    : reportType === 'INSPECTORS'
                      ? `${overview?.acceptanceRatePct ?? 0}%`
                      : `${overview?.avgTurnaroundHours ?? 0}h`}
                </span>
                <span className="font-mono text-[11px] text-zinc-400">
                  {overview?.checklistPassRatePct ?? 0}%{' '}
                  {t('dashboard.pass', 'Pass')}
                </span>
              </div>
            </div>
          </div>

          {/* Trend Curve + Entity Summary Leaderboard */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            {/* Daily Volume Curve */}
            <div className="rounded-3xl border border-white/[0.08] bg-[#0d0f14] p-5 lg:col-span-5 flex flex-col justify-between">
              <div className="flex items-center justify-between pb-3">
                <h3 className="flex items-center gap-2 text-sm font-semibold text-white">
                  <ChartBar className="size-4 text-[#e3242c]" />
                  <span>{t('reports.trendTitle', 'Activity in Range')}</span>
                </h3>
                <span className="font-mono text-[11px] text-zinc-400">
                  {chartData.length} {t('dashboard.dataPoints', 'days')}
                </span>
              </div>

              <div className="h-56 w-full">
                {isPreviewLoading ? (
                  <Skeleton className="h-full w-full rounded-2xl" />
                ) : chartData.length > 0 ? (
                  <ChartContainer config={chartConfig} className="h-full w-full">
                    <AreaChart
                      data={chartData}
                      margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
                    >
                      <defs>
                        <linearGradient
                          id="reportsAreaGrad"
                          x1="0"
                          y1="0"
                          x2="0"
                          y2="1"
                        >
                          <stop
                            offset="0%"
                            stopColor="#e3242c"
                            stopOpacity={0.32}
                          />
                          <stop
                            offset="100%"
                            stopColor="#e3242c"
                            stopOpacity={0.01}
                          />
                        </linearGradient>
                      </defs>
                      <CartesianGrid
                        stroke="rgba(255,255,255,0.06)"
                        strokeDasharray="3 4"
                        vertical={false}
                      />
                      <XAxis
                        dataKey="label"
                        tickLine={false}
                        axisLine={false}
                        tick={{ fontSize: 10, fill: '#8892a4' }}
                      />
                      <YAxis
                        tickLine={false}
                        axisLine={false}
                        tick={{ fontSize: 10, fill: '#8892a4' }}
                        allowDecimals={false}
                      />
                      <ChartTooltip
                        content={<ChartTooltipContent indicator="line" />}
                      />
                      <Area
                        type="monotone"
                        dataKey="totalRequests"
                        name="totalRequests"
                        stroke="#ffffff"
                        strokeWidth={2.2}
                        fill="url(#reportsAreaGrad)"
                      />
                    </AreaChart>
                  </ChartContainer>
                ) : (
                  <div className="flex h-full items-center justify-center text-xs text-zinc-500">
                    {t(
                      'reports.noTrendData',
                      'No activity recorded for this filter window.',
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* Entity Leaderboard Summary Table */}
            <div className="overflow-hidden rounded-3xl border border-white/[0.08] bg-[#0d0f14] lg:col-span-7">
              <div className="flex items-center justify-between border-b border-white/[0.07] px-5 py-4">
                <div>
                  <h3 className="text-sm font-semibold text-white">
                    {reportType === 'INSPECTORS'
                      ? t('reports.inspectorsBreakdown', 'Inspectors Breakdown')
                      : t('reports.banksBreakdown', 'Partner Banks Breakdown')}
                  </h3>
                  <p className="text-[11px] text-zinc-400">
                    {t(
                      'reports.clickRowToFilter',
                      'Click any row to isolate that specific target.',
                    )}
                  </p>
                </div>
              </div>

              <div className="max-h-64 overflow-y-auto">
                <Table>
                  <TableHeader>
                    <TableRow className="hover:bg-transparent">
                      <TableHead>
                        {reportType === 'INSPECTORS'
                          ? t('reports.thInspector', 'Inspector')
                          : t('reports.thBank', 'Bank')}
                      </TableHead>
                      <TableHead>{t('reports.thTotal', 'Requests')}</TableHead>
                      {reportType === 'INSPECTORS' && (
                        <TableHead>
                          {t('reports.thCompletedTotal', 'Completed')}
                        </TableHead>
                      )}
                      <TableHead>{t('reports.thApproved', 'Approved')}</TableHead>
                      {reportType === 'INSPECTORS' && (
                        <>
                          <TableHead>
                            {t('reports.thRejectedCancelled', 'Rejected')}
                          </TableHead>
                          <TableHead>
                            {t('reports.thActiveDays', 'Days')}
                          </TableHead>
                          <TableHead>
                            {t('reports.thTurnaround', 'Avg Time')}
                          </TableHead>
                        </>
                      )}
                      <TableHead>{t('reports.thRate', 'Rate')}</TableHead>
                      <TableHead className="text-end">
                        {t('reports.thValuation', 'Valuation (EGP)')}
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {isPreviewLoading ? (
                      Array.from({ length: 4 }).map((_, i) => (
                        <TableRow key={i}>
                          <TableCell><Skeleton className="h-4 w-32" /></TableCell>
                          <TableCell><Skeleton className="h-4 w-10" /></TableCell>
                          {reportType === 'INSPECTORS' && (
                            <TableCell><Skeleton className="h-4 w-10" /></TableCell>
                          )}
                          <TableCell><Skeleton className="h-4 w-10" /></TableCell>
                          {reportType === 'INSPECTORS' && (
                            <>
                              <TableCell><Skeleton className="h-4 w-10" /></TableCell>
                              <TableCell><Skeleton className="h-4 w-10" /></TableCell>
                              <TableCell><Skeleton className="h-4 w-12" /></TableCell>
                            </>
                          )}
                          <TableCell><Skeleton className="h-4 w-12" /></TableCell>
                          <TableCell><Skeleton className="ms-auto h-4 w-20" /></TableCell>
                        </TableRow>
                      ))
                    ) : reportType === 'INSPECTORS' ? (
                      <>
                        {(preview?.inspectors ?? []).map((ins) => {
                          const totalCompleted =
                            ins.totalCompleted ?? ins.completed + ins.approved;
                          return (
                            <TableRow
                              key={ins.representativeId}
                              onClick={() => {
                                setSelectedInspectorId(ins.representativeId);
                                setPage(1);
                              }}
                              className="cursor-pointer"
                            >
                              <TableCell>
                                <div className="font-medium text-white">
                                  {ins.name}
                                </div>
                                <div className="font-mono text-[10px] text-zinc-400">
                                  {ins.representativeCode}
                                  {ins.governorateName
                                    ? ` · ${isArabic && ins.governorateNameAr ? ins.governorateNameAr : ins.governorateName}`
                                    : ''}
                                </div>
                              </TableCell>
                              <TableCell className="font-mono font-semibold text-white">
                                {ins.totalAssigned}
                              </TableCell>
                              <TableCell className="font-mono font-semibold text-emerald-300">
                                {totalCompleted}
                              </TableCell>
                              <TableCell className="font-mono text-[#84cc16]">
                                {ins.approved}
                              </TableCell>
                              <TableCell className="font-mono text-rose-300">
                                {ins.rejected + ins.cancelled}
                              </TableCell>
                              <TableCell className="font-mono text-zinc-300">
                                {ins.activeDaysCount ?? 0}
                              </TableCell>
                              <TableCell className="font-mono text-zinc-300">
                                {ins.avgTurnaroundHours}h
                              </TableCell>
                              <TableCell className="font-mono text-zinc-300">
                                {ins.acceptanceRatePct}%
                              </TableCell>
                              <TableCell className="text-end font-mono text-white">
                                {ins.totalValuation.toLocaleString('en-US')}
                              </TableCell>
                            </TableRow>
                          );
                        })}
                        {(preview?.inspectors.length ?? 0) > 0 && (
                          <TableRow className="border-t border-white/15 bg-white/[0.04] font-semibold hover:bg-white/[0.04]">
                            <TableCell className="text-xs font-bold text-white">
                              {t('reports.grandTotal', 'Grand Total')} (
                              {preview?.inspectors.length})
                            </TableCell>
                            <TableCell className="font-mono font-bold text-white">
                              {preview!.inspectors.reduce(
                                (sum, r) => sum + r.totalAssigned,
                                0,
                              )}
                            </TableCell>
                            <TableCell className="font-mono font-bold text-emerald-300">
                              {preview!.inspectors.reduce(
                                (sum, r) =>
                                  sum +
                                  (r.totalCompleted ?? r.completed + r.approved),
                                0,
                              )}
                            </TableCell>
                            <TableCell className="font-mono font-bold text-[#84cc16]">
                              {preview!.inspectors.reduce(
                                (sum, r) => sum + r.approved,
                                0,
                              )}
                            </TableCell>
                            <TableCell className="font-mono font-bold text-rose-300">
                              {preview!.inspectors.reduce(
                                (sum, r) => sum + r.rejected + r.cancelled,
                                0,
                              )}
                            </TableCell>
                            <TableCell className="font-mono font-bold text-zinc-300">
                              {preview!.inspectors.reduce(
                                (sum, r) => sum + (r.activeDaysCount ?? 0),
                                0,
                              )}
                            </TableCell>
                            <TableCell className="font-mono font-bold text-zinc-300">
                              {overview?.avgTurnaroundHours ?? 0}h
                            </TableCell>
                            <TableCell className="font-mono font-bold text-zinc-300">
                              {overview?.acceptanceRatePct ?? 0}%
                            </TableCell>
                            <TableCell className="text-end font-mono font-bold text-white">
                              {preview!.inspectors
                                .reduce((sum, r) => sum + r.totalValuation, 0)
                                .toLocaleString('en-US')}
                            </TableCell>
                          </TableRow>
                        )}
                      </>
                    ) : (
                      (preview?.banks ?? []).map((b) => (
                        <TableRow
                          key={b.bankId}
                          onClick={() => {
                            setSelectedBankId(b.bankId);
                            setPage(1);
                          }}
                          className="cursor-pointer"
                        >
                          <TableCell>
                            <div className="font-medium text-white">
                              {b.bankName}
                            </div>
                            <div className="font-mono text-[10px] text-zinc-400">
                              {b.bankCode}
                            </div>
                          </TableCell>
                          <TableCell className="font-mono font-semibold text-white">
                            {b.totalRequests}
                          </TableCell>
                          <TableCell className="font-mono text-[#84cc16]">
                            {b.approved}
                          </TableCell>
                          <TableCell className="font-mono text-zinc-300">
                            {b.approvalRatePct}%
                          </TableCell>
                          <TableCell className="text-end font-mono text-white">
                            {b.totalValuation.toLocaleString('en-US')}
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </div>
            </div>
          </div>

          {/* Request Rows Preview Table */}
          <div className="overflow-hidden rounded-3xl border border-white/[0.08] bg-[#0d0f14]">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.07] px-5 py-4">
              <div>
                <h3 className="text-sm font-semibold text-white">
                  {t('reports.previewTableTitle', 'Export Rows Preview')}
                </h3>
                <p className="text-[11px] text-zinc-400">
                  {t(
                    'reports.previewTableSubtitle',
                    'Showing {{count}} of {{total}} matching inspection records included in the export.',
                    {
                      count: preview?.requests.items.length ?? 0,
                      total: preview?.requests.total ?? 0,
                    },
                  )}
                </p>
              </div>

              {(preview?.requests.totalPages ?? 1) > 1 && (
                <div className="flex items-center gap-1.5 text-xs">
                  <button
                    type="button"
                    disabled={page <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    className="flex size-8 cursor-pointer items-center justify-center rounded-lg border border-white/[0.08] bg-[#13161e] text-zinc-300 hover:text-white disabled:opacity-40"
                  >
                    <CaretLeft className="size-3.5 rtl:rotate-180" />
                  </button>
                  <span className="px-2 font-mono text-[11px] text-zinc-300">
                    {page} / {preview?.requests.totalPages}
                  </span>
                  <button
                    type="button"
                    disabled={page >= (preview?.requests.totalPages ?? 1)}
                    onClick={() => setPage((p) => p + 1)}
                    className="flex size-8 cursor-pointer items-center justify-center rounded-lg border border-white/[0.08] bg-[#13161e] text-zinc-300 hover:text-white disabled:opacity-40"
                  >
                    <CaretRight className="size-3.5 rtl:rotate-180" />
                  </button>
                </div>
              )}
            </div>

            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead>{t('dashboard.thRequestNumber', 'Request #')}</TableHead>
                  <TableHead>{t('dashboard.thVehicle', 'Vehicle')}</TableHead>
                  <TableHead>{t('titles.banks', 'Bank')}</TableHead>
                  <TableHead>{t('reports.thInspector', 'Inspector')}</TableHead>
                  <TableHead>{t('dashboard.thStatus', 'Status')}</TableHead>
                  <TableHead>{t('dashboard.thCreated', 'Requested At')}</TableHead>
                  <TableHead className="text-end">
                    {t('reports.thValuation', 'Valuation (EGP)')}
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isPreviewLoading ? (
                  Array.from({ length: 5 }).map((_, i) => (
                    <TableRow key={i}>
                      <TableCell><Skeleton className="h-4 w-24" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-36" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-24" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-28" /></TableCell>
                      <TableCell><Skeleton className="h-5 w-24 rounded-lg" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-24" /></TableCell>
                      <TableCell><Skeleton className="ms-auto h-4 w-20" /></TableCell>
                    </TableRow>
                  ))
                ) : (preview?.requests.items.length ?? 0) > 0 ? (
                  preview!.requests.items.map((row) => (
                    <TableRow key={row.requestId}>
                      <TableCell className="font-mono text-xs font-bold text-[#e3242c]">
                        {row.requestNumber}
                      </TableCell>
                      <TableCell className="text-xs text-white">
                        {row.brandName || row.modelName
                          ? `${row.brandName ?? ''} ${row.modelName ?? ''} ${row.manufactureYear ?? ''}`.trim()
                          : '—'}
                      </TableCell>
                      <TableCell className="text-xs text-zinc-300">
                        {row.bankName}
                      </TableCell>
                      <TableCell className="text-xs text-zinc-300">
                        {row.inspectorName ?? '—'}
                      </TableCell>
                      <TableCell>
                        <Badge variant={statusBadgeVariant(row.status)} dot>
                          {t(`statuses.${row.status.toLowerCase()}`, row.status)}
                        </Badge>
                      </TableCell>
                      <TableCell className="font-mono text-[11px] text-zinc-400">
                        {new Date(row.requestedAt).toLocaleString(
                          isArabic ? 'ar-EG-u-nu-latn' : 'en-US',
                          {
                            month: 'short',
                            day: 'numeric',
                            year: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit',
                          },
                        )}
                      </TableCell>
                      <TableCell className="text-end font-mono text-xs font-semibold text-white">
                        {row.estimatedValue != null
                          ? row.estimatedValue.toLocaleString('en-US')
                          : '—'}
                      </TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell
                      colSpan={7}
                      className="py-10 text-center text-xs text-zinc-500"
                    >
                      {t(
                        'reports.noMatchingRows',
                        'No inspection records matched your selected criteria.',
                      )}
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>

          {/* Recent Exports Audit Trail */}
          {historyItems && historyItems.length > 0 && (
            <div className="rounded-3xl border border-white/[0.08] bg-[#0d0f14] p-5">
              <h3 className="text-sm font-semibold text-white">
                {t('reports.recentExports', 'Recent Exports Log')}
              </h3>
              <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
                {historyItems.map((item) => (
                  <div
                    key={item.id}
                    className="rounded-2xl border border-white/[0.07] bg-[#13161e] p-3 text-xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="rounded bg-[#e3242c]/15 px-1.5 py-0.5 font-mono text-[10px] font-bold text-red-300">
                        {item.format}
                      </span>
                      <span className="font-mono text-[10px] text-zinc-500">
                        {new Date(item.createdAt).toLocaleDateString(
                          isArabic ? 'ar-EG-u-nu-latn' : 'en-US',
                          { month: 'short', day: 'numeric' },
                        )}
                      </span>
                    </div>
                    <p
                      className="mt-2 truncate font-mono text-[11px] font-medium text-white"
                      title={item.fileName ?? ''}
                    >
                      {item.fileName}
                    </p>
                    <p className="mt-0.5 truncate text-[10px] text-zinc-400">
                      {item.generatedBy.firstName} {item.generatedBy.lastName}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
