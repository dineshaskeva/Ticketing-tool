import { Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import {
  Activity,
  AlertTriangle,
  ArrowLeftRight,
  BarChart3,
  Bell,
  Bot,
  Building2,
  Calendar,
  CheckSquare,
  ChevronDown,
  ChevronRight,
  Compass,
  CreditCard,
  FileText,
  Globe,
  Headphones,
  HelpCircle,
  Kanban,
  LayoutDashboard,
  LayoutGrid,
  LogOut,
  Menu,
  MessageSquareText,
  Moon,
  PanelLeft,
  Plug,
  RefreshCw,
  Settings,
  ShieldCheck,
  SlidersHorizontal,
  Store,
  Sun,
  Target,
  Ticket,
  UserCheck,
  Users,
  Wallet,
  Wrench,
  X,
} from 'lucide-react'
import { Avatar, Badge, Button, Dropdown, Modal, SkeletonCard, SkeletonTable } from '@/components/ui'
import { NotificationBell } from '@/components/notifications/NotificationBell'
import { usePermission } from '@/hooks/usePermission'
import { hasFeatureEntitlement } from '@/services/entitlementService'
import { DEMO_PERSONAS, getRoleLabel, isAgentRole, isInternalSupportRole, isStaffRole, normalizeRole } from '@/utils/domain/permissions'
import { useAuthStore } from '@/store/authStore'
import { useFinanceStore } from '@/store/financeStore'
import { useNotificationStore } from '@/store/notificationStore'
import { usePlatformStore } from '@/store/platformStore'
import { useTicketStore } from '@/store/ticketStore'
import { useUserStore } from '@/store/userStore'
import { cn } from '@/utils/helpers/cn'
import { getSlaStatus } from '@/utils/domain/sla'

function buildNavItems({ role, companyId, can, queueCount, approvalCount, unreadNotifCount }) {
  const canonical = normalizeRole(role)
  const hasFeature = (mod) => hasFeatureEntitlement(companyId, mod)
  if (canonical === 'SUPER_ADMIN') {
    return [
      {
        id: 'platform_overview',
        groupLabel: 'Platform Overview',
        icon: LayoutDashboard,
        children: [
          { to: '/superadmin', label: 'Dashboard', icon: LayoutDashboard, end: true },
          { to: '/superadmin/analytics', label: 'Platform Analytics', icon: BarChart3 },
        ],
      },
      {
        id: 'business_management',
        groupLabel: 'Business Management',
        icon: Store,
        children: [
          { to: '/superadmin/companies', label: 'Business Owners', icon: Store },
          { to: '/superadmin/leads', label: 'Leads Pipeline', icon: Target },
          { to: '/superadmin/usage', label: 'Usage Monitoring', icon: Activity },
        ],
      },
      {
        id: 'billing_subscriptions',
        groupLabel: 'Billing & Subscriptions',
        icon: CreditCard,
        children: [
          { to: '/superadmin/plans', label: 'Subscription Plans', icon: LayoutGrid },
          { to: '/superadmin/subscriptions', label: 'Subscriptions', icon: CreditCard },
          { to: '/superadmin/approvals', label: 'Subscription Approvals', icon: CheckSquare },
          { to: '/superadmin/finance', label: 'Billing & Payments', icon: Wallet },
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
          { to: '/superadmin/integrations', label: 'Platform Integrations', icon: Plug },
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
      { header: 'ADMINISTRATOR' },
      { to: '/owner/branches', label: 'Branches', icon: Store },
      { to: '/owner/integrations', label: 'Integrations', icon: Plug },
      { to: '/owner/business-settings', label: 'Business Settings', icon: Settings },
      { to: '/owner/users', label: 'Roles & Permissions', icon: ShieldCheck },
      { to: '/owner/team', label: 'Team Management', icon: Users },
      { to: '/owner/subscription', label: 'Subscription & Trial', icon: CreditCard },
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

function getGreeting() {
  const hr = new Date().getHours()
  if (hr < 12) return 'Good Morning'
  if (hr < 17) return 'Good Afternoon'
  return 'Good Evening'
}

function getFormattedToday() {
  return new Date().toLocaleDateString('en-IN', {
    weekday: 'short',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })
}

export function AppLayout() {
  const location = useLocation()
  const navigate = useNavigate()
  const shouldReduceMotion = useReducedMotion()
  const { can } = usePermission()

  const currentUser = useAuthStore((s) => s.currentUser)
  const logout = useAuthStore((s) => s.logout)
  const switchRole = useAuthStore((s) => s.switchRole)
  const updateCurrentUser = useAuthStore((s) => s.updateCurrentUser)
  const tickets = useTicketStore((s) => s.tickets)
  const checkSlaRisks = useTicketStore((s) => s.checkSlaRisks)
  const runAutoReviewChecks = useTicketStore((s) => s.runAutoReviewChecks)
  const approvals = useTicketStore((s) => s.approvals)
  const companies = useUserStore((s) => s.companies)
  const setAvailability = useUserStore((s) => s.setAvailability)
  const getTicketSettings = useFinanceStore((s) => s.getTicketSettings)
  const ticketSettingsMap = useFinanceStore((s) => s.ticketSettings)
  const recordModuleAccess = usePlatformStore((s) => s.recordModuleAccess)
  const notifications = useNotificationStore((s) => s.notifications)
  const getNotifsForUser = useNotificationStore((s) => s.getForUser)

  const unreadNotifCount = useMemo(() => {
    if (!currentUser) return 0
    return getNotifsForUser(currentUser).filter((n) => !n.read).length
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentUser, notifications, getNotifsForUser])

  useEffect(() => {
    const r = normalizeRole(currentUser?.role)
    if (!currentUser || r === 'SUPER_ADMIN' || r === 'PLATFORM_SUPPORT' || isInternalSupportRole(r)) return
    checkSlaRisks(currentUser.companyId)
    runAutoReviewChecks(currentUser.companyId)
    const id = setInterval(() => {
      checkSlaRisks(currentUser.companyId)
      runAutoReviewChecks(currentUser.companyId)
    }, 30000)
    return () => clearInterval(id)
  }, [currentUser, checkSlaRisks, runAutoReviewChecks])

  useEffect(() => {
    if (
      !currentUser ||
      !currentUser.companyId ||
      ['platform', 'internal'].includes(currentUser.companyId)
    ) {
      return
    }
    const p = location.pathname
    const mod = p.includes('kanban')
      ? 'Kanban Board'
      : p.includes('approvals')
      ? 'Manager L2-to-L1 Escalation Approvals'
      : p.includes('canned')
      ? 'Canned Replies & Macros'
      : p.includes('settings')
      ? 'Business Hours & Holidays'
      : p.includes('audit')
      ? 'Audit Logs'
      : 'Ticket Queue & Triage'
    recordModuleAccess(currentUser.companyId, mod)
  }, [location.pathname, currentUser, recordModuleAccess])

  useEffect(() => {
    const r = normalizeRole(currentUser?.role, currentUser?.tier)
    if (!currentUser || (!isAgentRole(r) && r !== 'MANAGER')) return
    let timer = null
    const resetIdle = () => {
      if (timer) clearTimeout(timer)
      if (currentUser.availability === 'online') {
        timer = setTimeout(() => {
          setAvailability(currentUser.id, 'offline')
          updateCurrentUser({ availability: 'offline' })
        }, 5 * 60 * 1000)
      }
    }
    resetIdle()
    window.addEventListener('mousemove', resetIdle)
    window.addEventListener('keydown', resetIdle)
    return () => {
      if (timer) clearTimeout(timer)
      window.removeEventListener('mousemove', resetIdle)
      window.removeEventListener('keydown', resetIdle)
    }
  }, [currentUser, setAvailability, updateCurrentUser])

  const [collapsed, setCollapsed] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)
  const [expandedGroups, setExpandedGroups] = useState({
    platform_overview: true,
  })
  const toggleGroup = (groupId) =>
    setExpandedGroups((prev) => (prev[groupId] ? {} : { [groupId]: true }))
  const [slaAlertsOpen, setSlaAlertsOpen] = useState(false)
  const [roleModalOpen, setRoleModalOpen] = useState(false)
  const [tourOpen, setTourOpen] = useState(false)
  const [tourStep, setTourStep] = useState(0)
  const [darkMode, setDarkMode] = useState(() => {
    try {
      return localStorage.getItem('askeva-theme') === 'dark'
    } catch {
      return false
    }
  })
  const slaRef = useRef(null)

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode)
    try {
      localStorage.setItem('askeva-theme', darkMode ? 'dark' : 'light')
    } catch {
      // ignore storage error
    }
  }, [darkMode])

  useEffect(() => {
    if (!slaAlertsOpen) return
    const handleOut = (e) => {
      if (slaRef.current && !slaRef.current.contains(e.target)) setSlaAlertsOpen(false)
    }
    document.addEventListener('mousedown', handleOut)
    return () => document.removeEventListener('mousedown', handleOut)
  }, [slaAlertsOpen])

  const companyName = useMemo(() => {
    if (!currentUser) return ''
    const r = normalizeRole(currentUser.role)
    if (r === 'SUPER_ADMIN') return 'AskEva Platform'
    if (r === 'PLATFORM_SUPPORT') return 'AskEva Platform Support'
    if (isInternalSupportRole(r)) return 'AskEva Internal Support'
    return companies.find((c) => c.id === currentUser.companyId)?.name || 'Workspace'
  }, [companies, currentUser])

  const queueCount = useMemo(() => {
    if (!currentUser) return 0
    return tickets.filter((t) => t.companyId === currentUser.companyId && t.status === 'new').length
  }, [tickets, currentUser])

  const approvalCount = useMemo(() => {
    if (!currentUser) return 0
    return approvals.filter((a) => a.companyId === currentUser.companyId && a.status === 'pending').length
  }, [approvals, currentUser])

  const slaAlerts = useMemo(() => {
    if (!currentUser) return []
    const role = normalizeRole(currentUser.role, currentUser.tier)
    if (role === 'SUPER_ADMIN' || role === 'PLATFORM_SUPPORT' || isInternalSupportRole(role)) return []
    const scoped = isAgentRole(role)
      ? tickets.filter((t) => t.companyId === currentUser.companyId && t.assigneeId === currentUser.id)
      : tickets.filter((t) => t.companyId === currentUser.companyId)

    return scoped
      .filter((t) => !['resolved', 'closed'].includes(t.status))
      .map((t) => ({ ticket: t, sla: getSlaStatus(t) }))
      .filter(({ sla }) => sla.riskLevel === 'breached' || sla.riskLevel === 'critical' || sla.riskLevel === 'warning')
      .sort((a, b) => a.sla.remainingMs - b.sla.remainingMs)
      .slice(0, 6)
  }, [tickets, currentUser])

  const criticalAlertCount = slaAlerts.filter(
    ({ sla }) => sla.riskLevel === 'breached' || sla.riskLevel === 'critical'
  ).length

  const navItems = useMemo(
    () =>
      buildNavItems({
        role: currentUser?.role,
        companyId: currentUser?.companyId,
        can,
        queueCount,
        approvalCount,
        unreadNotifCount,
      }),
    [currentUser?.role, currentUser?.companyId, can, queueCount, approvalCount, unreadNotifCount]
  )

  useEffect(() => {
    const activeGroup = navItems.find(
      (item) =>
        item.children &&
        item.children.some((c) =>
          c.end ? location.pathname === c.to : location.pathname.startsWith(c.to)
        )
    )
    if (activeGroup) {
      setExpandedGroups({ [activeGroup.id]: true })
    }
  }, [location.pathname, navItems])

  const firstName = currentUser?.name?.split(' ')[0] || 'User'

  const openTicketById = (ticketId) => {
    setSlaAlertsOpen(false)
    if (!currentUser) return
    const role = normalizeRole(currentUser.role, currentUser.tier)
    const q = `?ticket=${encodeURIComponent(ticketId)}`
    if (role === 'BUSINESS_OWNER') navigate(`/owner/tickets${q}`)
    else if (role === 'MANAGER') navigate(`/manager/kanban${q}`)
    else if (role === 'L1_AGENT') navigate(`/l1${q}`)
    else if (role === 'L2_AGENT') navigate(`/l2${q}`)
    else if (role === 'SUPER_ADMIN') navigate(`/superadmin/companies`)
  }

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  const renderSidebarContent = (isMobile = false) => {
    const isIconOnly = !isMobile && collapsed
    const canonical = normalizeRole(currentUser?.role)
    const isSuper = canonical === 'SUPER_ADMIN'
    const applyTenantBrand = isStaffRole(canonical) && currentUser?.companyId
    const tSettings = applyTenantBrand ? getTicketSettings(currentUser.companyId) : null
    const brandCfg = tSettings?.brandingSettings || {}
    const profileCfg = tSettings?.businessProfile || {}
    const sideCfg = tSettings?.sidebarSettings || {}
    const logoSrc =
      applyTenantBrand && (profileCfg.logoUrl || brandCfg.logoUrl)
        ? profileCfg.logoUrl || brandCfg.logoUrl
        : '/askeva-logo.png'
    const displayBrandName =
      applyTenantBrand && brandCfg.crmDisplayName ? brandCfg.crmDisplayName : 'ASK EVA'
    const displayTagline = applyTenantBrand
      ? brandCfg.sidebarTagline || companyName
      : isSuper
      ? 'Ticketing Cloud'
      : companyName
    const customSidebarStyle =
      applyTenantBrand && brandCfg.sidebarBgColor
        ? {
            background: brandCfg.sidebarBgColor,
            color: sideCfg.textColor || brandCfg.sidebarTextColor || '#FFFFFF',
          }
        : undefined

    void ticketSettingsMap

    return (
      <div
        className="app-layout-column askeva-sidebar-bg"
        style={customSidebarStyle}
      >
        {/* Brand Header */}
        <div className="app-layout-bar">
          <div className="row-lg-shrink">
            {(!applyTenantBrand || sideCfg.showLogo !== false) && (
              <img
                src={logoSrc}
                alt="Workspace Logo"
                className="app-layout-image"
              />
            )}
            {!isIconOnly && (
              <div className={cn('can-shrink', !isMobile && 'app-layout-block-not-mobile')}>
                {(!applyTenantBrand || sideCfg.showBusinessName !== false) && (
                  <div className="app-layout-display-brand-name-text">
                    {displayBrandName}
                  </div>
                )}
                {(!applyTenantBrand || sideCfg.showTagline !== false) && (
                  <div className="app-layout-display-tagline-text">{displayTagline}</div>
                )}
              </div>
            )}
          </div>
          {isMobile && (
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              aria-label="Close navigation"
              className="app-layout-close-navigation-button"
            >
              <X className="icon-lg" />
            </button>
          )}
        </div>

        {/* Navigation Links */}
        <nav className="app-layout-sidebar-navigation-nav askeva-sidebar-scroll" aria-label="Sidebar Navigation">
          {navItems.map((item, idx) => {
            if (item.children) {
              const GroupIcon = item.icon
              const isOpen = Boolean(expandedGroups[item.id])
              const hasActiveChild = item.children.some((c) =>
                c.end ? location.pathname === c.to : location.pathname.startsWith(c.to)
              )
              if (isIconOnly) {
                return (
                  <div key={item.id} className="app-layout-stack">
                    {item.children.map((child) => {
                      const ChildIcon = child.icon
                      const isActive = child.end
                        ? location.pathname === child.to
                        : location.pathname.startsWith(child.to)
                      return (
                        <NavLink
                          key={child.to}
                          to={child.to}
                          end={child.end}
                          className={cn(
                            'app-layout-link',
                            isActive ? 'app-layout-link-active' : 'app-layout-link-inactive'
                          )}
                        >
                          {isActive && (
                            <span className="app-layout-label askeva-sidebar-active" />
                          )}
                          <ChildIcon className="app-layout-child-icon" />
                        </NavLink>
                      )
                    })}
                  </div>
                )
              }
              return (
                <div key={item.id} className="pad-top">
                  <button
                    type="button"
                    onClick={() => toggleGroup(item.id)}
                    className={cn(
                      'app-layout-toggle-group-button',
                      hasActiveChild ? 'app-layout-toggle-group-button-active-child' : 'app-layout-toggle-group-button-not-active-child',
                      !isMobile && 'app-layout-toggle-group-button-not-mobile'
                    )}
                  >
                    <span className="app-layout-group-label">
                      <GroupIcon className="icon-sm-fixed" />
                      <span className="ellipsis">{item.groupLabel}</span>
                    </span>
                    {isOpen ? (
                      <ChevronDown className="icon-sm-fixed" />
                    ) : (
                      <ChevronRight className="icon-sm-fixed" />
                    )}
                  </button>
                  {isOpen && (
                    <div className="app-layout-stack-2">
                      {item.children.map((child) => {
                        const ChildIcon = child.icon
                        const isActive = child.end
                          ? location.pathname === child.to
                          : location.pathname.startsWith(child.to)
                        return (
                          <NavLink
                            key={child.to}
                            to={child.to}
                            end={child.end}
                            onClick={() => isMobile && setMobileOpen(false)}
                            className={cn(
                              'app-layout-label-link',
                              isActive
                                ? 'app-layout-link-active'
                                : 'app-layout-label-link-inactive',
                              !isMobile && 'app-layout-label-link-not-mobile'
                            )}
                          >
                            {isActive && (
                              <motion.span
                                layoutId={shouldReduceMotion ? undefined : 'activeNav'}
                                transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                                className="app-layout-label askeva-sidebar-active"
                              />
                            )}
                            <ChildIcon className="app-layout-child-icon-2" />
                            <span className={cn('app-layout-label-2', !isMobile && 'app-layout-block-not-mobile')}>
                              {child.label}
                            </span>
                          </NavLink>
                        )
                      })}
                    </div>
                  )}
                </div>
              )
            }

            if (item.header) {
              if (isIconOnly) return <div key={`hdr-${idx}`} className="app-layout-block" />
              return (
                <div
                  key={`hdr-${idx}`}
                  className={cn(
                    'app-layout-header-text',
                    idx === 0 && 'pad-top',
                    !isMobile && 'app-layout-block-not-mobile'
                  )}
                >
                  {item.header}
                </div>
              )
            }

            const Icon = item.icon
            const isActive = item.end
              ? location.pathname === item.to
              : location.pathname.startsWith(item.to)

            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={() => isMobile && setMobileOpen(false)}
                className={cn(
                  'app-layout-link-2',
                  isActive
                    ? 'app-layout-link-active'
                    : 'app-layout-label-link-inactive',
                  isIconOnly ? 'app-layout-link-2-icon-only' : !isMobile && 'app-layout-label-link-not-mobile'
                )}
              >
                {isActive && (
                  <motion.span
                    layoutId={shouldReduceMotion ? undefined : 'activeNav'}
                    transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                    className="app-layout-label askeva-sidebar-active"
                  />
                )}
                <Icon
                  className={cn(
                    'app-layout-child-icon-2',
                    isActive ? 'on-primary' : 'app-layout-icon-inactive'
                  )}
                />
                {!isIconOnly && (
                  <span className={cn('app-layout-label-2', !isMobile && 'app-layout-block-not-mobile')}>
                    {item.label}
                  </span>
                )}
                {!isIconOnly && typeof item.badge === 'number' && item.badge > 0 && (
                  <span
                    className={cn(
                      'app-layout-badge-label',
                      isActive ? 'app-layout-badge-label-active' : 'count-on-primary',
                      !isMobile && 'app-layout-badge-label-not-mobile'
                    )}
                  >
                    {item.badge}
                  </span>
                )}
              </NavLink>
            )
          })}
        </nav>

        {/* Bottom Actions */}
        {!isIconOnly && isSuper ? (
          <div className={cn('app-layout-reset-demo-data-stack', !isMobile && 'app-layout-block-not-mobile')}>
            <button
              type="button"
              onClick={() => usePlatformStore.getState().resetDemoData()}
              className="app-layout-reset-demo-data-button"
            >
              <RefreshCw className="icon-sm" />
              <span>Reset Demo Data</span>
            </button>
          </div>
        ) : !isIconOnly && normalizeRole(currentUser?.role) === 'BUSINESS_OWNER' ? null : (
          !isIconOnly && (
            <div className="app-layout-hi-block">
              <div
                className={cn(
                  'app-layout-hi-panel',
                  !isMobile && 'app-layout-toggle-group-button-not-mobile'
                )}
              >
                <div className="app-layout-icon-box">
                  <Bot className="icon-md" />
                </div>
                <div className="can-shrink">
                  <div className="app-layout-hi-text">
                    Hi {firstName}, I'm Eva
                  </div>
                  <div className="app-layout-support-assistant-text">
                    Your support assistant
                  </div>
                </div>
              </div>
            </div>
          )
        )}
      </div>
    )
  }

  const handleToggleDarkMode = (e) => {
    const next = !darkMode
    const btn = e.currentTarget
    const rect = btn.getBoundingClientRect()
    const x = rect.left + rect.width / 2
    const y = rect.top + rect.height / 2
    const maxRadius = Math.hypot(
      Math.max(x, window.innerWidth - x),
      Math.max(y, window.innerHeight - y)
    )

    if (typeof document.startViewTransition === 'function') {
      const transition = document.startViewTransition(() => {
        setDarkMode(next)
      })
      transition.ready.then(() => {
        document.documentElement.animate(
          {
            clipPath: [
              `circle(0px at ${x}px ${y}px)`,
              `circle(${maxRadius}px at ${x}px ${y}px)`,
            ],
          },
          {
            duration: 450,
            easing: 'ease-in-out',
            pseudoElement: '::view-transition-new(root)',
          }
        )
      })
    } else {
      setDarkMode(next)
    }
  }

  return (
    <div className="app-layout-row">
      {/* Desktop / Tablet Collapsible Sidebar */}
      <aside
        className={cn(
          'app-layout-aside',
          collapsed ? 'app-layout-aside-collapsed' : 'app-layout-aside-not-collapsed'
        )}
      >
        {renderSidebarContent(false)}
      </aside>

      {/* Mobile Drawer Sidebar */}
      <AnimatePresence>
        {mobileOpen && (
          <div className="app-layout-overlay">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileOpen(false)}
              className="modal-backdrop"
            />
            <motion.div
              initial={shouldReduceMotion ? { opacity: 0 } : { x: '-100%' }}
              animate={shouldReduceMotion ? { opacity: 1 } : { x: 0 }}
              exit={shouldReduceMotion ? { opacity: 0 } : { x: '-100%' }}
              transition={{ type: 'spring', stiffness: 320, damping: 32 }}
              className="app-layout-block-2"
            >
              {renderSidebarContent(true)}
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Main Column */}
      <div className="content-column">
        {/* Sticky Top CRM Navbar */}
        <header className="app-layout-first-name-header">
          <div className="row-lg-shrink">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open menu"
              className="app-layout-open-menu-button"
            >
              <Menu className="icon-md" />
            </button>
            <button
              type="button"
              onClick={() => setCollapsed((c) => !c)}
              aria-label="Toggle sidebar width"
              className="app-layout-toggle-sidebar-width-button"
            >
              <PanelLeft className="icon-md" />
            </button>
            <div className="can-shrink">
              <h1 className="app-layout-first-name-title">
                {getGreeting()}, <span className="text-primary">{firstName}</span>
              </h1>
            </div>
          </div>

          <div className="app-layout-view-tour-row">
            {/* View Tour Button (All Workspaces) */}
            <button
              type="button"
              onClick={() => {
                setTourStep(0)
                setTourOpen(true)
              }}
              className="app-layout-view-tour-button"
            >
              <Compass className="icon-sm" />
              <span>View Tour</span>
            </button>

            {/* Agent Availability Selector */}
            {(isAgentRole(normalizeRole(currentUser?.role, currentUser?.tier)) ||
              normalizeRole(currentUser?.role) === 'MANAGER') && (
              <Dropdown
                trigger={
                  <button
                    type="button"
                    aria-label="Agent availability"
                    className="app-layout-agent-availability-button"
                  >
                    <span
                      className={cn(
                        'status-dot',
                        currentUser?.availability === 'online'
                          ? 'bar-success'
                          : currentUser?.availability === 'away'
                          ? 'bar-warning'
                          : currentUser?.availability === 'busy'
                          ? 'bar-danger'
                          : 'app-layout-label-not-busy'
                      )}
                    />
                    <span className="app-layout-label-3">{currentUser?.availability || 'online'}</span>
                    <ChevronDown className="app-layout-chevron-down-icon" />
                  </button>
                }
                items={[
                  { key: 'online', label: 'Online', dot: 'bar-success' },
                  { key: 'away', label: 'Away', dot: 'bar-warning' },
                  { key: 'busy', label: 'Busy', dot: 'bar-danger' },
                  { key: 'offline', label: 'Offline', dot: 'app-layout-label-not-busy' },
                ].map((opt) => ({
                  label: opt.label,
                  icon: <span className={cn('app-layout-label-4', opt.dot)} />,
                  onClick: () => {
                    setAvailability(currentUser.id, opt.key)
                    updateCurrentUser({ availability: opt.key })
                  },
                }))}
              />
            )}

            {/* Date Pill */}
            <div className="app-layout-panel">
              <Calendar className="icon-sm-primary-dark" />
              <span>{getFormattedToday()}</span>
            </div>

            {/* Quick Role Switch Modal Button */}
            <button
              type="button"
              onClick={() => setRoleModalOpen(true)}
              title="Switch Demo Role"
              aria-label="Switch Demo Role"
              className="app-layout-switch-demo-role-button"
            >
              <ArrowLeftRight className="icon-md" />
            </button>

            {/* SLA & Deadline Alerts Dropdown (Hidden on Super Admin side) */}
            {normalizeRole(currentUser?.role) !== 'SUPER_ADMIN' && (
              <div ref={slaRef} className="anchor">
                <button
                  type="button"
                  onClick={() => setSlaAlertsOpen((o) => !o)}
                  aria-label="SLA alerts"
                  title="SLA & Deadline Alerts"
                  className="app-layout-sla-alerts-button"
                >
                  <AlertTriangle className="icon-md" />
                  {criticalAlertCount > 0 && (
                    <span className="app-layout-label-5" />
                  )}
                </button>

                <AnimatePresence>
                  {slaAlertsOpen && (
                    <motion.div
                      initial={{ opacity: 0, y: -6, scale: 0.97 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: -6, scale: 0.97 }}
                      transition={{ duration: 0.15 }}
                      className="app-layout-sla-watchlist-box"
                    >
                      <div className="app-layout-sla-watchlist-bar">
                        <span className="app-layout-sla-watchlist-label">
                          SLA Watchlist
                        </span>
                        <Badge tone={criticalAlertCount > 0 ? 'rose' : 'amber'}>
                          {slaAlerts.length} tracked
                        </Badge>
                      </div>
                      <div className="app-layout-block-3">
                        {slaAlerts.length === 0 ? (
                          <div className="app-layout-open-tickets-healthy-text">
                            All open tickets are healthy within SLA.
                          </div>
                        ) : (
                          slaAlerts.map(({ ticket, sla }) => {
                            const isCritical = sla.riskLevel === 'breached' || sla.riskLevel === 'critical'
                            return (
                              <button
                                key={ticket.id}
                                type="button"
                                onClick={() => openTicketById(ticket.id)}
                                className={cn(
                                  'app-layout-open-ticket-id-button',
                                  isCritical && 'app-layout-open-ticket-id-button-critical'
                                )}
                              >
                                <div className="can-shrink">
                                  <div className="row-sm">
                                    <span className="text-code-small-bold-primary-dark">
                                      {ticket.id}
                                    </span>
                                    <Badge tone={isCritical ? 'rose' : 'amber'}>
                                      {sla.label}
                                    </Badge>
                                  </div>
                                  <p className="app-layout-title-text">
                                    {ticket.title}
                                  </p>
                                </div>
                              </button>
                            )
                          })
                        )}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            )}

            <NotificationBell />

            {/* Round Dark / Light Mode Toggle */}
            <button
              type="button"
              onClick={handleToggleDarkMode}
              aria-label={darkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
              title={darkMode ? 'Light Mode' : 'Dark Mode'}
              className="app-layout-toggle-dark-mode-button"
            >
              <span
                className={cn(
                  'app-layout-label-6',
                  darkMode ? 'app-layout-label-6-dark-mode' : 'app-layout-label-6-not-dark-mode'
                )}
              >
                {darkMode ? <Sun className="app-layout-sun-icon" /> : <Moon className="icon-md" />}
              </span>
            </button>

            <Dropdown
              trigger={
                <button
                  type="button"
                  className="app-layout-account-menu-button"
                  aria-label="Account menu"
                >
                  <Avatar name={currentUser?.name} size="sm" />
                  <div className="profile-summary">
                    <div className="app-layout-first-name-text">
                      {firstName}
                    </div>
                    <div className="app-layout-text">
                      {getRoleLabel(currentUser)}
                    </div>
                  </div>
                  <ChevronDown className="app-layout-chevron-down-icon-2" />
                </button>
              }
              items={[
                {
                  label: currentUser?.name || 'User',
                  badge: <Badge tone="indigo">{getRoleLabel(currentUser)}</Badge>,
                  disabled: true,
                },
                { divider: true },
                ...(normalizeRole(currentUser?.role) === 'BUSINESS_OWNER'
                  ? [
                      {
                        label: 'Business Profile',
                        icon: <Building2 className="icon-md" />,
                        onClick: () => navigate('/owner/settings/business-profile'),
                      },
                    ]
                  : []),
                {
                  label: 'Switch Role',
                  icon: <ArrowLeftRight className="icon-md" />,
                  onClick: () => setRoleModalOpen(true),
                },
                {
                  label: 'Sign out',
                  icon: <LogOut className="icon-md" />,
                  danger: true,
                  onClick: handleLogout,
                },
              ]}
            />
          </div>
        </header>

        {/* Page Content */}
        <main className="app-layout-main">
          <Suspense
            fallback={
              <div className="stack-lg">
                <div className="three-column-grid">
                  <SkeletonCard />
                  <SkeletonCard />
                  <SkeletonCard />
                </div>
                <SkeletonTable rows={4} cols={4} />
              </div>
            }
          >
            <motion.div
              key={location.pathname}
              initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.18, ease: 'easeOut' }}
            >
              <Outlet />
            </motion.div>
          </Suspense>
        </main>
      </div>

      {/* Workspace View Tour Floating Popover (Image 3 style) */}
      <AnimatePresence>
        {tourOpen && (() => {
          const TOUR_STEPS = [
            {
              title: 'Navigation & modules',
              body: `Switch between your ${getRoleLabel(currentUser)} modules and submodules from the left sidebar.`,
              posClass: 'app-layout-navigation-modules-pos',
            },
            {
              title: 'Navbar & quick controls',
              body: 'Toggle Dark/Light mode with the circular theme button, switch demo roles, or check notifications from the top bar.',
              posClass: 'app-layout-navbar-quick-controls-pos',
            },
            {
              title: 'Workspace actions & data',
              body: 'Manage tickets, filters, exports, and settings — all changes persist automatically across sessions.',
              posClass: 'app-layout-workspace-actions-data-pos',
            },
          ]
          const stepItem = TOUR_STEPS[tourStep] || TOUR_STEPS[0]
          return (
            <div className="app-layout-step-overlay">
              <div
                className="app-layout-tour-open-backdrop"
                onClick={() => setTourOpen(false)}
              />
              <motion.div
                key={tourStep}
                initial={{ opacity: 0, y: -8, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -8, scale: 0.96 }}
                transition={{ duration: 0.16 }}
                className={cn(
                  'app-layout-step-card',
                  stepItem.posClass
                )}
              >
                <div className="bar-gap">
                  <span className="app-layout-step-label">
                    STEP {tourStep + 1} OF {TOUR_STEPS.length}
                  </span>
                  <button
                    type="button"
                    onClick={() => setTourOpen(false)}
                    aria-label="Close tour"
                    className="app-layout-close-tour-button"
                  >
                    <X className="icon-md" />
                  </button>
                </div>

                <div className="field-stack">
                  <h3 className="section-title">{stepItem.title}</h3>
                  <p className="text-small-secondary-relaxed">{stepItem.body}</p>
                </div>

                <div className="app-layout-back-bar">
                  <div className="row-sm">
                    {TOUR_STEPS.map((_, idx) => (
                      <span
                        key={idx}
                        className={cn(
                          'app-layout-label-7',
                          tourStep === idx ? 'app-layout-label-7-tour-step' : 'app-layout-label-7-not-tour-step'
                        )}
                      />
                    ))}
                  </div>
                  <div className="row">
                    <Button
                      variant="secondary"
                      size="sm"
                      disabled={tourStep === 0}
                      onClick={() => setTourStep((s) => Math.max(0, s - 1))}
                    >
                      Back
                    </Button>
                    {tourStep < TOUR_STEPS.length - 1 ? (
                      <Button size="sm" onClick={() => setTourStep((s) => s + 1)}>
                        Next
                      </Button>
                    ) : (
                      <Button size="sm" onClick={() => setTourOpen(false)}>
                        Finish
                      </Button>
                    )}
                  </div>
                </div>
              </motion.div>
            </div>
          )
        })()}
      </AnimatePresence>

      {/* Quick Role Switch Modal */}
      <Modal
        open={roleModalOpen}
        onClose={() => setRoleModalOpen(false)}
        title="Switch Demo Role"
        size="sm"
      >
        <div className="half-grid-medium">
          {DEMO_PERSONAS.map((item) => {
            const active =
              normalizeRole(currentUser?.role, currentUser?.tier) === item.role
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => {
                  setRoleModalOpen(false)
                  switchRole(item.role, navigate, item.tier ? { tier: item.tier } : {})
                }}
                className={cn(
                  'app-layout-label-button',
                  active
                    ? 'app-layout-label-button-active'
                    : 'app-layout-label-button-inactive'
                )}
              >
                <div className="text-small-semibold">{item.label}</div>
                <div className="app-layout-current-role-text">
                  {active ? 'Current role' : 'Click to switch'}
                </div>
              </button>
            )
          })}
        </div>
      </Modal>
    </div>
  )
}
