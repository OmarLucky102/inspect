import type { RefObject } from 'react';
import { CircleNotch, List, SignOut } from '@phosphor-icons/react';
import { NavLink, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useLogout } from '@/features/auth/use-logout';
import { useWorkspace } from '@/features/workspaces/workspace-context';
import { getCdnAsset } from '@/lib/assets';
import { cn } from '@/lib/cn';
import { prefetchRoute } from '@/lib/route-loaders';
import { TOP_NAV_ITEMS } from './nav';
import { BankWorkspaceDropdown } from './BankWorkspaceDropdown';
import { LanguageToggle } from './LanguageToggle';
import { UserProfileDropdown } from './UserProfileDropdown';

interface AdminHeaderProps {
  onMenu: () => void;
  menuButtonRef?: RefObject<HTMLButtonElement | null>;
  title?: string;
  meta?: string;
}

export function AdminHeader({ onMenu, menuButtonRef }: AdminHeaderProps) {
  const { t } = useTranslation();
  const { user } = useWorkspace();
  const { pathname } = useLocation();
  const logoutMutation = useLogout();

  const isSuperAdmin = user?.role === 'SUPER_ADMIN';
  const isGlobalStaff =
    user?.role === 'SUPER_ADMIN' || user?.role === 'SYSTEM_ADMIN';

  const visibleNavItems = TOP_NAV_ITEMS.filter((item) => {
    if (item.superAdminOnly && !isSuperAdmin) return false;
    if (item.globalStaffOnly && !isGlobalStaff) return false;
    return true;
  });

  const isItemActive = (to: string, end?: boolean) => {
    if (end) return pathname === to;
    return pathname === to || pathname.startsWith(`${to}/`);
  };

  return (
    <header className="sticky top-0 z-30 border-b border-white/[0.07] bg-[#07080c] pt-safe">
      <div className="mx-auto flex h-16 w-full max-w-[1400px] items-center justify-between gap-3 px-4 sm:px-6">
        {/* Left: Brand Lockup (Logo + EuroInspect 360) */}
        <div className="flex min-w-0 items-center gap-2.5">
          <button
            ref={menuButtonRef}
            type="button"
            onClick={onMenu}
            aria-label={t('nav.openNavigation', 'Open navigation')}
            className="flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-white/[0.08] bg-[#0f1117] text-zinc-300 transition-colors outline-none hover:border-white/20 hover:text-white focus-visible:ring-2 focus-visible:ring-[#e3242c] lg:hidden"
          >
            <List className="size-5" aria-hidden />
          </button>

          <NavLink
            to="/"
            className="flex items-center gap-2.5 rounded-xl py-1 outline-none focus-visible:ring-2 focus-visible:ring-[#e3242c]"
          >
            <div className="flex h-8 items-center justify-center rounded-lg bg-[#ffffff] px-2 py-1 shadow-xs">
              <img
                src={getCdnAsset('logo.webp')}
                alt="EuroInspect 360"
                className="h-5 w-auto max-w-[92px] object-contain"
                onError={(e) => {
                  e.currentTarget.style.display = 'none';
                }}
              />
            </div>
            <div className="hidden min-w-0 sm:block leading-tight">
              <div className="flex items-center gap-1.5">
                <span className="text-sm font-bold tracking-tight text-white">
                  EuroInspect
                </span>
                <span className="rounded bg-[#e3242c] px-1.5 py-0.5 font-mono text-[9px] font-bold text-white">
                  360
                </span>
              </div>
            </div>
          </NavLink>
        </div>

        {/* Center: Floating Pill Nav Dock (Insighta style) */}
        <nav
          aria-label="Primary navigation"
          className="hidden lg:flex items-center gap-0.5 rounded-full border border-white/[0.08] bg-[#0e1016] p-1"
        >
          {visibleNavItems.map((item) => {
            const active = isItemActive(item.to, item.end);
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onMouseEnter={() => prefetchRoute(item.to)}
                onFocus={() => prefetchRoute(item.to)}
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs transition-all duration-150 outline-none focus-visible:ring-2 focus-visible:ring-[#e3242c]',
                  active
                    ? 'bg-[#ffffff] font-semibold text-[#07080c] shadow-xs'
                    : 'font-medium text-zinc-400 hover:bg-white/[0.05] hover:text-white',
                )}
              >
                <Icon
                  className={cn(
                    'size-3.5 shrink-0',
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

        {/* Right: Workspace, Language, Profile & Sign Out */}
        <div className="flex shrink-0 items-center gap-2">
          <BankWorkspaceDropdown />

          <div className="hidden items-center md:flex">
            <LanguageToggle className="border-white/[0.08] bg-[#0e1016] hover:border-white/20" />
          </div>

          <UserProfileDropdown />

          <button
            type="button"
            onClick={() => logoutMutation.mutate()}
            disabled={logoutMutation.isPending}
            title={t('common.signOut', 'Sign out')}
            aria-label={t('common.signOut', 'Sign out')}
            className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full border border-white/[0.09] bg-[#0e1016] px-3 text-xs font-medium text-zinc-300 transition-colors outline-none hover:border-white/20 hover:bg-[#161923] hover:text-white focus-visible:ring-2 focus-visible:ring-[#e3242c] disabled:opacity-50"
          >
            {logoutMutation.isPending ? (
              <CircleNotch className="size-3.5 animate-spin" aria-hidden />
            ) : (
              <SignOut className="size-3.5" aria-hidden />
            )}
            <span className="hidden xl:inline">
              {t('common.signOut', 'Sign out')}
            </span>
          </button>
        </div>
      </div>
    </header>
  );
}
