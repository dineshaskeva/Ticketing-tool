import { lazy, Suspense } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { MotionConfig } from 'framer-motion'
import { AppLayout } from '@/components/layout/AppLayout'
import { CustomerLayout } from '@/components/layout/CustomerLayout'
import { ErrorBoundary } from '@/components/layout/ErrorBoundary'
import { SkeletonCard, SkeletonTable, ToastContainer } from '@/components/ui'
import { ProtectedRoute } from '@/routes/ProtectedRoute'
import { normalizeRole, ROLE_HOME_ROUTES } from '@/services/permissions'
import { useAuthStore } from '@/store/authStore'

const LoginPage = lazy(() => import('@/pages/auth/LoginPage'))
const NotFoundPage = lazy(() => import('@/pages/common/NotFoundPage'))
const NotificationsPage = lazy(() => import('@/pages/common/NotificationsPage'))

// Customer Portal (Public / Customer Workspace)
const PublicSupportPortalPage = lazy(() => import('@/pages/portal/PublicSupportPortalPage'))
const CustomerMyTicketsPage = lazy(() => import('@/pages/customer/MyTicketsPage'))
const CustomerAllTicketsPage = lazy(() => import('@/pages/customer/AllTicketsPage'))
const CustomerRaiseTicketPage = lazy(() => import('@/pages/customer/RaiseTicketPage'))
const CustomerTrackTicketPage = lazy(() => import('@/pages/customer/TrackTicketPage'))
const CustomerFeedbackPage = lazy(() => import('@/pages/customer/FeedbackPage'))
const CustomerTicketProfilePage = lazy(() => import('@/pages/customer/TicketProfilePage'))

// Business Owner pages
const AdminDashboardPage = lazy(() => import('@/pages/admin/AdminDashboardPage'))
const AdminTeamPage = lazy(() => import('@/pages/admin/AdminTeamPage'))
const UserManagementPage = lazy(() => import('@/pages/admin/UserManagementPage'))
const AdminCustomersPage = lazy(() => import('@/pages/admin/AdminCustomersPage'))
const AdminTicketsPage = lazy(() => import('@/pages/admin/AdminTicketsPage'))
const TicketCalendarPage = lazy(() => import('@/pages/admin/TicketCalendarPage'))
const CustomerFollowUpsPage = lazy(() => import('@/pages/admin/CustomerFollowUpsPage'))
const CompanyFinancePage = lazy(() => import('@/pages/admin/CompanyFinancePage'))
const TicketSettingsPage = lazy(() => import('@/pages/admin/TicketSettingsPage'))
const BusinessSettingsPage = lazy(() => import('@/pages/admin/settings/BusinessSettingsPage'))
const BusinessProfileSettingsPage = lazy(() => import('@/pages/admin/settings/BusinessProfileSettingsPage'))
const BrandingAppearancePage = lazy(() => import('@/pages/admin/settings/BrandingAppearancePage'))
const SidebarCustomizationPage = lazy(() => import('@/pages/admin/settings/SidebarCustomizationPage'))
const PortalBrandingPage = lazy(() => import('@/pages/admin/settings/PortalBrandingPage'))
const TicketRaisingPoliciesPage = lazy(() => import('@/pages/admin/settings/TicketRaisingPoliciesPage'))
const TicketCancellationPoliciesPage = lazy(() => import('@/pages/admin/settings/TicketCancellationPoliciesPage'))
const SubscriptionPage = lazy(() => import('@/pages/admin/SubscriptionPage'))
const HelpCenterPage = lazy(() => import('@/pages/admin/HelpCenterPage'))
const AuditLogPage = lazy(() => import('@/pages/admin/AuditLogPage'))

// Manager pages
const ManagerDashboardPage = lazy(() => import('@/pages/manager/ManagerDashboardPage'))
const TicketQueuePage = lazy(() => import('@/pages/manager/TicketQueuePage'))
const KanbanPage = lazy(() => import('@/pages/manager/KanbanPage'))
const ApprovalsPage = lazy(() => import('@/pages/manager/ApprovalsPage'))
const ReportsPage = lazy(() => import('@/pages/manager/ReportsPage'))

