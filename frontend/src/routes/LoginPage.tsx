import {
  Bank,
  Car,
  ClipboardText,
  ShieldCheck,
} from '@phosphor-icons/react'
import { useTranslation } from 'react-i18next'
import { LoginForm } from '@/features/auth/components/LoginForm'
import { LanguageToggle } from '@/components/layout/LanguageToggle'
import { CarInspectionSvg } from '@/components/ui/CarInspectionSvg'
import { getCdnAsset } from '@/lib/assets'

export function LoginPage() {
  const { t } = useTranslation()

  const DOSSIER_BADGES = [
    {
      icon: ClipboardText,
      label: t('auth.pipelineBadge', 'Pipeline'),
      desc: t('auth.pipelineBadgeDesc', 'Intake to review'),
    },
    {
      icon: ShieldCheck,
      label: t('auth.calibratedBadge', 'Calibrated'),
      desc: t('auth.calibratedBadgeDesc', 'Role-scoped audit'),
    },
    {
      icon: Bank,
      label: t('auth.bankScopesBadge', 'Bank Scopes'),
      desc: t('auth.bankScopesBadgeDesc', 'Multi-tenant scopes'),
    },
  ]

  return (
    <main className="relative min-h-[100dvh] w-full bg-[#050608] text-white flex flex-col justify-between">
      <div className="mx-auto flex w-full max-w-[1360px] flex-1 flex-col justify-between gap-6 p-4 pb-[calc(1.25rem+env(safe-area-inset-bottom))] pt-[calc(1rem+env(safe-area-inset-top))] sm:px-8 sm:py-6">
        {/* Top Header Bar */}
        <header className="flex shrink-0 items-center justify-between border-b border-white/[0.07] pb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-9 items-center justify-center rounded-xl bg-[#ffffff] px-2.5 py-1 shadow-xs">
              <img
                src={getCdnAsset('logo.webp')}
                alt="EuroInspect 360"
                className="h-6 w-auto max-w-[110px] object-contain"
                onError={(e) => {
                  e.currentTarget.style.display = 'none';
                }}
              />
            </div>
            <div className="leading-tight">
              <div className="flex items-center gap-2">
                <span className="text-sm font-bold tracking-[0.14em] text-white">
                  EUROINSPECT 360
                </span>
                <span className="inline-block size-1.5 rounded-full bg-[#e3242c]" />
              </div>
              <p className="font-mono text-[9px] tracking-[0.22em] text-zinc-400">
                {t('common.adminConsole', 'ADMIN CONSOLE')} · {t('common.euroAssist', 'EURO ASSIST')}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <LanguageToggle className="border-white/[0.08] bg-[#0d0f14] text-white hover:border-white/20" />
            <div className="hidden items-center gap-2 rounded-full border border-white/[0.08] bg-[#0d0f14] px-3.5 py-1.5 lg:flex">
              <span className="size-2 rounded-full bg-[#e3242c]" />
              <span className="font-mono text-[10px] tracking-wider text-zinc-300">
                {t('auth.telemetryNode', 'VEHICLE AUDIT NODE · 360°')}
              </span>
            </div>
          </div>
        </header>

        {/* Central Matte Bento Grid */}
        <div className="my-auto grid w-full items-center gap-8 py-4 lg:grid-cols-12 lg:gap-10">
          {/* Left Column: Headline & Solid Matte Login Card */}
          <div className="flex flex-col justify-center lg:col-span-6 xl:col-span-5">
            <div className="mb-3 inline-flex items-center gap-2 self-start rounded-full border border-[#e3242c]/35 bg-[#e3242c]/12 px-3 py-1 font-mono text-[10px] font-semibold tracking-wider text-red-300">
              <span className="size-1.5 rounded-full bg-[#e3242c]" />
              <span>{t('auth.heroBadge', 'VEHICLE INSPECTION & AUDIT PLATFORM')}</span>
            </div>

            <h1 className="text-2xl font-bold tracking-tight text-white sm:text-3xl xl:text-4xl text-balance leading-tight">
              {t('auth.heroTitle', 'Every inspection, under control.')}
            </h1>
            <p className="mt-2 max-w-[46ch] text-xs sm:text-sm leading-relaxed text-zinc-400">
              {t('auth.heroSubtitle', 'Sign in to triage requests, verify 360° checklist evidence, and keep bank workspaces audit-ready.')}
            </p>

            {/* Matte Obsidian Login Card */}
            <div className="mt-5 rounded-2xl border border-white/[0.09] bg-[#0d0f14] p-5 sm:p-6">
              <div className="mb-4 flex items-center justify-between border-b border-white/[0.08] pb-3">
                <div>
                  <p className="font-mono text-[10px] tracking-[0.22em] text-zinc-400 uppercase">
                    {t('auth.authentication', 'AUTHENTICATION')}
                  </p>
                  <p className="mt-0.5 text-sm sm:text-base font-semibold text-white">
                    {t('auth.signInTitle', 'Sign in to your account')}
                  </p>
                </div>
                <span className="rounded-lg border border-white/[0.08] bg-[#141720] px-2.5 py-1 font-mono text-[10px] font-semibold text-zinc-300">
                  {t('auth.adminOnly', 'ADMIN ONLY')}
                </span>
              </div>

              <LoginForm />
            </div>

            {/* Mini Dossier Strip */}
            <div className="mt-4 grid grid-cols-1 min-[420px]:grid-cols-3 gap-2.5">
              {DOSSIER_BADGES.map((item) => (
                <div
                  key={item.label}
                  className="flex items-center gap-2.5 rounded-xl border border-white/[0.08] bg-[#0d0f14] p-2.5"
                >
                  <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-[#e3242c]/14 text-[#e3242c]">
                    <item.icon className="size-3.5" />
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-[11px] font-semibold text-white leading-tight">
                      {item.label}
                    </p>
                    <p className="truncate text-[10px] text-zinc-400 leading-tight">
                      {item.desc}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Right Column: Clean Matte Automotive Inspection Showcase Bento */}
          <div className="hidden lg:col-span-6 lg:flex xl:col-span-7 flex-col gap-4">
            <div className="rounded-3xl border border-white/[0.08] bg-[#0d0f14] p-7">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <span className="flex size-9 items-center justify-center rounded-xl bg-[#e3242c]/15 text-[#e3242c]">
                    <Car className="size-5" weight="duotone" />
                  </span>
                  <div>
                    <p className="font-mono text-[10px] tracking-[0.2em] text-zinc-400 uppercase">
                      360° COLLATERAL TELEMETRY
                    </p>
                    <h2 className="text-base font-semibold text-white">
                      Standardized Automotive Verification
                    </h2>
                  </div>
                </div>
                <span className="rounded-full bg-[#84cc16]/15 px-3 py-1 font-mono text-[11px] font-semibold text-[#84cc16]">
                  27 Governorates
                </span>
              </div>

              {/* Crisp Car Wireframe Graphic */}
              <div className="my-6 rounded-2xl border border-white/[0.06] bg-[#07080c] px-4 py-6">
                <CarInspectionSvg className="mx-auto h-auto w-full max-w-[480px] text-white" />
              </div>

              {/* 3 Automotive Checkpoints Strip */}
              <div className="grid grid-cols-3 gap-3">
                <div className="rounded-2xl border border-white/[0.07] bg-[#12151d] p-3.5">
                  <p className="font-mono text-[10px] text-zinc-400 uppercase">
                    CHECKPOINT 01
                  </p>
                  <p className="mt-1 text-sm font-semibold text-white">
                    Chassis & VIN
                  </p>
                  <p className="mt-0.5 text-[11px] text-zinc-400">
                    Macro verification & plate match
                  </p>
                </div>
                <div className="rounded-2xl border border-white/[0.07] bg-[#12151d] p-3.5">
                  <p className="font-mono text-[10px] text-zinc-400 uppercase">
                    CHECKPOINT 02
                  </p>
                  <p className="mt-1 text-sm font-semibold text-white">
                    Odometer & Trim
                  </p>
                  <p className="mt-0.5 text-[11px] text-zinc-400">
                    Verified mileage & spec audit
                  </p>
                </div>
                <div className="rounded-2xl border border-white/[0.07] bg-[#12151d] p-3.5">
                  <p className="font-mono text-[10px] text-zinc-400 uppercase">
                    CHECKPOINT 03
                  </p>
                  <p className="mt-1 text-sm font-semibold text-white">
                    Market Valuation
                  </p>
                  <p className="mt-0.5 text-[11px] text-zinc-400">
                    Dual-control EGP certification
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Minimal Footer */}
        <footer className="flex shrink-0 flex-col gap-1 border-t border-white/[0.07] pt-3 text-[11px] text-zinc-400 sm:flex-row sm:items-center sm:justify-between">
          <p>© 2026 EUROINSPECT 360 · EURO ASSIST PARTNER NETWORK</p>
          <div className="flex items-center gap-3 font-mono text-[10px] text-zinc-400">
            <span>AUDIT PROTOCOL V2.4</span>
            <span className="size-1 rounded-full bg-zinc-600" aria-hidden="true" />
            <span>ZERO-TRUST SCOPED</span>
          </div>
        </footer>
      </div>
    </main>
  )
}
