import { Navigate, Route, Routes } from 'react-router-dom'
import { AdminLayout } from './components/layout/AdminLayout'
import { useAuth } from './features/auth/auth-context'
import { WorkspaceProvider } from './features/workspaces/workspace-context'
import { BanksPage } from './routes/BanksPage'
import { ChecklistsPage } from './routes/ChecklistsPage'
import { DashboardPage } from './routes/DashboardPage'
import { LoginPage } from './routes/LoginPage'
import { ProtectedRoute } from './routes/ProtectedRoute'
import { RequestsPage } from './routes/RequestsPage'
import { CreateRequestPage } from './routes/CreateRequestPage'
import { RequestDetailPage } from './routes/RequestDetailPage'
import { RepresentativesPage } from './routes/RepresentativesPage'
import { UsersPage } from './routes/UsersPage'
import { VehicleSettingsPage } from './routes/VehicleSettingsPage'
import { ProfilePage } from './routes/ProfilePage'
import { ReportsPage } from './routes/ReportsPage'
import { ErrorPage } from './routes/ErrorPage'

function LoginRoute() {
  const { status } = useAuth()
  if (status === 'authenticated') return <Navigate to="/" replace />
  return <LoginPage />
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginRoute />} />
      <Route path="/400" element={<ErrorPage status={400} standalone />} />
      <Route path="/401" element={<ErrorPage status={401} standalone />} />
      <Route path="/409" element={<ErrorPage status={409} standalone />} />
      <Route path="/422" element={<ErrorPage status={422} standalone />} />
      <Route
        element={
          <ProtectedRoute>
            <WorkspaceProvider>
              <AdminLayout />
            </WorkspaceProvider>
          </ProtectedRoute>
        }
      >
        <Route index element={<DashboardPage />} />
        <Route path="requests" element={<RequestsPage />} />
        <Route path="requests/new" element={<CreateRequestPage />} />
        <Route path="requests/:id" element={<RequestDetailPage />} />
        <Route path="representatives" element={<RepresentativesPage />} />
        <Route path="checklists" element={<ChecklistsPage />} />
        <Route path="banks" element={<BanksPage />} />
        <Route path="vehicle-settings" element={<Navigate to="/vehicle-settings/makes" replace />} />
        <Route path="vehicle-settings/:tab" element={<VehicleSettingsPage />} />
        <Route path="users" element={<UsersPage />} />
        <Route path="reports" element={<ReportsPage />} />
        <Route path="profile" element={<ProfilePage />} />
        <Route path="error" element={<ErrorPage />} />
        <Route path="*" element={<ErrorPage status={404} />} />
      </Route>
      <Route path="*" element={<ErrorPage status={404} />} />
    </Routes>
  )
}
