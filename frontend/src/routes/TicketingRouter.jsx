import { lazy, Suspense } from 'react'
import { useSelector } from 'react-redux'
import { Navigate, Outlet, Route, Routes, useNavigate } from 'react-router-dom'
import { Button, SkeletonCard, SkeletonTable } from '@/components/elements'
import { AppLayout } from '@/components/layout/AppLayout'
import { PortalLayout } from '@/components/layout/PortalLayout'
import { AccessDenied } from '@/routes/Guard'
import { hasFeatureEntitlement } from '@/services/entitlementService'
import { can, normalizeRole, ROLE_HOME_ROUTES } from '@/utils/domain/permissions'

const LoginPage = lazy(() => import('@/pages/authentication/LoginPage'))
const PublicSupportPortalPage = lazy(() => import('@/pages/support/PublicSupportPortalPage'))
const LeadDetailsPage = lazy(() => import('@/pages/leadmanagement/LeadDetailsPage'))
const CompaniesPage = lazy(() => import('@/pages/companymanagement/CompaniesPage'))
const TrialManagementPage = lazy(() => import('@/pages/companymanagement/TrialManagementPage'))
const CustomerFollowUpsPage = lazy(() => import('@/pages/customermanagement/CustomerFollowUpsPage'))
const CustomersPage = lazy(() => import('@/pages/customermanagement/CustomersPage'))
const InternalCustomersPage = lazy(() => import('@/pages/customermanagement/InternalCustomersPage'))
const InternalFollowUpsPage = lazy(() => import('@/pages/customermanagement/InternalFollowUpsPage'))
const InternalDashboardPage = lazy(() => import('@/pages/dashboard/InternalDashboardPage'))
const MyWorkDashboardPage = lazy(() => import('@/pages/dashboard/MyWorkDashboardPage'))
const PlatformDashboardPage = lazy(() => import('@/pages/dashboard/PlatformDashboardPage'))
const SupportDeskDashboardPage = lazy(() => import('@/pages/dashboard/SupportDeskDashboardPage'))
const TeamDashboardPage = lazy(() => import('@/pages/dashboard/TeamDashboardPage'))
const WorkspaceDashboardPage = lazy(() => import('@/pages/dashboard/WorkspaceDashboardPage'))
const CompanyFinancePage = lazy(() => import('@/pages/finance/CompanyFinancePage'))
const BillingHistoryPage = lazy(() => import('@/pages/finance/BillingHistoryPage'))
const InvoicesPage = lazy(() => import('@/pages/finance/InvoicesPage'))
const PlatformFinancePage = lazy(() => import('@/pages/finance/PlatformFinancePage'))
const LeadsPage = lazy(() => import('@/pages/leadmanagement/LeadsPage'))
const InternalNotificationsPage = lazy(() => import('@/pages/notifications/InternalNotificationsPage'))
const NotificationsPage = lazy(() => import('@/pages/notifications/NotificationsPage'))
const InternalProductsPage = lazy(() => import('@/pages/productmanagement/InternalProductsPage'))
const AuditLogPage = lazy(() => import('@/pages/reports/AuditLogPage'))
const InternalReportsPage = lazy(() => import('@/pages/reports/InternalReportsPage'))
const PlatformAnalyticsPage = lazy(() => import('@/pages/reports/PlatformAnalyticsPage'))
const PlatformAuditLogsPage = lazy(() => import('@/pages/reports/PlatformAuditLogsPage'))
const ReportsPage = lazy(() => import('@/pages/reports/ReportsPage'))
const BrandingAppearancePage = lazy(() => import('@/pages/settings/BrandingAppearancePage'))
const BusinessProfileSettingsPage = lazy(() => import('@/pages/settings/BusinessProfileSettingsPage'))
const BusinessSettingsPage = lazy(() => import('@/pages/settings/BusinessSettingsPage'))
const IntegrationsPage = lazy(() => import('@/pages/integrations/IntegrationsPage'))
const IntegrationApprovalsPage = lazy(() => import('@/pages/integrations/IntegrationApprovalsPage'))
const IntegrationRequestsPage = lazy(() => import('@/pages/integrations/IntegrationRequestsPage'))
const MyIntegrationsPage = lazy(() => import('@/pages/integrations/MyIntegrationsPage'))
const PlatformSettingsPage = lazy(() => import('@/pages/settings/PlatformSettingsPage'))
const PortalBrandingPage = lazy(() => import('@/pages/settings/PortalBrandingPage'))
const SidebarCustomizationPage = lazy(() => import('@/pages/settings/SidebarCustomizationPage'))
const TicketCancellationPoliciesPage = lazy(() => import('@/pages/settings/TicketCancellationPoliciesPage'))
const TicketRaisingPoliciesPage = lazy(() => import('@/pages/settings/TicketRaisingPoliciesPage'))
const TicketSettingsPage = lazy(() => import('@/pages/settings/TicketSettingsPage'))
const PlanRequestsPage = lazy(() => import('@/pages/subscriptionmanagement/PlanRequestsPage'))
const SubscriptionApprovalsPage = lazy(() => import('@/pages/subscriptionmanagement/SubscriptionApprovalsPage'))
const SubscriptionPage = lazy(() => import('@/pages/subscriptionmanagement/SubscriptionPage'))
const SubscriptionPlansPage = lazy(() => import('@/pages/subscriptionmanagement/SubscriptionPlansPage'))
const SubscriptionsPage = lazy(() => import('@/pages/subscriptionmanagement/SubscriptionsPage'))
const HelpCenterPage = lazy(() => import('@/pages/support/HelpCenterPage'))
const SupportManagementPage = lazy(() => import('@/pages/support/SupportManagementPage'))
const SupportTicketsPage = lazy(() => import('@/pages/support/SupportTicketsPage'))
const AllTicketsPage = lazy(() => import('@/pages/ticketmanagement/AllTicketsPage'))
const ApprovalsPage = lazy(() => import('@/pages/ticketmanagement/ApprovalsPage'))
const AssignedTicketsPage = lazy(() => import('@/pages/ticketmanagement/AssignedTicketsPage'))
const CannedRepliesPage = lazy(() => import('@/pages/ticketmanagement/CannedRepliesPage'))
const EscalationsPage = lazy(() => import('@/pages/ticketmanagement/EscalationsPage'))
const FeedbackPage = lazy(() => import('@/pages/ticketmanagement/FeedbackPage'))
const InternalEscalationsPage = lazy(() => import('@/pages/ticketmanagement/InternalEscalationsPage'))
const InternalKanbanPage = lazy(() => import('@/pages/ticketmanagement/InternalKanbanPage'))
const InternalTicketsPage = lazy(() => import('@/pages/ticketmanagement/InternalTicketsPage'))
const KanbanPage = lazy(() => import('@/pages/ticketmanagement/KanbanPage'))
const MyTicketsPage = lazy(() => import('@/pages/ticketmanagement/MyTicketsPage'))
const RaiseTicketPage = lazy(() => import('@/pages/ticketmanagement/RaiseTicketPage'))
const TemplatesPage = lazy(() => import('@/pages/ticketmanagement/TemplatesPage'))
const TicketCalendarPage = lazy(() => import('@/pages/ticketmanagement/TicketCalendarPage'))
const TicketProfilePage = lazy(() => import('@/pages/ticketmanagement/TicketProfilePage'))
const TicketQueuePage = lazy(() => import('@/pages/ticketmanagement/TicketQueuePage'))
const TicketsPage = lazy(() => import('@/pages/ticketmanagement/TicketsPage'))
const TrackTicketPage = lazy(() => import('@/pages/ticketmanagement/TrackTicketPage'))
const AccessControlPage = lazy(() => import('@/pages/usermanagement/AccessControlPage'))
const BranchManagementPage = lazy(() => import('@/pages/usermanagement/BranchManagementPage'))
const InternalTeamPage = lazy(() => import('@/pages/usermanagement/InternalTeamPage'))
const MyProfilePage = lazy(() => import('@/pages/usermanagement/MyProfilePage'))
const SupportStaffPage = lazy(() => import('@/pages/usermanagement/SupportStaffPage'))
const TeamPage = lazy(() => import('@/pages/usermanagement/TeamPage'))
const UserManagementPage = lazy(() => import('@/pages/usermanagement/UserManagementPage'))
const WorkspaceProfilePage = lazy(() => import('@/pages/usermanagement/WorkspaceProfilePage'))

