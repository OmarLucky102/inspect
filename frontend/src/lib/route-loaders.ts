import { lazy } from 'react'

export const routeImporters = {
  '/': () => import('@/routes/DashboardPage'),
  '/requests': () => import('@/routes/RequestsPage'),
  '/requests/new': () => import('@/routes/CreateRequestPage'),
  '/requests/:id': () => import('@/routes/RequestDetailPage'),
  '/representatives': () => import('@/routes/RepresentativesPage'),
  '/checklists': () => import('@/routes/ChecklistsPage'),
  '/banks': () => import('@/routes/BanksPage'),
  '/vehicle-settings': () => import('@/routes/VehicleSettingsPage'),
  '/users': () => import('@/routes/UsersPage'),
  '/reports': () => import('@/routes/ReportsPage'),
  '/profile': () => import('@/routes/ProfilePage'),
  '/login': () => import('@/routes/LoginPage'),
  '/error': () => import('@/routes/ErrorPage'),
} as const

export type RouteLoaderKey = keyof typeof routeImporters

const prefetchedRoutes = new Set<string>()

export function prefetchRoute(to: string): void {
  const key = (to in routeImporters ? to : null) as RouteLoaderKey | null
  if (!key || prefetchedRoutes.has(key)) return
  prefetchedRoutes.add(key)
  void routeImporters[key]()
}

export const LazyLoginPage = lazy(() =>
  routeImporters['/login']().then((m) => ({ default: m.LoginPage })),
)
export const LazyDashboardPage = lazy(() =>
  routeImporters['/']().then((m) => ({ default: m.DashboardPage })),
)
export const LazyRequestsPage = lazy(() =>
  routeImporters['/requests']().then((m) => ({ default: m.RequestsPage })),
)
export const LazyCreateRequestPage = lazy(() =>
  routeImporters['/requests/new']().then((m) => ({
    default: m.CreateRequestPage,
  })),
)
export const LazyRequestDetailPage = lazy(() =>
  routeImporters['/requests/:id']().then((m) => ({
    default: m.RequestDetailPage,
  })),
)
export const LazyRepresentativesPage = lazy(() =>
  routeImporters['/representatives']().then((m) => ({
    default: m.RepresentativesPage,
  })),
)
export const LazyChecklistsPage = lazy(() =>
  routeImporters['/checklists']().then((m) => ({ default: m.ChecklistsPage })),
)
export const LazyBanksPage = lazy(() =>
  routeImporters['/banks']().then((m) => ({ default: m.BanksPage })),
)
export const LazyVehicleSettingsPage = lazy(() =>
  routeImporters['/vehicle-settings']().then((m) => ({
    default: m.VehicleSettingsPage,
  })),
)
export const LazyUsersPage = lazy(() =>
  routeImporters['/users']().then((m) => ({ default: m.UsersPage })),
)
export const LazyReportsPage = lazy(() =>
  routeImporters['/reports']().then((m) => ({ default: m.ReportsPage })),
)
export const LazyProfilePage = lazy(() =>
  routeImporters['/profile']().then((m) => ({ default: m.ProfilePage })),
)
export const LazyErrorPage = lazy(() =>
  routeImporters['/error']().then((m) => ({ default: m.ErrorPage })),
)
