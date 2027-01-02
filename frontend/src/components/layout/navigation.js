import {
  Activity,
  AlertTriangle,
  ArrowLeftRight,
  BarChart3,
  Bell,
  Calendar,
  CheckSquare,
  CreditCard,
  FileText,
  Globe,
  Headphones,
  HelpCircle,
  History,
  Kanban,
  LayoutDashboard,
  LayoutGrid,
  Plug,
  Settings,
  ShieldCheck,
  SlidersHorizontal,
  Store,
  Target,
  Ticket,
  UserCheck,
  Users,
  Wallet,
  Wrench,
} from 'lucide-react'
import { hasFeatureEntitlement } from '@/services/entitlementService'
import { normalizeRole } from '@/utils/domain/permissions'

/** Sidebar menu for each role. Add or remove items here to change what a role sees. */
export function buildNavItems({ role, companyId, platform, can, queueCount, approvalCount, unreadNotifCount }) {
  const canonical = normalizeRole(role)
  const hasFeature = (mod) => hasFeatureEntitlement(platform, companyId, mod)
  if (canonical === 'SUPER_ADMIN') {
    return [
      { to: '/superadmin', label: 'Dashboard', icon: LayoutDashboard, end: true },
      { to: '/superadmin/analytics', label: 'Platform Analytics', icon: BarChart3 },
      {
        id: 'business_management',
        groupLabel: 'Business Management',
        icon: Store,
        children: [
          { to: '/superadmin/leads', label: 'Leads Pipeline', icon: Target },
          { to: '/superadmin/companies', label: 'Business Owners', icon: Store },
        ],
      },
      {
        id: 'billing_subscriptions',
        groupLabel: 'Plans & Billing',
        icon: CreditCard,
        children: [
          { to: '/superadmin/plans', label: 'Plans & Pricing', icon: LayoutGrid },
          { to: '/superadmin/subscriptions', label: 'Owner Subscriptions', icon: CreditCard },
          { to: '/superadmin/approvals', label: 'Plan Approvals', icon: CheckSquare },
          { to: '/superadmin/finance', label: 'Invoices & Payments', icon: Wallet },
        ],
      },
      {
        id: 'platform_support',
        groupLabel: 'Platform Support',
        icon: Headphones,
        children: [
          { to: '/superadmin/support', label: 'ASKEVA Platform Support', icon: Headphones },
          { to: '/superadmin/support-team', label: 'Internal Support Team', icon: Users },
        ],
      },
      {
        id: 'integrations',
        groupLabel: 'Integrations',
        icon: Plug,
        children: [
          { to: '/superadmin/integrations', label: 'Platform Integrations', icon: Globe, end: true },
          { to: '/superadmin/integrations/business', label: 'Business Integrations', icon: Plug },
          { to: '/superadmin/integrations/approvals', label: 'Integration Approvals', icon: CheckSquare },
        ],
      },
      {
        id: 'settings',
        groupLabel: 'Settings',
        icon: Settings,
        children: [
          { to: '/superadmin/settings', label: 'Platform Settings', icon: Settings },
          { to: '/superadmin/audit', label: 'Activity Logs', icon: FileText },
        ],
      },
    ]
  }

  if (canonical === 'BUSINESS_OWNER') {
    return [
      { to: '/owner', label: 'Dashboard', icon: LayoutDashboard, end: true },
      {
        id: 'owner_tickets',
        groupLabel: 'Tickets',
        icon: Ticket,
        children: [
          { to: '/owner/tickets', label: 'Ticket Lifecycle', icon: Ticket, end: true },
          { to: '/owner/tickets/calendar', label: 'Calendar', icon: Calendar },
          { to: '/owner/settings', label: 'Ticket Settings', icon: SlidersHorizontal },
        ],
      },
      can('user.manageCustomers') && {
        id: 'owner_customers',
        groupLabel: 'Customer Management',
        icon: UserCheck,
        children: [
          { to: '/owner/customers', label: 'Customer', icon: UserCheck, end: true },
          { to: '/owner/customers/followups', label: 'Follow-ups', icon: Calendar },
        ],
      },
      {
        id: 'owner_subscriptions',
        groupLabel: 'Subscriptions',
        icon: CreditCard,
        children: [
          { to: '/owner/subscriptions/plans', label: 'My Plan', icon: LayoutGrid },
          { to: '/owner/subscriptions/requests', label: 'Plan Requests', icon: CheckSquare },
        ],
      },
      {
        id: 'owner_billing',
        groupLabel: 'Billing & Invoices',
        icon: Wallet,
        children: [
          { to: '/owner/billing/invoices', label: 'Invoices & Payments', icon: FileText },
          { to: '/owner/billing/history', label: 'Billing History', icon: History },
        ],
      },
      {
        id: 'owner_integrations',
        groupLabel: 'Integrations',
        icon: Plug,
        children: [
          { to: '/owner/integrations', label: 'My Integrations', icon: Plug, end: true },
          { to: '/owner/integrations/requests', label: 'Integration Requests', icon: CheckSquare },
        ],
      },
      { to: '/owner/branches', label: 'Branches', icon: Store },
      { to: '/owner/business-settings', label: 'Business Settings', icon: Settings },
      { to: '/owner/users', label: 'Roles & Permissions', icon: ShieldCheck },
      { to: '/owner/team', label: 'Team Management', icon: Users },
      { to: '/owner/help', label: 'ASKEVA Support', icon: HelpCircle },
      { to: '/owner/notifications', label: 'Notifications', icon: Bell, badge: unreadNotifCount },
      { to: '/owner/templates', label: 'Templates', icon: FileText },
      can('audit.view') && { to: '/owner/audit', label: 'Activity History', icon: FileText },
    ].filter(Boolean)
  }

  if (canonical === 'MANAGER') {
    return [
      {
        id: 'mgr_ticket_ops',
        groupLabel: 'Ticket Operations',
        icon: Ticket,
        children: [
          { to: '/manager', label: 'Dashboard', icon: LayoutDashboard, end: true },
          { to: '/manager/tickets', label: 'Ticket Queue', icon: Ticket, badge: queueCount },
        ].filter(Boolean),
      },
      {
        id: 'mgr_team_insights',
        groupLabel: 'Team & Insights',
        icon: Users,
        children: [
          { to: '/manager/team', label: 'Team Management', icon: Users },
          can('user.manageCustomers') && { to: '/manager/customers', label: 'Customers', icon: UserCheck },
          can('reports.view') && { to: '/manager/reports', label: 'Reports & SLA Analytics', icon: BarChart3 },
        ].filter(Boolean),
      },
      {
        id: 'mgr_config',
        groupLabel: 'Configuration',
        icon: Settings,
        children: [
          { to: '/manager/settings', label: 'Ticket Settings', icon: SlidersHorizontal },
          { to: '/manager/notifications', label: 'Notifications', icon: Bell, badge: unreadNotifCount },
          can('audit.view') && hasFeature('Audit Logs') && { to: '/manager/audit', label: 'Audit Log', icon: FileText },
        ].filter(Boolean),
      },
    ]
  }

  if (canonical === 'L1_AGENT') {
    return [
      { header: 'L1 SUPPORT WORKSPACE' },
      { to: '/l1', label: 'Dashboard', icon: LayoutDashboard, end: true },
      { to: '/l1/tickets', label: 'My Tickets', icon: Ticket },
      { to: '/l1/escalations', label: 'Escalation / Handoff', icon: ArrowLeftRight },
      { header: 'ACCOUNT' },
      { to: '/l1/notifications', label: 'Notifications', icon: Bell, badge: unreadNotifCount },
      { to: '/l1/profile', label: 'Profile / Availability', icon: UserCheck },
    ].filter(Boolean)
  }

  if (canonical === 'L2_AGENT') {
    return [
      { header: 'L2 SUPPORT WORKSPACE' },
      { to: '/l2', label: 'Dashboard', icon: LayoutDashboard, end: true },
      { to: '/l2/tickets', label: 'My Tickets', icon: Ticket },
      { to: '/l2/handoff', label: 'L2-to-L1 Handoff', icon: ArrowLeftRight },
      { header: 'ACCOUNT' },
      { to: '/l2/notifications', label: 'Notifications', icon: Bell, badge: unreadNotifCount },
      { to: '/l2/profile', label: 'Profile / Availability', icon: UserCheck },
    ].filter(Boolean)
  }

  if (canonical === 'PLATFORM_SUPPORT') {
    return [
      { header: 'ASKEVA PLATFORM SUPPORT' },
      { to: '/platform-support', label: 'Dashboard', icon: LayoutDashboard, end: true },
      { to: '/platform-support/tickets', label: 'My Tickets', icon: Headphones },
      { to: '/platform-support/history', label: 'Ticket History', icon: FileText },
      { to: '/platform-support/notifications', label: 'Notifications', icon: Bell, badge: unreadNotifCount },
      { to: '/platform-support/profile', label: 'Profile', icon: UserCheck },
    ]
  }

  if (canonical === 'INTERNAL_SUPPORT') {
    return [
      { header: 'ASKEVA INTERNAL SUPPORT' },
      { to: '/internal/support', label: 'Internal Support Dashboard', icon: LayoutDashboard, end: true },
      { to: '/internal/support/customers', label: 'Customer Management', icon: UserCheck },
      { to: '/internal/support/enquiries', label: 'Enquiry Management', icon: Ticket },
      { to: '/internal/support/team', label: 'Team & Assignment', icon: Users },
      { to: '/internal/support/follow-ups', label: 'Follow-ups', icon: Calendar },
      { to: '/internal/support/reports', label: 'Reports', icon: BarChart3 },
      { to: '/internal/support/notifications', label: 'Notifications', icon: Bell, badge: unreadNotifCount },
    ]
  }

  if (canonical === 'INTERNAL_SUPPORT_MANAGER') {
    return [
      {
        id: 'internal_dashboard',
        groupLabel: 'Dashboard',
        icon: LayoutDashboard,
        children: [
          { to: '/internal/manager', label: 'Ticket Overview', icon: LayoutDashboard, end: true },
          { to: '/internal/manager/priority', label: 'Priority Overview', icon: AlertTriangle },
          { to: '/internal/manager/workload', label: 'Team Workload', icon: Activity },
        ],
      },
      {
        id: 'internal_tickets',
        groupLabel: 'Ticket Management',
        icon: Ticket,
        children: [
          { to: '/internal/manager/tickets', label: 'All Tickets', icon: Ticket },
          { to: '/internal/manager/kanban', label: 'Kanban Board', icon: Kanban },
          { to: '/internal/manager/escalations', label: 'Escalation Queue', icon: CheckSquare },
        ],
      },
      {
        id: 'internal_customers',
        groupLabel: 'Customer Management',
        icon: UserCheck,
        children: [
          { to: '/internal/manager/customers', label: 'Customers', icon: UserCheck },
          { to: '/internal/manager/customer-history', label: 'Customer History', icon: FileText },
        ],
      },
      {
        id: 'internal_products',
        groupLabel: 'Product Management',
        icon: Globe,
        children: [
          { to: '/internal/manager/products', label: 'Products / Websites', icon: Globe },
        ],
      },
      {
        id: 'internal_team',
        groupLabel: 'Team Management',
        icon: Users,
        children: [
          { to: '/internal/manager/team/l1', label: 'L1 Agents', icon: Users },
          { to: '/internal/manager/team/l2', label: 'L2 Agents', icon: Users },
          { to: '/internal/manager/team/workload', label: 'Team Workload', icon: Activity },
        ],
      },
      { to: '/internal/manager/reports', label: 'Reports', icon: BarChart3 },
      { to: '/internal/manager/notifications', label: 'Notifications', icon: Bell },
      { to: '/internal/manager/profile', label: 'Profile', icon: Settings },
    ]
  }

  if (canonical === 'INTERNAL_SUPPORT_L1') {
    return [
      { header: 'INTERNAL SUPPORT L1' },
      { to: '/internal/l1', label: 'Dashboard', icon: LayoutDashboard, end: true },
      { to: '/internal/l1/tickets', label: 'My Tickets', icon: Ticket },
      { to: '/internal/l1/queue', label: 'Ticket Queue', icon: Headphones },
      { to: '/internal/l1/kanban', label: 'Kanban Board', icon: Kanban },
      { to: '/internal/l1/customers', label: 'Customers', icon: UserCheck },
      { to: '/internal/l1/notifications', label: 'Notifications', icon: Bell },
      { to: '/internal/l1/profile', label: 'Profile', icon: Settings },
    ]
  }

  if (canonical === 'INTERNAL_SUPPORT_L2') {
    return [
      { header: 'INTERNAL SUPPORT L2' },
      { to: '/internal/l2', label: 'Dashboard', icon: LayoutDashboard, end: true },
      { to: '/internal/l2/tickets', label: 'My Tickets', icon: Ticket },
      { to: '/internal/l2/queue', label: 'Technical Queue', icon: Wrench },
      { to: '/internal/l2/kanban', label: 'Kanban Board', icon: Kanban },
      { to: '/internal/l2/escalations', label: 'Escalation Requests', icon: CheckSquare },
      { to: '/internal/l2/notifications', label: 'Notifications', icon: Bell },
      { to: '/internal/l2/profile', label: 'Profile', icon: Settings },
    ]
  }

  return []
}
