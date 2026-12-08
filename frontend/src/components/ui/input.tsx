import type { InputHTMLAttributes } from 'react'
import { cn } from '@/lib/cn'

export type InputProps = InputHTMLAttributes<HTMLInputElement>

/**
 * Text input primitive (package-composed, not from scratch):
 * accessible focus ring, error state via aria-invalid, mono-safe sizing.
 */
export function Input({ className, type = 'text', ...props }: InputProps) {
  return (
    <input
      type={type}
      className={cn(
        'h-11 w-full rounded-xl border border-white/[0.09] bg-[#13161e] px-3.5 text-[15px] text-ink shadow-[inset_0_1px_2px_rgba(0,0,0,0.35)] transition-colors outline-none placeholder:text-ink-mute/70 hover:border-white/20 focus:border-[#e3242c] focus:bg-[#161923] focus:ring-2 focus:ring-[#e3242c]/25 aria-invalid:border-red-500/70 aria-invalid:focus:border-red-500 aria-invalid:focus:ring-red-500/20 disabled:cursor-not-allowed disabled:bg-paper disabled:opacity-60',
        className,
      )}
      {...props}
    />
  )
}
