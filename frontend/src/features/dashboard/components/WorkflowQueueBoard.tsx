import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router-dom'
import { ArrowUpRight, Kanban } from '@phosphor-icons/react'
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { cn } from '@/lib/cn'
import type { InspectionAnalyticsData } from '@/features/inspection-requests/api'

interface WorkflowQueueBoardProps {
  statusBreakdown?: InspectionAnalyticsData['statusBreakdown']
  overview?: InspectionAnalyticsData['overview']
  isLoading: boolean
}

type QueueView = 'all' | 'active' | 'closed'

const ACTIVE_STATUSES = new Set([
  'PENDING',
  'PENDING_ASSIGNMENT',
  'ASSIGNED',
  'IN_PROGRESS',
  'UNDER_REVIEW',
  'COMPLETED',
])

const CLOSED_STATUSES = new Set(['APPROVED', 'REJECTED', 'CANCELLED', 'DRAFT'])

export function WorkflowQueueBoard({
  statusBreakdown,
  overview,
  isLoading,
}: WorkflowQueueBoardProps) {
  const { t, i18n } = useTranslation()
  const isArabic = i18n.language?.startsWith('ar')
  const navigate = useNavigate()
  const [queueView, setQueueView] = useState<QueueView>('all')

  const rows = useMemo(() => {
    if (!statusBreakdown) return []
    return statusBreakdown
      .map((item) => ({
        ...item,
        displayLabel: t(`statuses.${item.status.toLowerCase()}`, item.label),
      }))
      .sort((a, b) => b.count - a.count)
  }, [statusBreakdown, t])

  const filteredRows = useMemo(() => {
    const nonZero = rows.filter((r) => r.count > 0)
    if (queueView === 'active') {
      return nonZero.filter((r) => ACTIVE_STATUSES.has(r.status))
    }
    if (queueView === 'closed') {
      return nonZero.filter((r) => CLOSED_STATUSES.has(r.status))
    }
    return nonZero
  }, [rows, queueView])

  const summary = useMemo(() => {
    const total = rows.reduce((sum, r) => sum + r.count, 0)
    const activeCount = rows
      .filter((r) => ACTIVE_STATUSES.has(r.status))
      .reduce((sum, r) => sum + r.count, 0)
    const approvedCount = rows.find((r) => r.status === 'APPROVED')?.count ?? 0
    const rejectedOrCancelledCount = rows
      .filter((r) => r.status === 'REJECTED' || r.status === 'CANCELLED')
      .reduce((sum, r) => sum + r.count, 0)
    const finalizedCount = approvedCount + rejectedOrCancelledCount

    const activePct = total > 0 ? Math.round((activeCount / total) * 100) : 0
    const approvedPct = total > 0 ? (approvedCount / total) * 100 : 0
    const activeBarPct = total > 0 ? (activeCount / total) * 100 : 0
    const closedOtherPct = total > 0 ? (rejectedOrCancelledCount / total) * 100 : 0

    return {
      total,
      activeCount,
      finalizedCount,
      activePct,
      approvedBarPct: approvedPct,
      activeBarPct,
      closedOtherPct,
      approvalRate: overview?.approvalRate ?? 0,
      avgTurnaround: overview?.averageTurnaroundDays ?? 0,
      avgValuation: overview?.averageValuation ?? 0,
    }
  }, [rows, overview])

  const maxVisibleCount = useMemo(
    () => Math.max(1, ...filteredRows.map((r) => r.count)),
    [filteredRows],
  )

  const formatCompactValuation = (val: number) => {
    if (val >= 1_000_000) return `${(val / 1_000_000).toFixed(1)}M`
    if (val >= 1_000) return `${Math.round(val / 1_000)}K`
    return val.toLocaleString('en-US')
  }

  return (
    <Card variant="glass" className="flex flex-col justify-between overflow-hidden">
      <CardHeader className="flex flex-col gap-3 border-b border-hairline/70 pb-4">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-start gap-2.5 min-w-0">
            <span className="flex size-8 shrink-0 items-center justify-center rounded-xl border border-emerald-500/20 bg-emerald-500/12 text-emerald-600 dark:text-emerald-400">
              <Kanban className="size-4" weight="duotone" />
            </span>
            <div className="min-w-0">
              <CardTitle>
                {t('dashboard.chartStatusBreakdown', 'Workflow Queue & Outcomes')}
              </CardTitle>
              <CardDescription>
                {t(
                  'dashboard.chartStatusSubtitle',
                  'Active backlog vs. finalized decisions & stage volume',
                )}
              </CardDescription>
            </div>
          </div>

          <CardAction className="shrink-0">
            <div
              role="group"
              aria-label={t('dashboard.queueViewFilter', 'Queue filter')}
              className="glass-subtle inline-flex items-center rounded-xl p-0.5 text-[11px] font-medium"
            >
              {(
                [
                  { key: 'all', label: t('dashboard.queueAll', 'All') },
                  { key: 'active', label: t('dashboard.queueActive', 'Active') },
                  { key: 'closed', label: t('dashboard.queueClosed', 'Closed') },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setQueueView(tab.key)}
                  aria-pressed={queueView === tab.key}
                  className={cn(
                    'cursor-pointer rounded-lg px-2 py-1 transition-all',
                    queueView === tab.key
                      ? 'bg-white dark:bg-white/15 font-semibold text-ink shadow-2xs'
                      : 'text-ink-mute hover:text-ink',
                  )}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </CardAction>
        </div>

        {/* Executive Linear Ratio Strip */}
        {!isLoading && (
          <div className="space-y-2 pt-1">
            <div className="grid grid-cols-2 gap-2">
              <div className="glass-subtle rounded-xl px-3 py-2">
                <div className="flex items-center justify-between text-[10px] font-medium text-ink-mute">
                  <span>{t('dashboard.activeBacklog', 'Active Queue')}</span>
                  <span className="font-mono font-semibold text-sky-600 dark:text-sky-400">
                    {summary.activePct}%
                  </span>
                </div>
                <p className="mt-0.5 font-mono text-lg font-extrabold text-ink tabular-nums">
                  {summary.activeCount.toLocaleString('en-US')}
                </p>
              </div>

              <div className="glass-subtle rounded-xl px-3 py-2">
                <div className="flex items-center justify-between text-[10px] font-medium text-ink-mute">
                  <span>{t('dashboard.finalizedOutcomes', 'Finalized')}</span>
                  <span className="font-mono font-semibold text-emerald-600 dark:text-emerald-400">
                    {summary.approvalRate}% {t('dashboard.approvedShort', 'OK')}
                  </span>
                </div>
                <p className="mt-0.5 font-mono text-lg font-extrabold text-ink tabular-nums">
                  {summary.finalizedCount.toLocaleString('en-US')}
                </p>
              </div>
            </div>

            <div
              aria-hidden
              className="flex h-2 w-full overflow-hidden rounded-full bg-ink/[0.06] dark:bg-white/[0.08]"
            >
              {summary.activeBarPct > 0 && (
                <div
                  className="h-full bg-sky-500 transition-all duration-500"
                  style={{ width: `${summary.activeBarPct}%` }}
                />
              )}
              {summary.approvedBarPct > 0 && (
                <div
                  className="h-full bg-emerald-500 transition-all duration-500"
                  style={{ width: `${summary.approvedBarPct}%` }}
                />
              )}
              {summary.closedOtherPct > 0 && (
                <div
                  className="h-full bg-rose-500/85 transition-all duration-500"
                  style={{ width: `${summary.closedOtherPct}%` }}
                />
              )}
            </div>
          </div>
        )}
      </CardHeader>

      <CardContent className="flex flex-1 flex-col justify-between gap-4 pt-4">
        {isLoading ? (
          <div className="space-y-3">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="space-y-1.5">
                <div className="flex justify-between">
                  <Skeleton className="h-3.5 w-28" />
                  <Skeleton className="h-3.5 w-14" />
                </div>
                <Skeleton className="h-2 w-full rounded-full" />
              </div>
            ))}
          </div>
        ) : filteredRows.length > 0 ? (
          <div className="space-y-2.5">
            {filteredRows.map((item) => {
              const widthPct = Math.max(
                6,
                Math.round((item.count / maxVisibleCount) * 100),
              )
              return (
                <button
                  key={item.status}
                  type="button"
                  onClick={() => navigate('/requests')}
                  className="group block w-full cursor-pointer rounded-xl px-2 py-1.5 text-start transition-colors hover:bg-paper/65 dark:hover:bg-white/[0.05]"
                >
                  <div className="mb-1.5 flex items-center justify-between gap-2 text-xs">
                    <div className="flex min-w-0 items-center gap-2">
                      <span
                        className="size-2 shrink-0 rounded-full"
                        style={{ backgroundColor: item.color }}
                      />
                      <span className="truncate font-medium text-ink-soft group-hover:text-ink">
                        {item.displayLabel}
                      </span>
                    </div>

                    <div className="flex shrink-0 items-center gap-2 font-mono tabular-nums">
                      <span className="font-bold text-ink">
                        {item.count.toLocaleString('en-US')}
                      </span>
                      <span className="w-9 text-end text-[11px] text-ink-mute">
                        {item.percentage}%
                      </span>
                    </div>
                  </div>

                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-ink/[0.06] dark:bg-white/[0.08]">
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{
                        width: `${widthPct}%`,
                        backgroundColor: item.color,
                      }}
                    />
                  </div>
                </button>
              )
            })}
          </div>
        ) : (
          <div className="flex flex-1 flex-col items-center justify-center py-8 text-center text-xs text-ink-mute">
            <Kanban className="mb-1.5 size-8 text-ink-mute/50" />
            {t('dashboard.noRequestsPeriod', 'No inspection requests found')}
          </div>
        )}

        {/* Executive Velocity Footer */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-hairline/70 pt-3 text-[11px]">
          <div className="flex items-center gap-4">
            <div>
              <span className="text-ink-mute">
                {t('dashboard.avgTurnaroundShort', 'Avg Cycle')}:{' '}
              </span>
              <span className="font-mono font-bold text-ink tabular-nums">
                {summary.avgTurnaround} {t('dashboard.kpiDaysUnit', 'days')}
              </span>
            </div>
            {summary.avgValuation > 0 && (
              <div>
                <span className="text-ink-mute">
                  {t('dashboard.avgValueShort', 'Avg Val')}:{' '}
                </span>
                <span className="font-mono font-bold text-ink tabular-nums">
                  {formatCompactValuation(summary.avgValuation)}{' '}
                  {isArabic ? 'ج.م' : 'EGP'}
                </span>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => navigate('/requests')}
            className="inline-flex cursor-pointer items-center gap-1 font-semibold text-accent hover:underline"
          >
            <span>{t('dashboard.openQueue', 'Open Queue')}</span>
            <ArrowUpRight className="size-3.5 rtl:scale-x-[-1]" />
          </button>
        </div>
      </CardContent>
    </Card>
  )
}
