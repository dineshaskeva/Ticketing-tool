import { lazy, Suspense } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { MotionConfig } from 'framer-motion'
import { AppLayout } from '@/components/layout/AppLayout'
import { CustomerLayout } from '@/components/layout/CustomerLayout'
import { ErrorBoundary } from '@/components/layout/ErrorBoundary'
import { SkeletonCard, SkeletonTable, ToastContainer } from '@/components/ui'
import { ProtectedRoute } from '@/routes/ProtectedRoute'
import { ROLE_HOME_ROUTES } from '@/services/permissions'
import { useAuthStore } from '@/store/authStore'

const LoginPage = lazy(() => import('@/pages/auth/LoginPage'))
const NotFoundPage = lazy(() => import('@/pages/common/NotFoundPage'))

// Customer pages
const MyTicketsPage = lazy(() => import('@/pages/customer/MyTicketsPage'))
const RaiseTicketPage = lazy(() => import('@/pages/customer/RaiseTicketPage'))
const TrackTicketPage = lazy(() => import('@/pages/customer/TrackTicketPage'))
const FeedbackPage = lazy(() => import('@/pages/customer/FeedbackPage'))

// Admin pages
const AdminDashboardPage = lazy(() => import('@/pages/admin/AdminDashboardPage'))
const AdminTeamPage = lazy(() => import('@/pages/admin/AdminTeamPage'))
const AdminCustomersPage = lazy(() => import('@/pages/admin/AdminCustomersPage'))
const AdminTicketsPage = lazy(() => import('@/pages/admin/AdminTicketsPage'))
const CompanyFinancePage = lazy(() => import('@/pages/admin/CompanyFinancePage'))
const JiraSettingsPage = lazy(() => import('@/pages/admin/JiraSettingsPage'))
const TicketSettingsPage = lazy(() => import('@/pages/admin/TicketSettingsPage'))
const SubscriptionPage = lazy(() => import('@/pages/admin/SubscriptionPage'))
const HelpCenterPage = lazy(() => import('@/pages/admin/HelpCenterPage'))
const AuditLogPage = lazy(() => import('@/pages/admin/AuditLogPage'))

// Manager / TL pages
const ManagerDashboardPage = lazy(() => import('@/pages/manager/ManagerDashboardPage'))
const TicketQueuePage = lazy(() => import('@/pages/manager/TicketQueuePage'))
const KanbanPage = lazy(() => import('@/pages/manager/KanbanPage'))
const ApprovalsPage = lazy(() => import('@/pages/manager/ApprovalsPage'))
const ReportsPage = lazy(() => import('@/pages/manager/ReportsPage'))

// Agent pages
const AgentTicketsPage = lazy(() => import('@/pages/agent/AgentTicketsPage'))
const CannedRepliesPage = lazy(() => import('@/pages/agent/CannedRepliesPage'))

// Superadmin pages
const SuperadminDashboardPage = lazy(() => import('@/pages/superadmin/SuperadminDashboardPage'))
const CompaniesPage = lazy(() => import('@/pages/superadmin/CompaniesPage'))
const ManageAdminsPage = lazy(() => import('@/pages/superadmin/ManageAdminsPage'))
const LeadsPage = lazy(() => import('@/pages/superadmin/LeadsPage'))
const PlatformFinancePage = lazy(() => import('@/pages/superadmin/PlatformFinancePage'))
const AccessControlPage = lazy(() => import('@/pages/superadmin/AccessControlPage'))

function PageFallback() {
  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <SkeletonCard />
        <SkeletonCard />
        <SkeletonCard />
      </div>
      <SkeletonTable rows={4} cols={4} />
    </div>
  )
}