/* ---------- Protected routes ---------- */

/* Must be logged in with the given role. Any other role sees the 403 page. */
function ProtectedRoutes({ role }) {
  const currentUser = useSelector((s) => s.auth.currentUser)
  if (!currentUser) return <Navigate to="/login" replace />
  if (normalizeRole(currentUser.role, currentUser.tier) !== role) return <AccessDenied />
  return <Outlet />
}

/*
  Permission and plan check for one route.
    <Allow perm="reports.view"><ReportsPage /></Allow>
    <Allow feature="Kanban Board"><KanbanPage /></Allow>
*/
function Allow({ perm = null, feature = null, children }) {
  const currentUser = useSelector((s) => s.auth.currentUser)
  const companyPermissions = useSelector((s) => s.permissions.companyPermissions)
  const platform = useSelector((s) => s.platform)
  const role = normalizeRole(currentUser.role, currentUser.tier)

  if (perm && !can(role, perm, currentUser.companyId, companyPermissions)) return <AccessDenied />
  if (feature && role !== 'SUPER_ADMIN' && !hasFeatureEntitlement(platform, currentUser.companyId, feature)) {
    return <AccessDenied message={`"${feature}" is not included in your current subscription plan.`} />
  }
  return children
}

/* Sends the user to their role's home page, or to login. */
function HomeRedirect() {
  const currentUser = useSelector((s) => s.auth.currentUser)
  if (!currentUser) return <Navigate to="/login" replace />
  const role = normalizeRole(currentUser.role, currentUser.tier)
  return <Navigate to={ROLE_HOME_ROUTES[role] || '/login'} replace />
}

