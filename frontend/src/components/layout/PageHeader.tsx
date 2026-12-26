import type { ReactNode } from 'react';
import type { Icon } from '@phosphor-icons/react';
import { cn } from '@/lib/cn';

interface PageHeaderProps {
  kicker?: string;
  kickerIcon?: Icon;
  badges?: ReactNode;
  title: string;
  subtitle?: string;
  actions?: ReactNode;
  as?: 'h1' | 'h2';
  className?: string;
}

/**
 * Unified top header card for all admin console routes.
 * Keeps title scale, spacing, and action alignment identical across tabs.
 */
export function PageHeader({
  kicker,
  kickerIcon: KickerIcon,
  badges,
  title,
  subtitle,
  actions,
  as: Heading = 'h1',
  className,
}: PageHeaderProps) {
  return (
    <div
      className={cn(
        'relative overflow-hidden flex flex-col gap-4 rounded-2xl border border-white/[0.08] bg-[#0d0f14] p-5 sm:flex-row sm:items-center sm:justify-between',
        className,
      )}
    >
      <div className="relative min-w-0">
        {(kicker || badges) && (
          <div className="mb-1.5 flex flex-wrap items-center gap-2">
            {kicker && (
              <span className="inline-flex items-center gap-1.5 rounded-lg border border-accent/20 bg-accent/10 px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-accent">
                {KickerIcon && <KickerIcon className="size-3.5 shrink-0" aria-hidden />}
                {kicker}
              </span>
            )}
            {badges}
          </div>
        )}
        <Heading className="text-xl font-bold tracking-tight text-ink sm:text-2xl">
          {title}
        </Heading>
        {subtitle && (
          <p className="mt-0.5 text-xs text-ink-mute leading-relaxed">
            {subtitle}
          </p>
        )}
      </div>

      {actions && (
        <div className="relative flex flex-wrap items-center gap-2.5 shrink-0">
          {actions}
        </div>
      )}
    </div>
  );
}

