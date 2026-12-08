import { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { X } from '@phosphor-icons/react';
import { useWorkspace } from '@/features/workspaces/workspace-context';
import { getCdnAsset } from '@/lib/assets';
import { cn } from '@/lib/cn';
import { AdminHeader } from './AdminHeader';
import { LanguageSelector } from './LanguageToggle';
import { TOP_NAV_ITEMS } from './nav';

/** Protected shell: clean matte top-bar navigation + mobile drawer + routed content. */
export function AdminLayout() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { user } = useWorkspace();
  const { pathname } = useLocation();
  const { t } = useTranslation();

  const isSuperAdmin = user?.role === 'SUPER_ADMIN';
  const isGlobalStaff =
    user?.role === 'SUPER_ADMIN' || user?.role === 'SYSTEM_ADMIN';

  const visibleNavItems = TOP_NAV_ITEMS.filter((item) => {
    if (item.superAdminOnly && !isSuperAdmin) return false;
    if (item.globalStaffOnly && !isGlobalStaff) return false;
    return true;
  });

  useEffect(() => {
    if (!mobileOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [mobileOpen]);

  return (
    <div className="min-h-[100dvh] bg-[#050608] text-slate-100 flex flex-col">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:start-3 focus:z-[200] focus:rounded-xl focus:bg-[#e3242c] focus:px-4 focus:py-2 focus:text-xs focus:font-semibold focus:text-white focus:shadow-lg"
      >
        {t('common.skipToContent', 'Skip to main content')}
      </a>

      <AdminHeader onMenu={() => setMobileOpen(true)} />

      {/* Mobile Navigation Drawer */}
      <div
        className={cn(
          'fixed inset-0 z-50 lg:hidden',
          mobileOpen ? 'pointer-events-auto' : 'pointer-events-none',
        )}
        aria-hidden={!mobileOpen}
      >
        <div
          onClick={() => setMobileOpen(false)}
          className={cn(
            'absolute inset-0 bg-black/75 transition-opacity duration-200',
            mobileOpen ? 'opacity-100' : 'opacity-0',
          )}
        />
        <aside
          className={cn(
            'absolute top-0 start-0 flex h-full w-[min(290px,85vw)] flex-col border-e border-white/[0.08] bg-[#0b0d12] pt-safe pb-safe transition-transform duration-200',
            mobileOpen
              ? 'translate-x-0'
              : '-translate-x-full rtl:translate-x-full',
          )}
          role="dialog"
          aria-label="Admin navigation"
        >
          <div className="flex h-16 items-center justify-between border-b border-white/[0.08] px-4">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 items-center justify-center rounded-lg bg-white px-2 py-1">
                <img
                  src={getCdnAsset('logo.webp')}
                  alt="EuroInspect 360"
                  className="h-5 w-auto max-w-[90px] object-contain"
                />
              </div>
              <span className="text-xs font-bold tracking-wider text-white">
                EUROINSPECT 360
              </span>
            </div>
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              aria-label="Close navigation"
              className="flex size-9 cursor-pointer items-center justify-center rounded-xl text-zinc-400 hover:bg-white/[0.06] hover:text-white"
            >
              <X className="size-4" aria-hidden />
            </button>
          </div>

          <nav className="flex-1 overflow-y-auto p-3 space-y-1">
            {visibleNavItems.map((item) => {
              const Icon = item.icon;
              const active = item.end
                ? pathname === item.to
                : pathname === item.to || pathname.startsWith(`${item.to}/`);
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  onClick={() => setMobileOpen(false)}
                  className={cn(
                    'flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors',
                    active
                      ? 'bg-white font-semibold text-[#07080c]'
                      : 'text-zinc-400 hover:bg-white/[0.05] hover:text-white',
                  )}
                >
                  <Icon
                    className={cn(
                      'size-4 shrink-0',
                      active ? 'text-[#e3242c]' : 'text-zinc-400',
                    )}
                    weight={active ? 'fill' : 'regular'}
                    aria-hidden
                  />
                  <span>{t(item.labelKey, item.label)}</span>
                </NavLink>
              );
            })}
          </nav>

          <div className="border-t border-white/[0.08] p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-medium text-zinc-400">
                {t('common.language', 'Language')}
              </span>
              <LanguageSelector variant="segmented" />
            </div>
          </div>
        </aside>
      </div>

      <main
        id="main-content"
        className="w-full flex-1 px-4 py-5 pb-[calc(1.5rem+env(safe-area-inset-bottom))] sm:px-6 sm:py-6"
      >
        <div className="mx-auto w-full max-w-[1400px]">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