function NotFound() {
  const navigate = useNavigate()
  return (
    <div className="row p-6 justify-center access-denied-row">
      <div className="stack-md card-p-6 full-width text-center max-w-112">
        <div className="row text-xl rounded-full text-semibold bg-danger-50 error-page-icon-box">404</div>
        <h1 className="text-xl text-semibold text-strong-2">Page not found</h1>
        <Button onClick={() => navigate('/', { replace: true })}>Go home</Button>
      </div>
    </div>
  )
}

function PageFallback() {
  return (
    <div className="stack-xl full-width p-6">
      <div className="grid-1 gap-4 three-column-grid">
        <SkeletonCard />
        <SkeletonCard />
        <SkeletonCard />
      </div>
      <SkeletonTable rows={4} cols={4} />
    </div>
  )
}

/*
  Route guards
  - ProtectedRoutes role: the user is logged in with this role
  - view: the user's role has the permission
  - plan: the company's subscription includes the feature
*/
const view = (perm, el) => <Allow perm={perm}>{el}</Allow>
const plan = (feature, el) => <Allow feature={feature}>{el}</Allow>

export function TicketingRouter() {
  return (
    <Suspense fallback={<PageFallback />}>
      <Routes>
        {/* ---------- Public ---------- */}
        <Route path="/" element={<HomeRedirect />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/portal" element={<PublicSupportPortalPage />} />
        <Route path="/portal/tickets" element={<PublicSupportPortalPage />} />

        {/* ---------- Customer portal ---------- */}
        <Route path="/customer" element={<ProtectedRoutes role="CUSTOMER" />}>
          <Route element={<PortalLayout />}>
            <Route index element={<MyTicketsPage />} />
            <Route path="all-tickets" element={<AllTicketsPage />} />
            <Route path="raise" element={<RaiseTicketPage />} />
            <Route path="track" element={<TrackTicketPage />} />
            <Route path="feedback" element={<FeedbackPage />} />
            <Route path="templates" element={<TemplatesPage />} />
            <Route path="help" element={<HelpCenterPage />} />
            <Route path="notifications" element={<NotificationsPage />} />
            <Route path="profile" element={<TicketProfilePage />} />
            <Route path="*" element={<NotFound />} />
          </Route>
        </Route>

        {/* ---------- Business owner ---------- */}
        <Route path="/owner" element={<ProtectedRoutes role="BUSINESS_OWNER" />}>
          <Route element={<AppLayout />}>
            <Route index element={<WorkspaceDashboardPage />} />

            <Route path="tickets">
              <Route index element={<TicketsPage />} />
              <Route path="calendar" element={<TicketCalendarPage />} />
            </Route>
            <Route path="templates" element={<TemplatesPage />} />

            <Route path="customers">
              <Route index element={view('user.manageCustomers', <CustomersPage />)} />
              <Route path="followups" element={view('user.manageCustomers', <CustomerFollowUpsPage />)} />
            </Route>

            <Route path="team" element={<TeamPage />} />
            <Route path="users" element={<UserManagementPage />} />
            <Route path="branches" element={<BranchManagementPage />} />

            <Route path="subscriptions">
              <Route index element={<Navigate to="plans" replace />} />
              <Route path="plans" element={<SubscriptionPage />} />
              <Route path="requests" element={<PlanRequestsPage />} />
            </Route>
            <Route path="subscription" element={<Navigate to="/owner/subscriptions/plans" replace />} />
            <Route path="billing">
              <Route index element={<Navigate to="invoices" replace />} />
              <Route path="invoices" element={<InvoicesPage />} />
              <Route path="payments" element={<Navigate to="/owner/billing/invoices" replace />} />
              <Route path="history" element={<BillingHistoryPage />} />
            </Route>
            <Route path="finance" element={view('finance.company', <CompanyFinancePage />)} />
            <Route path="audit" element={view('audit.view', <AuditLogPage />)} />

            <Route path="settings">
              <Route index element={<TicketSettingsPage />} />
              <Route path="business-profile" element={<BusinessProfileSettingsPage />} />
              <Route path="branding" element={<BrandingAppearancePage />} />
              <Route path="sidebar" element={<SidebarCustomizationPage />} />
              <Route path="portal-branding" element={<PortalBrandingPage />} />
              <Route path="raising-policies" element={<TicketRaisingPoliciesPage />} />
              <Route path="cancellation-policies" element={<TicketCancellationPoliciesPage />} />
            </Route>
            <Route path="business-settings" element={<BusinessSettingsPage />} />
            <Route path="integrations" element={<MyIntegrationsPage />} />
            <Route path="integrations/requests" element={<IntegrationRequestsPage />} />

            <Route path="help" element={<HelpCenterPage />} />
            <Route path="notifications" element={<NotificationsPage />} />
            <Route path="*" element={<NotFound />} />
          </Route>
        </Route>

        {/* ---------- Manager ---------- */}
        <Route path="/manager" element={<ProtectedRoutes role="MANAGER" />}>
          <Route element={<AppLayout />}>
            <Route index element={<TeamDashboardPage />} />
            <Route path="tickets" element={<TicketQueuePage />} />
            <Route path="kanban" element={plan('Kanban Board', <KanbanPage />)} />
            <Route path="escalations" element={<ApprovalsPage />} />
            <Route path="customers" element={view('user.manageCustomers', <CustomersPage />)} />
            <Route path="team" element={<TeamPage />} />
            <Route path="users" element={<UserManagementPage />} />
            <Route path="reports" element={view('reports.view', <ReportsPage />)} />
            <Route path="audit" element={view('audit.view', <AuditLogPage />)} />
            <Route path="settings" element={<TicketSettingsPage />} />
            <Route path="notifications" element={<NotificationsPage />} />
            {/* older URLs */}
            <Route path="queue" element={<Navigate to="/manager/tickets" replace />} />
            <Route path="approvals" element={<Navigate to="/manager/escalations" replace />} />
            <Route path="*" element={<NotFound />} />
          </Route>
        </Route>

        {/* ---------- L1 agent ---------- */}
        <Route path="/l1" element={<ProtectedRoutes role="L1_AGENT" />}>
          <Route element={<AppLayout />}>
            <Route index element={<MyWorkDashboardPage />} />
            <Route path="tickets" element={<AssignedTicketsPage />} />
            <Route path="kanban" element={plan('Kanban Board', <KanbanPage />)} />
            <Route path="escalations" element={<EscalationsPage />} />
            <Route path="canned" element={plan('Canned Replies & Macros', <CannedRepliesPage />)} />
            <Route path="notifications" element={<NotificationsPage />} />
            <Route path="profile" element={<MyProfilePage />} />
            <Route path="*" element={<NotFound />} />
          </Route>
        </Route>

        {/* ---------- L2 agent ---------- */}
        <Route path="/l2" element={<ProtectedRoutes role="L2_AGENT" />}>
          <Route element={<AppLayout />}>
            <Route index element={<MyWorkDashboardPage />} />
            <Route path="tickets" element={<AssignedTicketsPage />} />
            <Route path="kanban" element={plan('Kanban Board', <KanbanPage />)} />
            <Route path="handoff" element={<EscalationsPage />} />
            <Route path="canned" element={plan('Canned Replies & Macros', <CannedRepliesPage />)} />
            <Route path="notifications" element={<NotificationsPage />} />
            <Route path="profile" element={<MyProfilePage />} />
            <Route path="*" element={<NotFound />} />
          </Route>
        </Route>

        {/* ---------- Super admin ---------- */}
        <Route path="/superadmin" element={<ProtectedRoutes role="SUPER_ADMIN" />}>
          <Route element={<AppLayout />}>
            <Route index element={<PlatformDashboardPage />} />
            <Route path="analytics" element={<PlatformAnalyticsPage />} />

            <Route path="companies" element={<CompaniesPage />} />
            <Route path="leads" element={<LeadsPage />} />
            <Route path="leads/:leadId" element={<LeadDetailsPage />} />
            <Route path="trials" element={<TrialManagementPage />} />

            <Route path="plans" element={<SubscriptionPlansPage />} />
            <Route path="subscriptions" element={<SubscriptionsPage />} />
            <Route path="approvals" element={<SubscriptionApprovalsPage />} />
            <Route path="payments" element={<Navigate to="/superadmin/finance?tab=payments" replace />} />
            <Route path="finance" element={<PlatformFinancePage />} />

            <Route path="support" element={<SupportManagementPage />} />
            <Route path="support-team" element={<SupportStaffPage />} />
            <Route path="access" element={<AccessControlPage />} />

            <Route path="integrations" element={<IntegrationsPage key="platform" />} />
            <Route path="integrations/business" element={<IntegrationsPage key="business" isBusiness />} />
            <Route path="integrations/approvals" element={<IntegrationApprovalsPage />} />
            <Route path="settings" element={<PlatformSettingsPage />} />
            <Route path="audit" element={<PlatformAuditLogsPage />} />
            <Route path="notifications" element={<NotificationsPage />} />
            {/* older URLs */}
            <Route path="subscribers" element={<Navigate to="/superadmin/companies" replace />} />
            <Route path="usage" element={<Navigate to="/superadmin/companies" replace />} />
            <Route path="owners" element={<Navigate to="/superadmin/companies" replace />} />
            <Route path="admins" element={<Navigate to="/superadmin/companies" replace />} />
            <Route path="*" element={<NotFound />} />
          </Route>
        </Route>

        {/* ---------- Platform support ---------- */}
        <Route path="/platform-support" element={<ProtectedRoutes role="PLATFORM_SUPPORT" />}>
          <Route element={<AppLayout />}>
            <Route index element={<SupportDeskDashboardPage />} />
            <Route path="tickets" element={<SupportTicketsPage />} />
            <Route path="history" element={<SupportTicketsPage historyOnly />} />
            <Route path="notifications" element={<NotificationsPage />} />
            <Route path="profile" element={<WorkspaceProfilePage />} />
            <Route path="*" element={<NotFound />} />
          </Route>
        </Route>

        {/* ---------- Internal support ---------- */}
        <Route path="/internal/support" element={<ProtectedRoutes role="INTERNAL_SUPPORT" />}>
          <Route element={<AppLayout />}>
            <Route index element={<InternalDashboardPage mode="overview" />} />
            <Route path="customers" element={<InternalCustomersPage />} />
            <Route path="enquiries" element={<InternalTicketsPage scope="all" />} />
            <Route path="team" element={<InternalTeamPage filterMode="workload" />} />
            <Route path="follow-ups" element={<InternalFollowUpsPage />} />
            <Route path="reports" element={<InternalReportsPage />} />
            <Route path="notifications" element={<InternalNotificationsPage />} />
            <Route path="*" element={<NotFound />} />
          </Route>
        </Route>

        {/* ---------- Internal support manager ---------- */}
        <Route path="/internal/manager" element={<ProtectedRoutes role="INTERNAL_SUPPORT_MANAGER" />}>
          <Route element={<AppLayout />}>
            <Route index element={<InternalDashboardPage mode="overview" />} />
            <Route path="priority" element={<InternalDashboardPage mode="priority" />} />
            <Route path="workload" element={<InternalDashboardPage mode="workload" />} />
            <Route path="tickets" element={<InternalTicketsPage scope="all" />} />
            <Route path="kanban" element={<InternalKanbanPage />} />
            <Route path="escalations" element={<InternalEscalationsPage />} />
            <Route path="team">
              <Route path="l1" element={<InternalTeamPage filterMode="l1" />} />
              <Route path="l2" element={<InternalTeamPage filterMode="l2" />} />
              <Route path="workload" element={<InternalTeamPage filterMode="workload" />} />
            </Route>
            <Route path="customers" element={<InternalCustomersPage />} />
            <Route path="customer-history" element={<InternalCustomersPage historyView />} />
            <Route path="products" element={<InternalProductsPage />} />
            <Route path="reports" element={<InternalReportsPage />} />
            <Route path="notifications" element={<InternalNotificationsPage />} />
            <Route path="profile" element={<WorkspaceProfilePage />} />
            <Route path="*" element={<NotFound />} />
          </Route>
        </Route>

        {/* ---------- Internal support L1 ---------- */}
        <Route path="/internal/l1" element={<ProtectedRoutes role="INTERNAL_SUPPORT_L1" />}>
          <Route element={<AppLayout />}>
            <Route index element={<InternalDashboardPage mode="l1" />} />
            <Route path="tickets" element={<InternalTicketsPage scope="mine" />} />
            <Route path="queue" element={<InternalTicketsPage scope="queue_l1" />} />
            <Route path="kanban" element={<InternalKanbanPage />} />
            <Route path="customers" element={<InternalCustomersPage />} />
            <Route path="notifications" element={<InternalNotificationsPage />} />
            <Route path="profile" element={<WorkspaceProfilePage />} />
            <Route path="*" element={<NotFound />} />
          </Route>
        </Route>

        {/* ---------- Internal support L2 ---------- */}
        <Route path="/internal/l2" element={<ProtectedRoutes role="INTERNAL_SUPPORT_L2" />}>
          <Route element={<AppLayout />}>
            <Route index element={<InternalDashboardPage mode="l2" />} />
            <Route path="tickets" element={<InternalTicketsPage scope="mine" />} />
            <Route path="queue" element={<InternalTicketsPage scope="queue_l2" />} />
            <Route path="kanban" element={<InternalKanbanPage />} />
            <Route path="escalations" element={<InternalEscalationsPage />} />
            <Route path="notifications" element={<InternalNotificationsPage />} />
            <Route path="profile" element={<WorkspaceProfilePage />} />
            <Route path="*" element={<NotFound />} />
          </Route>
        </Route>

        {/* ---------- Older URLs that still work ---------- */}
        <Route path="/track" element={<Navigate to="/portal/tickets" replace />} />
        <Route path="/track/:id" element={<Navigate to="/portal/tickets" replace />} />
        <Route path="/admin/*" element={<Navigate to="/owner" replace />} />
        <Route path="/agent/*" element={<HomeRedirect />} />

        <Route path="*" element={<HomeRedirect />} />
      </Routes>
    </Suspense>
  )
}
