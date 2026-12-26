import { Suspense } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import { AdminLayout } from './components/layout/AdminLayout'
import { AppShellSkeleton } from './components/layout/AppShellSkeleton'
import { useAuth } from './features/auth/auth-context'
import { WorkspaceProvider } from './features/workspaces/workspace-context'
import {
  LazyBanksPage,
  LazyChecklistsPage,
  LazyCreateRequestPage,
  LazyDashboardPage,
  LazyErrorPage,
  LazyLoginPage,
  LazyProfilePage,
  LazyReportsPage,
  LazyRepresentativesPage,
  LazyRequestDetailPage,
  LazyRequestsPage,
  LazyUsersPage,
  LazyVehicleSettingsPage,
} from './lib/route-loaders'
import { ProtectedRoute } from './routes/ProtectedRoute'

function LoginRoute() {
  const { status } = useAuth()
  if (status === 'authenticated') return <Navigate to="/" replace />
  return <LazyLoginPage />
}

function StandaloneRouteFallback() {
  return (
    <div className="min-h-[100dvh] bg-[#050608]" role="status" aria-label="Loading page">
      <AppShellSkeleton />
    </div>
  )
}

export default function App() {
  return (
    <Suspense fallback={<StandaloneRouteFallback />}>
      <Routes>
        <Route path="/login" element={<LoginRoute />} />
        <Route path="/400" element={<LazyErrorPage status={400} standalone />} />
        <Route path="/401" element={<LazyErrorPage status={401} standalone />} />
        <Route path="/409" element={<LazyErrorPage status={409} standalone />} />
        <Route path="/422" element={<LazyErrorPage status={422} standalone />} />
        <Route
          element={
            <ProtectedRoute>
              <WorkspaceProvider>
                <AdminLayout />
              </WorkspaceProvider>
            </ProtectedRoute>
          }
        >
          <Route index element={<LazyDashboardPage />} />
          <Route path="requests" element={<LazyRequestsPage />} />
          <Route path="requests/new" element={<LazyCreateRequestPage />} />
          <Route path="requests/:id" element={<LazyRequestDetailPage />} />
          <Route path="representatives" element={<LazyRepresentativesPage />} />
          <Route path="checklists" element={<LazyChecklistsPage />} />
          <Route path="banks" element={<LazyBanksPage />} />
          <Route path="vehicle-settings" element={<Navigate to="/vehicle-settings/makes" replace />} />
          <Route path="vehicle-settings/:tab" element={<LazyVehicleSettingsPage />} />
          <Route path="users" element={<LazyUsersPage />} />
          <Route path="reports" element={<LazyReportsPage />} />
          <Route path="profile" element={<LazyProfilePage />} />
          <Route path="error" element={<LazyErrorPage />} />
          <Route path="*" element={<LazyErrorPage status={404} />} />
        </Route>
        <Route path="*" element={<LazyErrorPage status={404} />} />
      </Routes>
    </Suspense>
  )
}
