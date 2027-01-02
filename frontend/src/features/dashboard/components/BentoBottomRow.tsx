import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { ArrowUpRight, Car, Sparkle } from '@phosphor-icons/react';
import { CarInspectionSvg } from '@/components/ui/CarInspectionSvg';
import { Skeleton } from '@/components/ui/skeleton';
import type { InspectionAnalyticsData } from '@/features/inspection-requests/api';

interface BentoBottomRowProps {
  analytics?: InspectionAnalyticsData;
  isLoading: boolean;
  isArabic: boolean;
}

const SLICE_COLORS = ['#e3242c', '#f87171', '#b91c1c', '#fb923c', '#52525b'];

const AR_CATEGORY_MAP: Record<string, string> = {
  Sedan: 'سيدان',
  SUV: 'دفع رباعي (SUV)',
  Hatchback: 'هاتشباك',
  Coupe: 'كوبيه',
  Crossover: 'كروس أوفر',
  Truck: 'شاحنة / نقل',
  Van: 'فان',
};

export function BentoBottomRow({
  analytics,
  isLoading,
  isArabic,
}: BentoBottomRowProps) {
  const { t } = useTranslation();
  const navigate = useNavigate();

  const overview = analytics?.overview;
  const passRate = analytics?.checklistPerformance.passRate ?? 0;
  const approvalRate = overview?.approvalRate ?? 0;

  const formattedValuation = useMemo(() => {
    const val = overview?.totalValuation ?? 0;
    if (val >= 1_000_000) return `${(val / 1_000_000).toFixed(1)}M`;
    if (val >= 1_000) return `${Math.round(val / 1_000)}K`;
    return val.toLocaleString('en-US');
  }, [overview?.totalValuation]);

  const categories = useMemo(() => {
    const raw = analytics?.categoryDistribution ?? [];
    const totalCount = Math.max(
      1,
      raw.reduce((sum, c) => sum + c.count, 0),
    );
    return raw.slice(0, 5).map((item, idx) => ({
      name: isArabic ? AR_CATEGORY_MAP[item.name] || item.name : item.name,
      count: item.count,
      pct: Math.round((item.count / totalCount) * 100),
      color: SLICE_COLORS[idx % SLICE_COLORS.length],
    }));
  }, [analytics?.categoryDistribution, isArabic]);

  const totalVehicles = useMemo(
    () => categories.reduce((sum, c) => sum + c.count, 0),
    [categories],
  );

  // Donut Ring math (immutable prefix-sum avoids mutation warnings in React Compiler)
  const donutSegments = useMemo(() => {
    const radius = 58;
    const circumference = 2 * Math.PI * radius;
    const gap = 5;
    return categories.map((cat, idx) => {
      const prevPct = categories
        .slice(0, idx)
        .reduce((sum, item) => sum + item.pct, 0);
      const offsetAcc = (prevPct / 100) * circumference;
      const length = Math.max(0, (cat.pct / 100) * circumference - gap);
      return {
        ...cat,
        strokeDasharray: `${length} ${circumference}`,
        strokeDashoffset: -offsetAcc,
      };
    });
  }, [categories]);

  // Semicircle radial segmented arc (18 ticks like Insighta Quality Score)
  const gaugeSegments = 18;
  const activeGaugeSegments = Math.round((passRate / 100) * gaugeSegments);

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
      {/* 1. Signature EuroInspect Crimson Fleet Insight Card (4 cols) */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#e3242c] via-[#c81e25] to-[#7c1116] p-6 text-white lg:col-span-4 flex flex-col justify-between min-h-[250px]">
        {/* Crisp Vector Car Watermark */}
        <CarInspectionSvg className="pointer-events-none absolute -bottom-2 -end-6 w-64 text-white opacity-20" />

        <div className="relative z-10 space-y-4">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/95 px-3 py-1 text-[11px] font-bold text-[#c12227]">
            <Sparkle className="size-3.5" weight="fill" />
            {t('dashboard.fleetInsightsTag', 'Fleet Insights')}
          </span>

          <p className="text-lg font-medium leading-snug text-white sm:text-[21px]">
            {t('dashboard.fleetInsightsCopyStart', 'Portfolio reached')}{' '}
            <span className="inline-block rounded-full border border-white/60 bg-white/15 px-2.5 py-0.5 font-mono text-base font-bold text-white">
              {formattedValuation} {isArabic ? 'ج.م' : 'EGP'}
            </span>{' '}
            {t(
              'dashboard.fleetInsightsCopyEnd',
              'with {{rate}}% approval velocity across inspected cars.',
              { rate: approvalRate },
            )}
          </p>
        </div>

        {/* Segmented Progress Blocks at Bottom */}
        <div className="relative z-10 mt-6 grid grid-cols-10 gap-1.5">
          {Array.from({ length: 10 }).map((_, idx) => {
            const filled = idx < Math.max(1, Math.round(approvalRate / 10));
            return (
              <div
                key={idx}
                className={
                  filled
                    ? 'h-4 rounded-sm bg-[#ffffff]'
                    : 'h-4 rounded-sm bg-white/25'
                }
              />
            );
          })}
        </div>
      </div>

      {/* 2. Vehicle Category Segmented Donut Card (4 cols) */}
      <div className="rounded-3xl border border-white/[0.08] bg-[#0d0f14] p-5 lg:col-span-4 flex flex-col justify-between">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-sm font-semibold text-white">
            {t('dashboard.chartCategories', 'Vehicle Fleet Segments')}
          </h3>
          <span className="rounded-full border border-white/[0.08] bg-[#141720] px-2.5 py-1 text-[11px] font-medium text-zinc-300">
            {t('dashboard.allCategories', 'All Body Types')}
          </span>
        </div>

        {isLoading ? (
          <div className="my-6 flex items-center gap-6">
            <Skeleton className="size-32 rounded-full" />
            <div className="flex-1 space-y-2.5">
              <Skeleton className="h-3.5 w-full" />
              <Skeleton className="h-3.5 w-4/5" />
              <Skeleton className="h-3.5 w-3/4" />
            </div>
          </div>
        ) : (
          <div className="my-4 flex flex-col items-center gap-5 sm:flex-row">
            {/* Segmented Donut Ring */}
            <div className="relative flex size-36 shrink-0 items-center justify-center">
              <svg viewBox="0 0 144 144" className="size-full -rotate-90">
                <defs>
                  <pattern
                    id="donutHatchPattern"
                    width="6"
                    height="6"
                    patternTransform="rotate(45 0 0)"
                    patternUnits="userSpaceOnUse"
                  >
                    <line
                      x1="0"
                      y1="0"
                      x2="0"
                      y2="6"
                      stroke="rgba(255,255,255,0.1)"
                      strokeWidth="2"
                    />
                  </pattern>
                </defs>
                <circle
                  cx="72"
                  cy="72"
                  r="58"
                  fill="none"
                  stroke="url(#donutHatchPattern)"
                  strokeWidth="16"
                />
                {donutSegments.map((seg) => (
                  <circle
                    key={seg.name}
                    cx="72"
                    cy="72"
                    r="58"
                    fill="none"
                    stroke={seg.color}
                    strokeWidth="16"
                    strokeDasharray={seg.strokeDasharray}
                    strokeDashoffset={seg.strokeDashoffset}
                    strokeLinecap="butt"
                  />
                ))}
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                <span className="font-sans text-2xl font-bold text-white tabular-nums">
                  {totalVehicles}
                </span>
                <span className="text-[11px] text-zinc-400">
                  {t('dashboard.carsLabel', 'Cars')}
                </span>
              </div>
            </div>

            {/* Category Legend */}
            <div className="w-full flex-1 space-y-2">
              {categories.length > 0 ? (
                categories.map((cat) => (
                  <div
                    key={cat.name}
                    className="flex items-center justify-between gap-2 text-xs"
                  >
                    <span className="flex items-center gap-2 text-zinc-300 truncate">
                      <span
                        className="size-2 shrink-0 rounded-full"
                        style={{ backgroundColor: cat.color }}
                      />
                      <span className="truncate">{cat.name}</span>
                    </span>
                    <span className="font-mono font-semibold text-white tabular-nums">
                      {cat.pct}%
                    </span>
                  </div>
                ))
              ) : (
                <p className="text-xs text-zinc-400">
                  {t('dashboard.noCategoriesData', 'No vehicle segments logged yet')}
                </p>
              )}
            </div>
          </div>
        )}

        <div className="flex items-start gap-2.5 rounded-2xl border border-white/[0.06] bg-[#13161e] p-3">
          <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-[#0a0c10] text-zinc-200">
            <Car className="size-3.5 text-[#e3242c]" weight="fill" />
          </span>
          <p className="text-[11px] leading-relaxed text-zinc-400">
            <strong className="font-semibold text-zinc-200">
              {t('dashboard.fleetMixNote', 'Fleet mix')}:
            </strong>{' '}
            {categories[0]
              ? t(
                  'dashboard.fleetTopSegment',
                  '{{segment}} leads volume at {{pct}}% of inspected vehicles.',
                  { segment: categories[0].name, pct: categories[0].pct },
                )
              : t('dashboard.noCategoriesData', 'No vehicle segments logged yet.')}
          </p>
        </div>
      </div>

      {/* 3. Segmented Arc Gauge — Audit Quality Score (4 cols) */}
      <div className="rounded-3xl border border-white/[0.08] bg-[#0d0f14] p-5 lg:col-span-4 flex flex-col justify-between">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-sm font-semibold text-white">
            {t('dashboard.qualityTitle', 'Audit Quality Score')}
          </h3>
          <button
            type="button"
            onClick={() => navigate('/requests')}
            aria-label={`${t('common.view', 'View')} ${t('dashboard.qualityTitle', 'Audit Quality Score')}`}
            className="flex size-8 cursor-pointer items-center justify-center rounded-full border border-white/[0.08] bg-[#141720] text-zinc-400 transition-colors outline-none hover:border-white/25 hover:bg-[#ffffff] hover:text-[#07080c] focus-visible:ring-2 focus-visible:ring-[#e3242c]"
          >
            <ArrowUpRight className="size-3.5 rtl:-rotate-90" aria-hidden="true" />
          </button>
        </div>

        {isLoading ? (
          <div className="my-6 flex justify-center">
            <Skeleton className="h-36 w-56 rounded-t-full" />
          </div>
        ) : (
          <div className="relative my-2 flex flex-col items-center justify-center">
            <svg viewBox="0 0 240 135" className="w-full max-w-[260px]">
              {Array.from({ length: gaugeSegments }).map((_, idx) => {
                // Angle from -180deg (left) to 0deg (right)
                const angleDeg = -180 + (idx / (gaugeSegments - 1)) * 180;
                const rad = (angleDeg * Math.PI) / 180;
                const cx = 120 + Math.cos(rad) * 90;
                const cy = 115 + Math.sin(rad) * 90;
                const isFilled = idx < activeGaugeSegments;
                return (
                  <rect
                    key={idx}
                    x={-5}
                    y={-13}
                    width={10}
                    height={26}
                    rx={3}
                    transform={`translate(${cx}, ${cy}) rotate(${angleDeg + 90})`}
                    fill={isFilled ? '#e3242c' : '#1d212b'}
                  />
                );
              })}
            </svg>
            <div className="-mt-12 text-center">
              <p className="font-sans text-4xl font-bold tracking-tight text-white tabular-nums">
                {passRate}%
              </p>
              <p className="mt-0.5 text-xs text-zinc-400">
                {t('dashboard.firstTimePassRate', 'Checklist Pass Score')}
              </p>
            </div>
          </div>
        )}

        <div className="mt-4 grid grid-cols-3 gap-2 rounded-2xl border border-white/[0.06] bg-[#13161e] p-2.5 text-center">
          <div>
            <p className="text-[10px] font-semibold uppercase text-[#84cc16]">
              {t('dashboard.pass', 'Pass')}
            </p>
            <p className="mt-0.5 font-mono text-sm font-bold text-white tabular-nums">
              {analytics?.checklistPerformance.passCount ?? 0}
            </p>
          </div>
          <div>
            <p className="text-[10px] font-semibold uppercase text-amber-400">
              {t('dashboard.reshoot', 'Reshoot')}
            </p>
            <p className="mt-0.5 font-mono text-sm font-bold text-white tabular-nums">
              {analytics?.checklistPerformance.reshootCount ?? 0}
            </p>
          </div>
          <div>
            <p className="text-[10px] font-semibold uppercase text-[#e3242c]">
              {t('dashboard.fail', 'Fail')}
            </p>
            <p className="mt-0.5 font-mono text-sm font-bold text-white tabular-nums">
              {analytics?.checklistPerformance.failCount ?? 0}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