// L1 & L2 Agent pages
const AgentDashboardPage = lazy(() => import('@/pages/agent/AgentDashboardPage'))
const AgentTicketsPage = lazy(() => import('@/pages/agent/AgentTicketsPage'))
const AgentEscalationsPage = lazy(() => import('@/pages/agent/AgentEscalationsPage'))
const AgentProfilePage = lazy(() => import('@/pages/agent/AgentProfilePage'))
const CannedRepliesPage = lazy(() => import('@/pages/agent/CannedRepliesPage'))

// Super Admin pages
const SuperadminDashboardPage = lazy(() => import('@/pages/superadmin/SuperadminDashboardPage'))
const CompaniesPage = lazy(() => import('@/pages/superadmin/CompaniesPage'))
const PlatformAnalyticsPage = lazy(() => import('@/pages/superadmin/PlatformAnalyticsPage'))
const UsageMonitoringPage = lazy(() => import('@/pages/superadmin/UsageMonitoringPage'))
const SubscriptionPlansPage = lazy(() => import('@/pages/superadmin/SubscriptionPlansPage'))
const TrialManagementPage = lazy(() => import('@/pages/superadmin/TrialManagementPage'))
const SubscriptionApprovalsPage = lazy(() => import('@/pages/superadmin/SubscriptionApprovalsPage'))
const PaymentVerificationPage = lazy(() => import('@/pages/superadmin/PaymentVerificationPage'))
const SubscriptionsPage = lazy(() => import('@/pages/superadmin/SubscriptionsPage'))
const SupportManagementPage = lazy(() => import('@/pages/superadmin/SupportManagementPage'))
const InternalSupportTeamPage = lazy(() => import('@/pages/superadmin/InternalSupportTeamPage'))
const PlatformSettingsPage = lazy(() => import('@/pages/superadmin/PlatformSettingsPage'))
const PlatformIntegrationsPage = lazy(() => import('@/pages/superadmin/PlatformIntegrationsPage'))
const PlatformAuditLogsPage = lazy(() => import('@/pages/superadmin/PlatformAuditLogsPage'))
const LeadsPage = lazy(() => import('@/pages/superadmin/LeadsPage'))
const PlatformFinancePage = lazy(() => import('@/pages/superadmin/PlatformFinancePage'))
const AccessControlPage = lazy(() => import('@/pages/superadmin/AccessControlPage'))

// Platform Support Workspace
const PlatformSupportDashboardPage = lazy(() => import('@/pages/platformSupport/PlatformSupportDashboardPage'))
const PlatformSupportTicketsPage = lazy(() => import('@/pages/platformSupport/PlatformSupportTicketsPage'))
const WorkspaceProfilePage = lazy(() => import('@/pages/platformSupport/WorkspaceProfilePage'))

// Internal Support Workspaces (Manager, L1, L2)
const InternalDashboardPage = lazy(() => import('@/pages/internal/InternalDashboardPage'))
const InternalTicketsPage = lazy(() => import('@/pages/internal/InternalTicketsPage'))
const InternalKanbanPage = lazy(() => import('@/pages/internal/InternalKanbanPage'))
const InternalEscalationsPage = lazy(() => import('@/pages/internal/InternalEscalationsPage'))
const InternalCustomersPage = lazy(() => import('@/pages/internal/InternalCustomersPage'))
const InternalProductsPage = lazy(() => import('@/pages/internal/InternalProductsPage'))
const InternalTeamPage = lazy(() => import('@/pages/internal/InternalTeamPage'))
const InternalReportsPage = lazy(() => import('@/pages/internal/InternalReportsPage'))
const InternalFollowUpsPage = lazy(() => import('@/pages/internal/InternalFollowUpsPage'))
const InternalNotificationsPage = lazy(() => import('@/pages/internal/InternalNotificationsPage'))