function RootRedirect() {
  const currentUser = useAuthStore((s) => s.currentUser)
  if (!currentUser) return <Navigate to="/login" replace />
  return <Navigate to={ROLE_HOME_ROUTES[currentUser.role] || '/login'} replace />
}

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <ErrorBoundary>
        <BrowserRouter>
          <ToastContainer />
          <Suspense fallback={<PageFallback />}>
            <Routes>
              <Route path="/" element={<RootRedirect />} />
              <Route path="/login" element={<LoginPage />} />

            {/* Customer Portal */}
            <Route
              element={
                <ProtectedRoute allow={['customer']}>
                  <CustomerLayout />
                </ProtectedRoute>
              }
            >
              <Route path="/customer" element={<MyTicketsPage />} />
              <Route path="/customer/raise" element={<RaiseTicketPage />} />
              <Route path="/customer/feedback" element={<FeedbackPage />} />
              <Route path="/track" element={<TrackTicketPage />} />
              <Route path="/track/:id" element={<TrackTicketPage />} />
            </Route>

            {/* Company Admin */}
            <Route
              path="/admin"
              element={
                <ProtectedRoute allow={['admin']}>
                  <AppLayout />
                </ProtectedRoute>
              }
            >
              <Route index element={<AdminDashboardPage />} />
              <Route path="team" element={<AdminTeamPage />} />
              <Route
                path="customers"
                element={
                  <ProtectedRoute allow={['admin']} permission="user.manageCustomers">
                    <AdminCustomersPage />
                  </ProtectedRoute>
                }
              />
              <Route path="tickets" element={<AdminTicketsPage />} />
              <Route
                path="finance"
                element={
                  <ProtectedRoute allow={['admin']} permission="finance.company">
                    <CompanyFinancePage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="jira"
                element={
                  <ProtectedRoute allow={['admin']} permission="jira.configure">
                    <JiraSettingsPage />
                  </ProtectedRoute>
                }
              />
              <Route path="settings" element={<TicketSettingsPage />} />
              <Route path="subscription" element={<SubscriptionPage />} />
              <Route path="help" element={<HelpCenterPage />} />
              <Route
                path="audit"
                element={
                  <ProtectedRoute allow={['admin']} permission="audit.view">
                    <AuditLogPage />
                  </ProtectedRoute>
                }
              />
            </Route>

            {/* Manager & Team Lead */}
            <Route
              path="/manager"
              element={
                <ProtectedRoute allow={['manager', 'tl']}>
                  <AppLayout />
                </ProtectedRoute>
              }
            >
              <Route index element={<ManagerDashboardPage />} />
              <Route path="queue" element={<TicketQueuePage />} />
              <Route path="kanban" element={<KanbanPage />} />
              <Route path="approvals" element={<ApprovalsPage />} />
              <Route path="team" element={<AdminTeamPage />} />
              <Route
                path="customers"
                element={
                  <ProtectedRoute allow={['manager', 'tl']} permission="user.manageCustomers">
                    <AdminCustomersPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="reports"
                element={
                  <ProtectedRoute allow={['manager', 'tl']} permission="reports.view">
                    <ReportsPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="jira"
                element={
                  <ProtectedRoute allow={['manager', 'tl']} permission="jira.configure">
                    <JiraSettingsPage />
                  </ProtectedRoute>
                }
              />
              <Route path="settings" element={<TicketSettingsPage />} />
              <Route
                path="audit"
                element={
                  <ProtectedRoute allow={['manager', 'tl']} permission="audit.view">
                    <AuditLogPage />
                  </ProtectedRoute>
                }
              />
            </Route>

            {/* Support Agent */}
            <Route
              path="/agent"
              element={
                <ProtectedRoute allow={['agent']}>
                  <AppLayout />
                </ProtectedRoute>
              }
            >
              <Route index element={<AgentTicketsPage />} />
              <Route path="kanban" element={<KanbanPage />} />
              <Route path="canned" element={<CannedRepliesPage />} />
            </Route>

            {/* Superadmin */}
            <Route
              path="/superadmin"
              element={
                <ProtectedRoute allow={['superadmin']}>
                  <AppLayout />
                </ProtectedRoute>
              }
            >
              <Route index element={<SuperadminDashboardPage />} />
              <Route path="companies" element={<CompaniesPage />} />
              <Route path="admins" element={<ManageAdminsPage />} />
              <Route path="leads" element={<LeadsPage />} />
              <Route path="finance" element={<PlatformFinancePage />} />
              <Route path="access" element={<AccessControlPage />} />
            </Route>

            <Route path="*" element={<NotFoundPage />} />
            </Routes>
          </Suspense>
        </BrowserRouter>
      </ErrorBoundary>
    </MotionConfig>
  )
}
