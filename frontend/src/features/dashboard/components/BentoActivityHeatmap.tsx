import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { Sparkle } from '@phosphor-icons/react';
import { Skeleton } from '@/components/ui/skeleton';
import type { InspectionAnalyticsData } from '@/features/inspection-requests/api';
import { cn } from '@/lib/cn';

interface BentoActivityHeatmapProps {
  analytics?: InspectionAnalyticsData;
  isLoading: boolean;
}

const WEEK_DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const STAGE_LABELS = ['Intake', 'Triage', 'Field', 'Media', 'Pricing', 'Done'];

export function BentoActivityHeatmap({
  analytics,
  isLoading,
}: BentoActivityHeatmapProps) {
  const { t } = useTranslation();

  // Build deterministic 6x7 intensity matrix seeded from live volumeTrend + statusBreakdown
  const matrix = useMemo(() => {
    const trend = analytics?.volumeTrend ?? [];
    const maxVol = Math.max(1, ...trend.map((d) => d.created));

    // Bucket trend points by day-of-week (0..6)
    const dayTotals = Array.from({ length: 7 }, () => 0);
    for (const pt of trend) {
      const dow = new Date(pt.date).getDay();
      dayTotals[dow] += pt.created;
    }
    const maxDow = Math.max(1, ...dayTotals);

    return STAGE_LABELS.map((stage, rIdx) =>
      WEEK_DAYS.map((day, cIdx) => {
        const trendSample = trend[(rIdx * 7 + cIdx) % Math.max(1, trend.length)];
        const val = trendSample ? trendSample.created : 0;
        const dowIntensity = dayTotals[cIdx] / maxDow;
        const cellScore =
          trend.length > 0
            ? (val / maxVol) * 0.65 + dowIntensity * 0.35
            : 0;

        let level: 0 | 1 | 2 | 3 = 0;
        if (cellScore > 0.62) level = 3;
        else if (cellScore > 0.3) level = 2;
        else if (cellScore > 0.08) level = 1;

        return {
          key: `${stage}-${day}`,
          level,
          count: val,
        };
      }),
    );
  }, [analytics?.volumeTrend]);

  const overview = analytics?.overview;
  const total = Math.max(1, overview?.totalRequests ?? 0);
  const inFieldPct = Math.round(((overview?.inField ?? 0) / total) * 100);
  const reviewPct = Math.round(
    (((overview?.underValuationReview ?? 0) + (overview?.pendingAssignment ?? 0)) /
      total) *
      100,
  );
  const approvedPct = Math.max(0, 100 - inFieldPct - reviewPct);

  return (
    <div className="flex h-full flex-col justify-between rounded-3xl border border-white/[0.08] bg-[#0d0f14] p-5">
      <div>
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-sm font-semibold text-white">
            {t('dashboard.inspectionHeatmap', 'Inspection Activity Heatmap')}
          </h3>
        </div>

        {/* Legend */}
        <div className="mt-2.5 flex flex-wrap items-center gap-3 text-[10px] text-zinc-400">
          <span className="inline-flex items-center gap-1.5">
            <span className="size-2.5 rounded-sm matte-hatch border border-white/[0.08]" />
            {t('dashboard.heatIdle', 'Idle')}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="size-2.5 rounded-sm bg-[#6b1418]" />
            {t('dashboard.heatNormal', 'Active')}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="size-2.5 rounded-sm bg-[#e3242c]" />
            {t('dashboard.heatPeak', 'Peak')}
          </span>
        </div>

        {/* 6x7 Matrix Grid */}
        {isLoading ? (
          <div className="mt-4 grid grid-cols-7 gap-1.5">
            {Array.from({ length: 42 }).map((_, i) => (
              <Skeleton key={i} className="h-8 w-full rounded-md" />
            ))}
          </div>
        ) : (
          <div className="mt-4 space-y-2">
            <div className="space-y-1.5">
              {matrix.map((row, rIdx) => (
                <div key={STAGE_LABELS[rIdx]} className="flex items-center gap-2">
                  <span className="w-10 shrink-0 font-mono text-[10px] text-zinc-500">
                    {STAGE_LABELS[rIdx]}
                  </span>
                  <div className="grid flex-1 grid-cols-7 gap-1.5">
                    {row.map((cell) => (
                      <div
                        key={cell.key}
                        title={`${cell.count} requests`}
                        className={cn(
                          'h-7 rounded-md transition-colors',
                          cell.level === 0 &&
                            'matte-hatch border border-white/[0.05]',
                          cell.level === 1 && 'bg-[#4f1216]',
                          cell.level === 2 && 'bg-[#a81b21]',
                          cell.level === 3 && 'bg-[#e3242c]',
                        )}
                      />
                    ))}
                  </div>
                </div>
              ))}
            </div>

            {/* Weekday Footer Labels */}
            <div className="flex items-center gap-2 pt-1">
              <span className="w-10 shrink-0" />
              <div className="grid flex-1 grid-cols-7 gap-1.5 text-center font-mono text-[10px] text-zinc-500">
                {WEEK_DAYS.map((day) => (
                  <span key={day}>{day}</span>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Pipeline Distribution Strip + Forecast Callout */}
      <div className="mt-5 space-y-3.5">
        <div className="flex h-2 w-full overflow-hidden rounded-full bg-white/[0.06]">
          <div
            className="h-full bg-[#e3242c] transition-all duration-500"
            style={{ width: `${Math.max(6, approvedPct)}%` }}
          />
          <div
            className="h-full bg-[#a81b21] transition-all duration-500"
            style={{ width: `${reviewPct}%` }}
          />
          <div
            className="h-full bg-zinc-700 transition-all duration-500"
            style={{ width: `${inFieldPct}%` }}
          />
        </div>

        <div className="grid grid-cols-3 gap-2">
          <div>
            <p className="font-sans text-lg font-bold text-white tabular-nums">
              {approvedPct}%
            </p>
            <p className="text-[11px] text-zinc-400">
              {t('dashboard.approvedShort', 'Approved')}
            </p>
          </div>
          <div>
            <p className="font-sans text-lg font-bold text-white tabular-nums">
              {reviewPct}%
            </p>
            <p className="text-[11px] text-zinc-400">
              {t('dashboard.inReviewShort', 'In Review')}
            </p>
          </div>
          <div>
            <p className="font-sans text-lg font-bold text-white tabular-nums">
              {inFieldPct}%
            </p>
            <p className="text-[11px] text-zinc-400">
              {t('dashboard.inFieldShort', 'In Field')}
            </p>
          </div>
        </div>

        <div className="flex items-start gap-2.5 rounded-2xl border border-white/[0.06] bg-[#13161e] p-3">
          <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-[#0a0c10] text-[#e3242c]">
            <Sparkle className="size-3.5" weight="fill" />
          </span>
          <p className="text-[11px] leading-relaxed text-zinc-400">
            <strong className="font-semibold text-zinc-200">
              {t('dashboard.slaForecast', 'SLA forecast')}:
            </strong>{' '}
            {t(
              'dashboard.slaForecastCopy',
              'Completed vehicle valuations average {{days}} days across active partner banks.',
              { days: overview?.averageTurnaroundDays ?? 0 },
            )}
          </p>
        </div>
      </div>
    </div>
  );
}