function PageFallback() {
  return (
    <div className="p-6 w-full space-y-6">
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
  const role = normalizeRole(currentUser.role, currentUser.tier)
  return <Navigate to={ROLE_HOME_ROUTES[role] || '/login'} replace />
}

function AgentLegacyRedirect() {
  const currentUser = useAuthStore((s) => s.currentUser)
  if (!currentUser) return <Navigate to="/login" replace />
  const role = normalizeRole(currentUser.role, currentUser.tier)
  return <Navigate to={ROLE_HOME_ROUTES[role] || '/login'} replace />
}

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <ErrorBoundary>
        <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
          <ToastContainer />
          <Suspense fallback={<PageFallback />}>
            <Routes>
              <Route path="/" element={<RootRedirect />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/portal" element={<PublicSupportPortalPage />} />
              <Route path="/portal/tickets" element={<PublicSupportPortalPage />} />
              <Route
                path="/customer"
                element={
                  <ProtectedRoute allow={['CUSTOMER']}>
                    <CustomerLayout />
                  </ProtectedRoute>
                }
              >
                <Route index element={<CustomerMyTicketsPage />} />
                <Route path="all-tickets" element={<CustomerAllTicketsPage />} />
                <Route path="profile" element={<CustomerTicketProfilePage />} />
                <Route path="raise" element={<CustomerRaiseTicketPage />} />
                <Route path="track" element={<CustomerTrackTicketPage />} />
                <Route path="feedback" element={<CustomerFeedbackPage />} />
                <Route path="help" element={<HelpCenterPage />} />
                <Route path="notifications" element={<NotificationsPage />} />
              </Route>
              <Route path="/track" element={<Navigate to="/portal/tickets" replace />} />
              <Route path="/track/:id" element={<Navigate to="/portal/tickets" replace />} />

              {/* 1. Business Owner Workspace (/owner, with /admin alias redirect) */}
              <Route path="/admin/*" element={<Navigate to="/owner" replace />} />
              <Route
                path="/owner"
                element={
                  <ProtectedRoute allow={['BUSINESS_OWNER']}>
                    <AppLayout />
                  </ProtectedRoute>
                }
              >
                <Route index element={<AdminDashboardPage />} />
                <Route path="tickets" element={<AdminTicketsPage />} />
                <Route path="tickets/calendar" element={<TicketCalendarPage />} />
                <Route path="team" element={<AdminTeamPage />} />
                <Route path="users" element={<UserManagementPage />} />
                <Route
                  path="customers"
                  element={
                    <ProtectedRoute allow={['BUSINESS_OWNER']} permission="user.manageCustomers">
                      <AdminCustomersPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="customers/followups"
                  element={
                    <ProtectedRoute allow={['BUSINESS_OWNER']} permission="user.manageCustomers">
                      <CustomerFollowUpsPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="finance"
                  element={
                    <ProtectedRoute allow={['BUSINESS_OWNER']} permission="finance.company">
                      <CompanyFinancePage />
                    </ProtectedRoute>
                  }
                />
                <Route path="settings" element={<TicketSettingsPage />} />
                <Route path="integrations" element={<PlatformIntegrationsPage />} />
                <Route path="business-settings" element={<BusinessSettingsPage />} />
                <Route path="settings/business-profile" element={<BusinessProfileSettingsPage />} />
                <Route path="settings/branding" element={<BrandingAppearancePage />} />
                <Route path="settings/sidebar" element={<SidebarCustomizationPage />} />
                <Route path="settings/portal-branding" element={<PortalBrandingPage />} />
                <Route path="settings/raising-policies" element={<TicketRaisingPoliciesPage />} />
                <Route path="settings/cancellation-policies" element={<TicketCancellationPoliciesPage />} />
                <Route path="subscription" element={<SubscriptionPage />} />
                <Route path="help" element={<HelpCenterPage />} />
                <Route path="notifications" element={<NotificationsPage />} />
                <Route
                  path="audit"
                  element={
                    <ProtectedRoute allow={['BUSINESS_OWNER']} permission="audit.view">
                      <AuditLogPage />
                    </ProtectedRoute>
                  }
                />
              </Route>

              {/* 2. Manager Workspace (/manager) */}
              <Route
                path="/manager"
                element={
                  <ProtectedRoute allow={['MANAGER']}>
                    <AppLayout />
                  </ProtectedRoute>
                }
              >
                <Route index element={<ManagerDashboardPage />} />
                <Route path="tickets" element={<TicketQueuePage />} />
                <Route path="queue" element={<Navigate to="/manager/tickets" replace />} />
                <Route
                  path="kanban"
                  element={
                    <ProtectedRoute allow={['MANAGER']} feature="Kanban Board">
                      <KanbanPage />
                    </ProtectedRoute>
                  }
                />
                <Route path="escalations" element={<ApprovalsPage />} />
                <Route path="approvals" element={<Navigate to="/manager/escalations" replace />} />
                <Route path="team" element={<AdminTeamPage />} />
                <Route path="users" element={<UserManagementPage />} />
                <Route
                  path="customers"
                  element={
                    <ProtectedRoute allow={['MANAGER']} permission="user.manageCustomers">
                      <AdminCustomersPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="reports"
                  element={
                    <ProtectedRoute allow={['MANAGER']} permission="reports.view">
                      <ReportsPage />
                    </ProtectedRoute>
                  }
                />
                <Route path="settings" element={<TicketSettingsPage />} />
                <Route path="notifications" element={<NotificationsPage />} />
                <Route
                  path="audit"
                  element={
                    <ProtectedRoute allow={['MANAGER']} permission="audit.view">
                      <AuditLogPage />
                    </ProtectedRoute>
                  }
                />
              </Route>

              {/* 3. L1 Support Agent Workspace (/l1) */}
              <Route
                path="/l1"
                element={
                  <ProtectedRoute allow={['L1_AGENT']}>
                    <AppLayout />
                  </ProtectedRoute>
                }
              >
                <Route index element={<AgentDashboardPage />} />
                <Route path="tickets" element={<AgentTicketsPage />} />
                <Route
                  path="kanban"
                  element={
                    <ProtectedRoute allow={['L1_AGENT']} feature="Kanban Board">
                      <KanbanPage />
                    </ProtectedRoute>
                  }
                />
                <Route path="escalations" element={<AgentEscalationsPage />} />
                <Route
                  path="canned"
                  element={
                    <ProtectedRoute allow={['L1_AGENT']} feature="Canned Replies & Macros">
                      <CannedRepliesPage />
                    </ProtectedRoute>
                  }
                />
                <Route path="notifications" element={<NotificationsPage />} />
                <Route path="profile" element={<AgentProfilePage />} />
              </Route>

              {/* 4. L2 Support Agent Workspace (/l2) */}
              <Route
                path="/l2"
                element={
                  <ProtectedRoute allow={['L2_AGENT']}>
                    <AppLayout />
                  </ProtectedRoute>
                }
              >
                <Route index element={<AgentDashboardPage />} />
                <Route path="tickets" element={<AgentTicketsPage />} />
                <Route
                  path="kanban"
                  element={
                    <ProtectedRoute allow={['L2_AGENT']} feature="Kanban Board">
                      <KanbanPage />
                    </ProtectedRoute>
                  }
                />
                <Route path="handoff" element={<AgentEscalationsPage />} />
                <Route
                  path="canned"
                  element={
                    <ProtectedRoute allow={['L2_AGENT']} feature="Canned Replies & Macros">
                      <CannedRepliesPage />
                    </ProtectedRoute>
                  }
                />
                <Route path="notifications" element={<NotificationsPage />} />
                <Route path="profile" element={<AgentProfilePage />} />
              </Route>

              <Route path="/agent/*" element={<AgentLegacyRedirect />} />

              {/* 5. Super Admin Workspace (/superadmin) */}
              <Route
                path="/superadmin"
                element={
                  <ProtectedRoute allow={['SUPER_ADMIN']}>
                    <AppLayout />
                  </ProtectedRoute>
                }
              >
                <Route index element={<SuperadminDashboardPage />} />
                <Route path="companies" element={<CompaniesPage />} />
                <Route path="owners" element={<Navigate to="/superadmin/companies" replace />} />
                <Route path="admins" element={<Navigate to="/superadmin/companies" replace />} />
                <Route path="leads" element={<LeadsPage />} />
                <Route path="analytics" element={<PlatformAnalyticsPage />} />
                <Route path="usage" element={<UsageMonitoringPage />} />
                <Route path="audit" element={<PlatformAuditLogsPage />} />
                <Route path="integrations" element={<PlatformIntegrationsPage />} />
                <Route path="settings" element={<PlatformSettingsPage />} />
                <Route path="plans" element={<SubscriptionPlansPage />} />
                <Route path="trials" element={<TrialManagementPage />} />
                <Route path="approvals" element={<SubscriptionApprovalsPage />} />
                <Route path="payments" element={<PaymentVerificationPage />} />
                <Route path="subscriptions" element={<SubscriptionsPage />} />
                <Route path="finance" element={<PlatformFinancePage />} />
                <Route path="support" element={<SupportManagementPage />} />
                <Route path="support-team" element={<InternalSupportTeamPage />} />
                <Route path="access" element={<AccessControlPage />} />
                <Route path="notifications" element={<NotificationsPage />} />
              </Route>

              {/* 6. Platform Support Workspace (/platform-support) */}
              <Route
                path="/platform-support"
                element={
                  <ProtectedRoute allow={['PLATFORM_SUPPORT']}>
                    <AppLayout />
                  </ProtectedRoute>
                }
              >
                <Route index element={<PlatformSupportDashboardPage />} />
                <Route path="tickets" element={<PlatformSupportTicketsPage />} />
                <Route path="history" element={<PlatformSupportTicketsPage historyOnly />} />
                <Route path="notifications" element={<NotificationsPage />} />
                <Route path="profile" element={<WorkspaceProfilePage />} />
              </Route>

              {/* 6B. Internal Support Workspace (/internal/support) */}
              <Route
                path="/internal/support"
                element={
                  <ProtectedRoute allow={['INTERNAL_SUPPORT']}>
                    <AppLayout />
                  </ProtectedRoute>
                }
              >
                <Route index element={<InternalDashboardPage mode="overview" />} />
                <Route path="customers" element={<InternalCustomersPage />} />
                <Route path="enquiries" element={<InternalTicketsPage scope="all" />} />
                <Route path="team" element={<InternalTeamPage filterMode="workload" />} />
                <Route path="follow-ups" element={<InternalFollowUpsPage />} />
                <Route path="reports" element={<InternalReportsPage />} />
                <Route path="notifications" element={<InternalNotificationsPage />} />
              </Route>

              {/* 7. Internal Support Manager Workspace (/internal/manager) */}
              <Route
                path="/internal/manager"
                element={
                  <ProtectedRoute allow={['INTERNAL_SUPPORT_MANAGER']}>
                    <AppLayout />
                  </ProtectedRoute>
                }
              >
                <Route index element={<InternalDashboardPage mode="overview" />} />
                <Route path="priority" element={<InternalDashboardPage mode="priority" />} />
                <Route path="workload" element={<InternalDashboardPage mode="workload" />} />
                <Route path="tickets" element={<InternalTicketsPage scope="all" />} />
                <Route path="kanban" element={<InternalKanbanPage />} />
                <Route path="escalations" element={<InternalEscalationsPage />} />
                <Route path="customers" element={<InternalCustomersPage />} />
                <Route path="customer-history" element={<InternalCustomersPage historyView />} />
                <Route path="products" element={<InternalProductsPage />} />
                <Route path="team/l1" element={<InternalTeamPage filterMode="l1" />} />
                <Route path="team/l2" element={<InternalTeamPage filterMode="l2" />} />
                <Route path="team/workload" element={<InternalTeamPage filterMode="workload" />} />
                <Route path="reports" element={<InternalReportsPage />} />
                <Route path="notifications" element={<InternalNotificationsPage />} />
                <Route path="profile" element={<WorkspaceProfilePage />} />
              </Route>

              {/* 8. Internal Support L1 Workspace (/internal/l1) */}
              <Route
                path="/internal/l1"
                element={
                  <ProtectedRoute allow={['INTERNAL_SUPPORT_L1']}>
                    <AppLayout />
                  </ProtectedRoute>
                }
              >
                <Route index element={<InternalDashboardPage mode="l1" />} />
                <Route path="tickets" element={<InternalTicketsPage scope="mine" />} />
                <Route path="queue" element={<InternalTicketsPage scope="queue_l1" />} />
                <Route path="kanban" element={<InternalKanbanPage />} />
                <Route path="customers" element={<InternalCustomersPage />} />
                <Route path="notifications" element={<InternalNotificationsPage />} />
                <Route path="profile" element={<WorkspaceProfilePage />} />
              </Route>

              {/* 9. Internal Support L2 Workspace (/internal/l2) */}
              <Route
                path="/internal/l2"
                element={
                  <ProtectedRoute allow={['INTERNAL_SUPPORT_L2']}>
                    <AppLayout />
                  </ProtectedRoute>
                }
              >
                <Route index element={<InternalDashboardPage mode="l2" />} />
                <Route path="tickets" element={<InternalTicketsPage scope="mine" />} />
                <Route path="queue" element={<InternalTicketsPage scope="queue_l2" />} />
                <Route path="kanban" element={<InternalKanbanPage />} />
                <Route path="escalations" element={<InternalEscalationsPage />} />
                <Route path="notifications" element={<InternalNotificationsPage />} />
                <Route path="profile" element={<WorkspaceProfilePage />} />
              </Route>

              <Route path="*" element={<NotFoundPage />} />
            </Routes>
          </Suspense>
        </BrowserRouter>
      </ErrorBoundary>
    </MotionConfig>
  )
}
