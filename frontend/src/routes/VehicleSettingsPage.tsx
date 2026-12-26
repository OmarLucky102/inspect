import { lazy, Suspense } from 'react';
import { useTranslation } from 'react-i18next';
import { NavLink, useParams } from 'react-router-dom';
import {
  ShieldCheck,
  Car,
  Palette,
  SlidersHorizontal,
  Shapes,
  Sun,
} from '@phosphor-icons/react';
import { cn } from '@/lib/cn';
import { useWorkspace } from '@/features/workspaces/workspace-context';
import { ErrorView } from '@/components/errors/ErrorView';
import { PageHeader } from '@/components/layout/PageHeader';
import { Skeleton } from '@/components/ui/skeleton';
import { VehicleSettingsOverview } from '@/features/vehicle-settings/components/VehicleSettingsOverview';

const BrandManagementTab = lazy(() =>
  import('@/features/vehicle-settings/components/BrandManagementTab').then((m) => ({
    default: m.BrandManagementTab,
  })),
);
const ColorManagementTab = lazy(() =>
  import('@/features/vehicle-settings/components/ColorManagementTab').then((m) => ({
    default: m.ColorManagementTab,
  })),
);
const TrimManagementTab = lazy(() =>
  import('@/features/vehicle-settings/components/TrimManagementTab').then((m) => ({
    default: m.TrimManagementTab,
  })),
);
const CategoryManagementTab = lazy(() =>
  import('@/features/vehicle-settings/components/CategoryManagementTab').then((m) => ({
    default: m.CategoryManagementTab,
  })),
);
const SunroofManagementTab = lazy(() =>
  import('@/features/vehicle-settings/components/SunroofManagementTab').then((m) => ({
    default: m.SunroofManagementTab,
  })),
);

type VehicleSettingsSection =
  | 'makes'
  | 'trims'
  | 'categories'
  | 'sunroofs'
  | 'colors';

const VALID_SECTIONS: ReadonlySet<string> = new Set<VehicleSettingsSection>([
  'makes',
  'trims',
  'categories',
  'sunroofs',
  'colors',
]);

export function VehicleSettingsPage() {
  const { t } = useTranslation();
  const { user } = useWorkspace();
  const { tab } = useParams<{ tab?: string }>();

  // Strict role check: Superadmin only
  if (user?.role !== 'SUPER_ADMIN') {
    return (
      <div className="py-12">
        <ErrorView
          status={403}
          title={t('errors.forbiddenTitle', 'Access Restricted')}
          message={
            t(
              'vehicleSettings.restricted',
              'Vehicle and lookup management is restricted to Superadmin accounts only.',
            )
          }
          backUrl="/"
          backLabel={t('errors.backToDashboard', 'Back to Dashboard')}
        />
      </div>
    );
  }

  const activeSection: VehicleSettingsSection =
    tab && VALID_SECTIONS.has(tab)
      ? (tab as VehicleSettingsSection)
      : 'makes';

  const sectionMeta: Record<
    VehicleSettingsSection,
    { label: string; icon: typeof Car }
  > = {
    makes: {
      label: t('vehicleSettings.makesAndModels', 'Makes & Models'),
      icon: Car,
    },
    trims: {
      label: t('vehicleSettings.trims', 'Vehicle Trims'),
      icon: SlidersHorizontal,
    },
    categories: {
      label: t('vehicleSettings.categories', 'Categories'),
      icon: Shapes,
    },
    sunroofs: {
      label: t('vehicleSettings.sunroofs', 'Sunroof Specs'),
      icon: Sun,
    },
    colors: {
      label: t('vehicleSettings.colorPalette', 'Color Palette'),
      icon: Palette,
    },
  };

  const CurrentIcon = sectionMeta[activeSection].icon;

  return (
    <div className="space-y-6">
      <PageHeader
        kicker={t('vehicleSettings.superadminBadge', 'Superadmin Settings')}
        kickerIcon={ShieldCheck}
        badges={
          <>
            <span className="inline-flex items-center gap-1 rounded bg-accent/10 px-1.5 py-0.5 text-[10px] font-mono font-medium text-accent">
              SUPER_ADMIN
            </span>
            <span className="inline-flex items-center gap-1 rounded bg-paper border border-hairline px-2 py-0.5 text-[10px] font-mono font-medium text-ink-soft">
              <CurrentIcon className="size-3 text-accent" aria-hidden />
              {sectionMeta[activeSection].label}
            </span>
          </>
        }
        title={sectionMeta[activeSection].label}
        subtitle={t(
          'vehicleSettings.subtitle',
          'Manage car makes (brands), models, trims (الفئات), categories (فئات الهيكل), sunroof specifications (فتحة السقف), and colors.',
        )}
      />

      {/* Section Tab Switcher */}
      <div className="flex flex-wrap items-center gap-1.5 rounded-2xl border border-white/[0.08] bg-[#0d0f14] p-1.5">
        {(Object.keys(sectionMeta) as VehicleSettingsSection[]).map((key) => {
          const meta = sectionMeta[key];
          const Icon = meta.icon;
          const isCurrent = activeSection === key;
          return (
            <NavLink
              key={key}
              to={`/vehicle-settings/${key}`}
              className={cn(
                'inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs transition-colors',
                isCurrent
                  ? 'bg-[#ffffff] font-semibold text-[#07080c]'
                  : 'font-medium text-zinc-400 hover:bg-white/[0.05] hover:text-white',
              )}
            >
              <Icon
                className={cn('size-3.5', isCurrent ? 'text-[#e3242c]' : 'text-zinc-400')}
                weight={isCurrent ? 'fill' : 'regular'}
              />
              <span>{meta.label}</span>
            </NavLink>
          );
        })}
      </div>

      {/* Overview Stats */}
      <VehicleSettingsOverview />

      {/* Active Section Content */}
      <Suspense
        fallback={
          <div className="rounded-2xl border border-white/[0.08] bg-[#0d0f14] p-6 space-y-4">
            <Skeleton className="h-6 w-48" />
            <Skeleton className="h-44 w-full rounded-xl" />
          </div>
        }
      >
        {activeSection === 'makes' && <BrandManagementTab />}
        {activeSection === 'trims' && <TrimManagementTab />}
        {activeSection === 'categories' && <CategoryManagementTab />}
        {activeSection === 'sunroofs' && <SunroofManagementTab />}
        {activeSection === 'colors' && <ColorManagementTab />}
      </Suspense>
    </div>
  );
}
