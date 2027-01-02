import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import {
  ArrowDownRight,
  ArrowUpRight,
  Car,
  CheckCircle,
  Clock,
} from '@phosphor-icons/react';
import { NumberTicker } from '@/components/ui/number-ticker';
import { Skeleton } from '@/components/ui/skeleton';
import type { InspectionAnalyticsData } from '@/features/inspection-requests/api';
import { cn } from '@/lib/cn';

interface BentoTopMetricsProps {
  analytics?: InspectionAnalyticsData;
  isLoading: boolean;
}

export function BentoTopMetrics({
  analytics,
  isLoading,
}: BentoTopMetricsProps) {
  const { t } = useTranslation();
  const navigate = useNavigate();

  const overview = analytics?.overview;
  const passRate = analytics?.checklistPerformance.passRate ?? 0;
  const approvalRate = overview?.approvalRate ?? 0;
  const turnaround = overview?.averageTurnaroundDays ?? 0;

  const cards = useMemo(
    () => [
      {
        id: 'total',
        label: t('dashboard.kpiTotalRequests', 'Inspected Vehicles'),
        icon: Car,
        value: overview?.totalRequests ?? 0,
        suffix: '',
        deltaText: `${overview?.activePipeline ?? 0} ${t('dashboard.kpiActive', 'active')}`,
        positive: true,
        to: '/requests',
      },
      {
        id: 'approved',
        label: t('dashboard.kpiApprovedCompleted', 'Approved & Certified'),
        icon: CheckCircle,
        value: overview?.approved ?? 0,
        suffix: '',
        deltaText: `${approvalRate}%`,
        positive: approvalRate >= 50 || (overview?.approved ?? 0) === 0,
        to: '/requests?status=APPROVED',
      },
      {
        id: 'turnaround',
        label: t('dashboard.kpiPipelineVelocity', 'Avg Turnaround'),
        icon: Clock,
        value: turnaround,
        decimalPlaces: turnaround % 1 === 0 ? 0 : 1,
        suffix: t('dashboard.daysShort', 'd'),
        deltaText: `${passRate}% ${t('dashboard.pass', 'Pass')}`,
        positive: turnaround <= 2 || turnaround === 0,
        to: '/requests',
      },
    ],
    [overview, approvalRate, turnaround, passRate, t],
  );

  if (isLoading) {
    return (
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {Array.from({ length: 3 }).map((_, i) => (
          <div
            key={i}
            className="rounded-3xl border border-white/[0.08] bg-[#0d0f14] p-5 space-y-5"
          >
            <div className="flex items-center justify-between">
              <Skeleton className="h-4 w-28" />
              <Skeleton className="size-8 rounded-full" />
            </div>
            <div className="flex items-center gap-3">
              <Skeleton className="h-9 w-24" />
              <Skeleton className="h-6 w-14 rounded-full" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <div
            key={card.id}
            className="group relative flex flex-col justify-between rounded-3xl border border-white/[0.08] bg-[#0d0f14] p-5 transition-colors hover:border-white/[0.16]"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <Icon
                  className="size-4 shrink-0 text-zinc-400"
                  weight="duotone"
                  aria-hidden
                />
                <span className="truncate text-xs font-medium text-zinc-300">
                  {card.label}
                </span>
              </div>

              <button
                type="button"
                onClick={() => navigate(card.to)}
                aria-label={`${t('common.view', 'View')} ${card.label}`}
                className="flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-full border border-white/[0.08] bg-[#141720] text-zinc-400 transition-colors outline-none hover:border-white/25 hover:bg-[#ffffff] hover:text-[#07080c] focus-visible:ring-2 focus-visible:ring-[#e3242c]"
              >
                <ArrowUpRight className="size-3.5 rtl:-rotate-90" aria-hidden="true" />
              </button>
            </div>

            <div className="mt-5 flex flex-wrap items-baseline gap-2.5">
              <span className="font-sans text-3xl font-bold tracking-tight text-white tabular-nums">
                {card.id === 'turnaround' && card.value === 0 ? (
                  '< 1'
                ) : (
                  <NumberTicker
                    value={card.value}
                    decimalPlaces={card.decimalPlaces ?? 0}
                  />
                )}
                {card.suffix && (
                  <span className="ms-0.5 text-lg font-semibold text-zinc-400">
                    {card.suffix}
                  </span>
                )}
              </span>

              <span
                className={cn(
                  'inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-mono text-[11px] font-bold',
                  card.positive
                    ? 'bg-[#84cc16] text-[#070a04]'
                    : 'bg-[#e3242c] text-white',
                )}
              >
                {card.positive ? (
                  <ArrowUpRight className="size-3" weight="bold" />
                ) : (
                  <ArrowDownRight className="size-3" weight="bold" />
                )}
                {card.deltaText}
              </span>
            </div>
          </div>
        );
      })}
    </div>
  );
}
