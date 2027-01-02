import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import {
  ArrowsClockwise,
  CalendarBlank,
  FileXls,
  Plus,
} from '@phosphor-icons/react';
import { useNavigate } from 'react-router-dom';
import { useWorkspace } from '@/features/workspaces/workspace-context';
import { BankSelect } from '@/components/ui/bank-select';
import { Button } from '@/components/ui/button';
import { WorkspaceRequiredView } from '@/components/errors/WorkspaceRequiredView';
import { ErrorView } from '@/components/errors/ErrorView';
import { parseApiError } from '@/lib/errors/app-error';
import {
  fetchInspectionAnalytics,
  type InspectionAnalyticsData,
} from '@/features/inspection-requests/api';
import { BentoTopMetrics } from '@/features/dashboard/components/BentoTopMetrics';
import { BentoVolumeAndComparison } from '@/features/dashboard/components/BentoVolumeAndComparison';
import { BentoActivityHeatmap } from '@/features/dashboard/components/BentoActivityHeatmap';
import { BentoBottomRow } from '@/features/dashboard/components/BentoBottomRow';
import { RecentRequestsTable } from '@/features/dashboard/components/RecentRequestsTable';
import { cn } from '@/lib/cn';

export function DashboardPage() {
  const { t, i18n } = useTranslation();
  const isArabic = i18n.language?.startsWith('ar');
  const navigate = useNavigate();
  const { user, banks, activeBankId, setActiveBankId } = useWorkspace();

  const periodOptions = useMemo(
    () => [
      { label: t('dashboard.days7', '7 Days'), value: 7 },
      { label: t('dashboard.days30', '30 Days'), value: 30 },
      { label: t('dashboard.days90', '90 Days'), value: 90 },
    ],
    [t],
  );

  const [periodDays, setPeriodDays] = useState<number>(30);

  const isSuperAdmin = user?.role === 'SUPER_ADMIN';
  const isGlobalStaff =
    user?.role === 'SUPER_ADMIN' || user?.role === 'SYSTEM_ADMIN';

  const canCreateRequest =
    user?.role === 'SUPER_ADMIN' ||
    user?.role === 'SYSTEM_ADMIN' ||
    user?.role === 'MANAGER';

  const [selectedBankScope, setSelectedBankScope] = useState<string>(
    isGlobalStaff ? 'all' : activeBankId || '',
  );

  const queryBankId = isGlobalStaff
    ? selectedBankScope === 'all'
      ? undefined
      : selectedBankScope
    : activeBankId || undefined;

  const {
    data: analytics,
    isLoading,
    isRefetching,
    isError,
    error,
    refetch,
  } = useQuery<InspectionAnalyticsData>({
    queryKey: ['inspection-analytics', queryBankId, periodDays],
    queryFn: () =>
      fetchInspectionAnalytics({
        bankId: queryBankId,
        periodDays,
      }),
    enabled: isGlobalStaff || !!activeBankId,
    refetchInterval: 30000,
  });

  const activeBankObj = useMemo(() => {
    if (queryBankId) {
      return banks.find((b) => b.id === queryBankId);
    }
    return null;
  }, [banks, queryBankId]);

  if (!isGlobalStaff && (!activeBankId || banks.length === 0)) {
    return (
      <div className="py-8">
        <WorkspaceRequiredView
          featureName="inspection analytics and dashboard"
          featureNameAr="لوحة القيادة ومؤشرات الأداء"
        />
      </div>
    );
  }

  if (isError) {
    const parsed = error ? parseApiError(error) : null;
    const isWorkspaceMembershipError =
      !isGlobalStaff &&
      parsed?.status === 403 &&
      (banks.length === 0 ||
        parsed.message.toLowerCase().includes('membership') ||
        parsed.message.toLowerCase().includes('assigned to any bank'));

    if (isWorkspaceMembershipError) {
      return (
        <div className="py-8">
          <WorkspaceRequiredView
            featureName="inspection analytics and dashboard"
            featureNameAr="لوحة القيادة ومؤشرات الأداء"
          />
        </div>
      );
    }

    return (
      <div className="py-8">
        <ErrorView error={error} onRetry={() => void refetch()} />
      </div>
    );
  }

  return (
    <div className="space-y-4 pb-16 animate-in fade-in-0 duration-200">
      {/* Insighta-Style Minimal Top Action Row */}
      <div className="flex flex-col gap-3 pb-1 lg:flex-row lg:items-center lg:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-xl font-bold tracking-tight text-white sm:text-2xl">
              {t('dashboard.title', 'EuroInspect 360 Overview')}
            </h1>
            <span className="rounded-full border border-white/[0.09] bg-[#0d0f14] px-2.5 py-0.5 font-mono text-[10px] font-medium text-zinc-300">
              {analytics?.scope.isGlobal
                ? t('dashboard.allPartnerBanks', 'All Partner Banks')
                : analytics?.scope.bankName ||
                  activeBankObj?.name ||
                  t('dashboard.selectedBank', 'Selected Bank')}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {isGlobalStaff && banks.length > 0 && (
            <BankSelect
              banks={banks}
              value={selectedBankScope}
              onChange={(val) => {
                setSelectedBankScope(val);
                if (val !== 'all') {
                  setActiveBankId(val);
                }
              }}
              includeAllOption
              variant="subtle"
              size="sm"
              align="end"
              headerTitle={t(
                'dashboard.filterBankScope',
                'Filter by bank scope',
              )}
              ariaLabel={t(
                'dashboard.filterBankScope',
                'Filter by bank scope',
              )}
              triggerClassName="w-full sm:w-auto max-w-full sm:max-w-[240px] rounded-full border-white/[0.09] bg-[#0d0f14]"
            />
          )}

          {/* Period Pill Selector */}
          <div
            role="group"
            aria-label={t('dashboard.periodFilter', 'Time period')}
            className="flex items-center gap-0.5 rounded-full border border-white/[0.09] bg-[#0d0f14] p-1 text-xs"
          >
            <CalendarBlank className="ms-2 me-1 size-3.5 text-zinc-400" />
            {periodOptions.map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => setPeriodDays(opt.value)}
                aria-pressed={periodDays === opt.value}
                className={cn(
                  'cursor-pointer rounded-full px-3 py-1 font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-[#e3242c]',
                  periodDays === opt.value
                    ? 'bg-[#ffffff] font-semibold text-[#07080c]'
                    : 'text-zinc-400 hover:text-white',
                )}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => void refetch()}
            disabled={isRefetching}
            className="inline-flex size-9 cursor-pointer items-center justify-center rounded-full border border-white/[0.09] bg-[#0d0f14] text-zinc-400 transition-colors outline-none hover:border-white/25 hover:text-white focus-visible:ring-2 focus-visible:ring-[#e3242c] disabled:opacity-60"
            title={t('dashboard.refreshAnalytics', 'Refresh analytics data')}
            aria-label={t(
              'dashboard.refreshAnalytics',
              'Refresh analytics data',
            )}
          >
            <ArrowsClockwise
              className={`size-4 ${isRefetching ? 'animate-spin text-[#e3242c]' : ''}`}
            />
          </button>

          {isSuperAdmin && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => navigate('/reports')}
              className="text-xs font-semibold"
            >
              <FileXls className="size-3.5 text-[#e3242c]" weight="bold" />
              <span>{t('nav.reports', 'Reports')}</span>
            </Button>
          )}

          {canCreateRequest && (
            <Button
              type="button"
              size="sm"
              onClick={() => navigate('/requests/new')}
              className="text-xs font-semibold"
            >
              <Plus className="size-3.5" weight="bold" />
              <span>{t('dashboard.newRequest', 'New Request')}</span>
            </Button>
          )}
        </div>
      </div>

      {/* Primary Asymmetric Bento Grid (8-col Left Analytics + 4-col Tall Heatmap) */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="flex flex-col gap-4 lg:col-span-8">
          <BentoTopMetrics analytics={analytics} isLoading={isLoading} />
          <BentoVolumeAndComparison
            analytics={analytics}
            isLoading={isLoading}
            isArabic={Boolean(isArabic)}
          />
        </div>
        <div className="lg:col-span-4">
          <BentoActivityHeatmap analytics={analytics} isLoading={isLoading} />
        </div>
      </div>

      {/* Bottom 3-Card Bento Row: Crimson Car Insights + Vehicle Categories + Audit Quality Gauge */}
      <BentoBottomRow
        analytics={analytics}
        isLoading={isLoading}
        isArabic={Boolean(isArabic)}
      />

      {/* Real-time Vehicles Feed */}
      <RecentRequestsTable
        recentRequests={analytics?.recentRequests}
        isGlobal={Boolean(analytics?.scope.isGlobal)}
        isLoading={isLoading}
        isArabic={Boolean(isArabic)}
        queryBankId={queryBankId}
        activeBankId={activeBankId}
      />
    </div>
  );
}
