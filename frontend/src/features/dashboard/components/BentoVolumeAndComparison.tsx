import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { Car, Warning } from '@phosphor-icons/react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ReferenceArea,
  ReferenceDot,
  XAxis,
  YAxis,
} from 'recharts';
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from '@/components/ui/chart';
import { Skeleton } from '@/components/ui/skeleton';
import type { InspectionAnalyticsData } from '@/features/inspection-requests/api';
import { cn } from '@/lib/cn';

interface BentoVolumeAndComparisonProps {
  analytics?: InspectionAnalyticsData;
  isLoading: boolean;
  isArabic: boolean;
}

export function BentoVolumeAndComparison({
  analytics,
  isLoading,
  isArabic,
}: BentoVolumeAndComparisonProps) {
  const { t } = useTranslation();

  const trendPoints = useMemo(() => {
    const raw = analytics?.volumeTrend ?? [];
    // Show clean sampled window up to 16 points so the curve + x-axis ticks stay legible like Insighta
    return raw.slice(-16).map((item) => {
      const dt = new Date(item.date);
      return {
        ...item,
        dayNum: String(dt.getDate()),
        displayDate: dt.toLocaleDateString(
          isArabic ? 'ar-EG-u-nu-latn' : 'en-US',
          { month: 'short', day: 'numeric' },
        ),
      };
    });
  }, [analytics?.volumeTrend, isArabic]);

  const peakPoint = useMemo(() => {
    if (trendPoints.length === 0) return null;
    return trendPoints.reduce(
      (best, cur) => (cur.created > best.created ? cur : best),
      trendPoints[0],
    );
  }, [trendPoints]);

  const chartConfig = useMemo<ChartConfig>(
    () => ({
      created: {
        label: t('dashboard.created', 'Requests'),
        color: '#f8fafc',
      },
    }),
    [t],
  );

  const overview = analytics?.overview;
  const checklist = analytics?.checklistPerformance;

  const approvalScore = overview?.approvalRate ?? 0;
  const rejectionCount = (overview?.rejected ?? 0) + (overview?.cancelled ?? 0);
  const totalDecisive = (overview?.approved ?? 0) + rejectionCount;
  const rejectionRate =
    totalDecisive > 0 ? Math.round((rejectionCount / totalDecisive) * 100) : 0;

  const passScore = checklist?.passRate ?? approvalScore;
  const issueRate =
    checklist && checklist.totalItemsReviewed > 0
      ? Math.round(
          ((checklist.failCount + checklist.reshootCount) /
            checklist.totalItemsReviewed) *
            100,
        )
      : rejectionRate;

  const barSlots = 8;
  const filledGreenBars = Math.max(
    passScore > 0 ? 1 : 0,
    Math.round((passScore / 100) * barSlots),
  );
  const filledRedBars = Math.max(
    issueRate > 0 ? 1 : 0,
    Math.round((issueRate / 100) * barSlots),
  );

  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-12">
      {/* Left: Volume Curve Card (7 cols) */}
      <div className="rounded-3xl border border-white/[0.08] bg-[#0d0f14] p-5 md:col-span-7 flex flex-col justify-between">
        <div className="flex items-center justify-between gap-2 pb-3">
          <div className="flex items-center gap-2">
            <h3 className="text-sm font-semibold text-white">
              {t('dashboard.chartVolumeTrend', 'Vehicle Volume')}
            </h3>
          </div>
          {peakPoint && peakPoint.created > 0 && (
            <span className="rounded-full bg-[#ffffff] px-2.5 py-0.5 font-mono text-[11px] font-bold text-[#07080c]">
              {t('dashboard.peak', 'Peak')}: {peakPoint.created}
            </span>
          )}
        </div>

        <div className="relative h-60 w-full">
          {isLoading ? (
            <div className="flex h-full flex-col justify-end gap-3 p-2">
              <Skeleton className="h-44 w-full rounded-2xl" />
            </div>
          ) : trendPoints.length > 0 ? (
            <ChartContainer config={chartConfig} className="h-full w-full">
              <AreaChart
                data={trendPoints}
                margin={{ top: 18, right: 12, left: -20, bottom: 4 }}
              >
                <defs>
                  <linearGradient id="insightaCrimsonArea" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#e3242c" stopOpacity={0.28} />
                    <stop offset="100%" stopColor="#e3242c" stopOpacity={0.01} />
                  </linearGradient>
                  <linearGradient id="insightaPeakBand" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#ffffff" stopOpacity={0.2} />
                    <stop offset="100%" stopColor="#e3242c" stopOpacity={0.05} />
                  </linearGradient>
                </defs>
                <CartesianGrid
                  stroke="rgba(255,255,255,0.06)"
                  strokeDasharray="3 4"
                  vertical={false}
                />
                <XAxis
                  dataKey="dayNum"
                  tickLine={false}
                  axisLine={false}
                  tickMargin={10}
                  tick={{ fontSize: 11, fill: '#8892a4' }}
                />
                <YAxis
                  tickLine={false}
                  axisLine={false}
                  tick={{ fontSize: 11, fill: '#8892a4' }}
                  allowDecimals={false}
                />
                {peakPoint && peakPoint.created > 0 && (
                  <ReferenceArea
                    x1={peakPoint.dayNum}
                    x2={peakPoint.dayNum}
                    fill="url(#insightaPeakBand)"
                    strokeOpacity={0}
                  />
                )}
                <ChartTooltip
                  cursor={{
                    stroke: 'rgba(227,36,44,0.45)',
                    strokeWidth: 1.5,
                    strokeDasharray: '4 4',
                  }}
                  content={<ChartTooltipContent indicator="line" />}
                />
                <Area
                  type="monotone"
                  dataKey="created"
                  name="created"
                  stroke="#f8fafc"
                  strokeWidth={2.5}
                  fill="url(#insightaCrimsonArea)"
                  activeDot={{
                    r: 5,
                    strokeWidth: 2,
                    stroke: '#ffffff',
                    fill: '#e3242c',
                  }}
                />
                {peakPoint && peakPoint.created > 0 && (
                  <ReferenceDot
                    x={peakPoint.dayNum}
                    y={peakPoint.created}
                    r={4.5}
                    fill="#ffffff"
                    stroke="#e3242c"
                    strokeWidth={2.5}
                  />
                )}
              </AreaChart>
            </ChartContainer>
          ) : (
            <div className="flex h-full flex-col items-center justify-center text-xs text-zinc-400">
              <Car className="mb-2 size-8 text-zinc-500" aria-hidden="true" />
              {t('dashboard.noRequestsPeriod', 'No vehicle activity in this period')}
            </div>
          )}
        </div>
      </div>

      {/* Right: Audit Comparison Equalizer Card (5 cols) */}
      <div className="rounded-3xl border border-white/[0.08] bg-[#0d0f14] p-5 md:col-span-5 flex flex-col justify-between gap-4">
        <div>
          <h3 className="text-sm font-semibold text-white">
            {t('dashboard.auditComparison', 'Audit vs Reshoot Ratio')}
          </h3>

          {isLoading ? (
            <div className="mt-4 grid grid-cols-2 gap-4">
              <Skeleton className="h-32 w-full rounded-xl" />
              <Skeleton className="h-32 w-full rounded-xl" />
            </div>
          ) : (
            <div className="mt-4 grid grid-cols-2 gap-4">
              {/* Left Column: Pass / Approval */}
              <div>
                <p className="font-sans text-2xl font-bold text-white tabular-nums">
                  {passScore}
                </p>
                <p className="mt-0.5 text-[11px] text-zinc-400">
                  {t('dashboard.passRateLabel', 'Checklist Pass')}
                </p>
                <div className="mt-3 space-y-1.5">
                  {Array.from({ length: barSlots }).map((_, idx) => {
                    const slotIndexFromBottom = barSlots - 1 - idx;
                    const active = slotIndexFromBottom < filledGreenBars;
                    return (
                      <div
                        key={idx}
                        className={cn(
                          'h-2.5 w-full rounded-sm transition-colors',
                          active ? 'bg-[#84cc16]' : 'bg-white/[0.06]',
                        )}
                      />
                    );
                  })}
                </div>
              </div>

              {/* Right Column: Fail / Reshoot / Rejected */}
              <div>
                <p className="font-sans text-2xl font-bold text-white tabular-nums">
                  {issueRate}
                </p>
                <p className="mt-0.5 text-[11px] text-zinc-400">
                  {t('dashboard.issueRateLabel', 'Reshoot & Fail')}
                </p>
                <div className="mt-3 space-y-1.5">
                  {Array.from({ length: barSlots }).map((_, idx) => {
                    const slotIndexFromBottom = barSlots - 1 - idx;
                    const active = slotIndexFromBottom < filledRedBars;
                    return (
                      <div
                        key={idx}
                        className={cn(
                          'h-2.5 w-full rounded-sm transition-colors',
                          active ? 'bg-[#e3242c]' : 'bg-white/[0.06]',
                        )}
                      />
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Bottom Insight Box */}
        <div className="flex items-start gap-2.5 rounded-2xl border border-white/[0.06] bg-[#13161e] p-3">
          <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-[#0a0c10] text-zinc-200">
            <Warning className="size-3.5 text-[#e3242c]" weight="fill" />
          </span>
          <p className="text-[11px] leading-relaxed text-zinc-400">
            <strong className="font-semibold text-zinc-200">
              {t('dashboard.qualityNoteTitle', 'Audit telemetry')}:
            </strong>{' '}
            {issueRate > 20
              ? t(
                  'dashboard.qualityAlertHigh',
                  'Reshoot rate is elevated; verify field photo checklists before valuation.',
                )
              : t(
                  'dashboard.qualityAlertHealthy',
                  'Vehicle photo compliance is strong with steady approval velocity.',
                )}
          </p>
        </div>
      </div>
    </div>
  );
}
