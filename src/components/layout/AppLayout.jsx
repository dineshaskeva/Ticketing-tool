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
  Calendar,
  CheckSquare,
  ChevronDown,
  ChevronRight,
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
  PanelLeft,
  Plug,
  RefreshCw,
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
  X,
} from 'lucide-react'
import { Avatar, Badge, Dropdown, Modal, PriorityBadge, SearchInput, SkeletonCard, SkeletonTable, StatusBadge } from '@/components/ui'
import { NotificationBell } from '@/components/layout/NotificationBell'
import { usePermission } from '@/hooks/usePermission'
import { hasFeatureEntitlement } from '@/services/entitlementService'
import { DEMO_PERSONAS, getRoleLabel, isAgentRole, isInternalSupportRole, isStaffRole, normalizeRole } from '@/services/permissions'
import { useAuthStore } from '@/store/authStore'
import { useFinanceStore } from '@/store/financeStore'
import { useNotificationStore } from '@/store/notificationStore'
import { usePlatformStore } from '@/store/platformStore'
import { useTicketStore } from '@/store/ticketStore'
import { useUserStore } from '@/store/userStore'
import { cn } from '@/utils/cn'
import { getSlaStatus } from '@/utils/sla'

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
          { to: '/superadmin/owners', label: 'Business Owner Management', icon: UserCheck },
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
          { to: '/superadmin/trials', label: 'Trial Management', icon: Calendar },
          { to: '/superadmin/approvals', label: 'Subscription Approvals', icon: CheckSquare },
          { to: '/superadmin/payments', label: 'Payment Verification', icon: ShieldCheck },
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
        id: 'governance',
        groupLabel: 'Governance',
        icon: FileText,
        children: [
          { to: '/superadmin/audit', label: 'Audit Logs', icon: FileText },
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
        ],
      },
    ]
  }

  if (canonical === 'BUSINESS_OWNER') {
    return [
      { header: 'WORKSPACE OVERVIEW' },
      { to: '/owner', label: 'Dashboard', icon: LayoutDashboard, end: true },
      {
        id: 'owner_tickets',
        groupLabel: 'Tickets',
        icon: Ticket,
        children: [
          { to: '/owner/tickets', label: 'Ticket Lifecycle', icon: Ticket, end: true },
          { to: '/owner/tickets/calendar', label: 'Calendar', icon: Calendar },
        ],
      },
      { header: 'PEOPLE & ACCESS' },
      { to: '/owner/team', label: 'Team & Tiers', icon: Users },
      can('user.manageCustomers') && {
        id: 'owner_customers',
        groupLabel: 'Customer Management',
        icon: UserCheck,
        children: [
          { to: '/owner/customers', label: 'Customer', icon: UserCheck, end: true },
          { to: '/owner/customers/followups', label: 'Follow-ups', icon: Calendar },
        ],
      },
      { header: 'OPERATIONS & BILLING' },
      can('finance.company') && { to: '/owner/finance', label: 'Company Finance', icon: Wallet },
      { to: '/owner/settings', label: 'Ticket Settings', icon: SlidersHorizontal },
      { to: '/owner/business-settings', label: 'Business Settings', icon: Settings },
      { to: '/owner/subscription', label: 'Subscription & Trial', icon: CreditCard },
      { header: 'SUPPORT & GOVERNANCE' },
      { to: '/owner/help', label: 'ASKEVA Support', icon: HelpCircle },
      { to: '/owner/notifications', label: 'Notifications', icon: Bell, badge: unreadNotifCount },
      can('audit.view') && { to: '/owner/audit', label: 'Audit Log', icon: FileText },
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
          hasFeature('Kanban Board') && { to: '/manager/kanban', label: 'Kanban', icon: Kanban },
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
      hasFeature('Kanban Board') && { to: '/l1/kanban', label: 'Kanban', icon: Kanban },
      { to: '/l1/escalations', label: 'Escalation / Handoff', icon: ArrowLeftRight },
      { header: 'PRODUCTIVITY & ACCOUNT' },
      hasFeature('Canned Replies & Macros') && { to: '/l1/canned', label: 'Canned Replies', icon: MessageSquareText },
      { to: '/l1/notifications', label: 'Notifications', icon: Bell, badge: unreadNotifCount },
      { to: '/l1/profile', label: 'Profile / Availability', icon: UserCheck },
    ].filter(Boolean)
  }

  if (canonical === 'L2_AGENT') {
    return [
      { header: 'L2 SUPPORT WORKSPACE' },
      { to: '/l2', label: 'Dashboard', icon: LayoutDashboard, end: true },
      { to: '/l2/tickets', label: 'My Tickets', icon: Ticket },
      hasFeature('Kanban Board') && { to: '/l2/kanban', label: 'Kanban', icon: Kanban },
      { to: '/l2/handoff', label: 'L2-to-L1 Handoff', icon: ArrowLeftRight },
      { header: 'PRODUCTIVITY & ACCOUNT' },
      hasFeature('Canned Replies & Macros') && { to: '/l2/canned', label: 'Canned Replies', icon: MessageSquareText },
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
    const handleKey = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        const input = document.querySelector('input[data-global-search="true"]')
        if (input) {
          input.focus()
          setSearchFocused(true)
        }
      }
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [])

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
    owner_tickets: true,
    internal_dashboard: true,
    mgr_ticket_ops: true,
  })
  const toggleGroup = (groupId) =>
    setExpandedGroups((prev) => ({ [groupId]: !prev[groupId] }))
  const [globalSearch, setGlobalSearch] = useState('')
  const [searchFocused, setSearchFocused] = useState(false)
  const [slaAlertsOpen, setSlaAlertsOpen] = useState(false)
  const [roleModalOpen, setRoleModalOpen] = useState(false)
  const slaRef = useRef(null)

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

  const flatNavItems = navItems.flatMap((item) => (item.children ? item.children : [item]))
  const activeNav = flatNavItems.find(
    (item) =>
      item.to &&
      (item.end ? location.pathname === item.to : location.pathname.startsWith(item.to))
  )
  const pageTitle = activeNav?.label || 'Workspace'
  const firstName = currentUser?.name?.split(' ')[0] || 'User'

  const searchMatches = useMemo(() => {
    const q = globalSearch.trim().toLowerCase()
    if (!q || !currentUser) return []
    const role = normalizeRole(currentUser.role, currentUser.tier)
    if (role === 'SUPER_ADMIN' || role === 'PLATFORM_SUPPORT' || isInternalSupportRole(role)) return []
    const scoped = tickets.filter((t) => t.companyId === currentUser.companyId)
    return scoped
      .filter((t) => t.id.toLowerCase().includes(q) || t.title.toLowerCase().includes(q))
      .slice(0, 6)
  }, [globalSearch, tickets, currentUser])

  const openTicketById = (ticketId) => {
    setGlobalSearch('')
    setSearchFocused(false)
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

  const handleSearchKeyDown = (e) => {
    if (e.key === 'Enter' && searchMatches.length > 0) {
      e.preventDefault()
      openTicketById(searchMatches[0].id)
    }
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
    const sideCfg = tSettings?.sidebarSettings || {}
    const logoSrc = applyTenantBrand && brandCfg.logoUrl ? brandCfg.logoUrl : '/askeva-logo.png'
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
        className="flex flex-col h-full askeva-sidebar-bg text-white border-r border-emerald-700/20"
        style={customSidebarStyle}
      >
        {/* Brand Header */}
        <div className="h-16 px-4 flex items-center justify-between border-b border-white/15 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            {(!applyTenantBrand || sideCfg.showLogo !== false) && (
              <img
                src={logoSrc}
                alt="Workspace Logo"
                className="w-9 h-9 rounded-xl object-cover shrink-0 shadow-sm border border-white/25 bg-white/10"
              />
            )}
            {!isIconOnly && (
              <div className={cn('min-w-0', !isMobile && 'hidden lg:block')}>
                {(!applyTenantBrand || sideCfg.showBusinessName !== false) && (
                  <div className="text-sm font-bold tracking-tight truncate">
                    {displayBrandName}
                  </div>
                )}
                {(!applyTenantBrand || sideCfg.showTagline !== false) && (
                  <div className="text-[11px] opacity-85 truncate">{displayTagline}</div>
                )}
              </div>
            )}
          </div>
          {!isMobile && !isIconOnly && (
            <button
              type="button"
              onClick={() => setCollapsed(true)}
              aria-label="Collapse sidebar"
              className="hidden lg:inline-flex p-1.5 rounded-lg text-white/80 hover:text-white hover:bg-white/15 transition-colors cursor-pointer"
            >
              <PanelLeft className="w-4 h-4" />
            </button>
          )}
          {isMobile && (
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              aria-label="Close navigation"
              className="p-1.5 rounded-lg text-emerald-100 hover:text-white hover:bg-white/10"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>

        {/* Navigation Links */}
        <nav className="askeva-sidebar-scroll flex-1 overflow-y-auto px-3 py-4 space-y-1" aria-label="Sidebar Navigation">
          {navItems.map((item, idx) => {
            if (item.children) {
              const GroupIcon = item.icon
              const isOpen = expandedGroups[item.id] !== false
              const hasActiveChild = item.children.some((c) =>
                c.end ? location.pathname === c.to : location.pathname.startsWith(c.to)
              )
              if (isIconOnly) {
                return (
                  <div key={item.id} className="space-y-1 py-1 border-b border-white/10 last:border-b-0">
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
                            'relative flex items-center justify-center px-3 py-2 rounded-xl transition-colors',
                            isActive ? 'text-white font-semibold' : 'text-white/85 hover:text-white hover:bg-white/10'
                          )}
                        >
                          {isActive && (
                            <span className="absolute inset-0 rounded-xl askeva-sidebar-active shadow-sm -z-0" />
                          )}
                          <ChildIcon className="w-4 h-4 relative z-10" />
                        </NavLink>
                      )
                    })}
                  </div>
                )
              }
              return (
                <div key={item.id} className="pt-1">
                  <button
                    type="button"
                    onClick={() => toggleGroup(item.id)}
                    className={cn(
                      'w-full flex items-center justify-between px-3 py-2 rounded-xl text-[11px] font-bold uppercase tracking-wider transition-colors cursor-pointer',
                      hasActiveChild ? 'text-white bg-white/10' : 'text-white/75 hover:text-white hover:bg-white/10',
                      !isMobile && 'hidden lg:flex'
                    )}
                  >
                    <span className="flex items-center gap-2 truncate">
                      <GroupIcon className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate">{item.groupLabel}</span>
                    </span>
                    {isOpen ? (
                      <ChevronDown className="w-3.5 h-3.5 shrink-0" />
                    ) : (
                      <ChevronRight className="w-3.5 h-3.5 shrink-0" />
                    )}
                  </button>
                  {isOpen && (
                    <div className="mt-1 space-y-0.5 pl-2">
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
                              'relative flex items-center gap-2.5 px-3 py-2 rounded-xl text-[12.5px] font-medium transition-colors',
                              isActive
                                ? 'text-white font-semibold'
                                : 'text-white/90 hover:text-white hover:bg-white/10',
                              !isMobile && 'md:justify-center lg:justify-start'
                            )}
                          >
                            {isActive && (
                              <motion.span
                                layoutId={shouldReduceMotion ? undefined : 'activeNav'}
                                transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                                className="absolute inset-0 rounded-xl askeva-sidebar-active shadow-sm -z-0"
                              />
                            )}
                            <ChildIcon className="w-4 h-4 shrink-0 relative z-10" />
                            <span className={cn('relative z-10 flex-1 truncate', !isMobile && 'hidden lg:block')}>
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
              if (isIconOnly) return <div key={`hdr-${idx}`} className="my-2 border-t border-white/15" />
              return (
                <div
                  key={`hdr-${idx}`}
                  className={cn(
                    'px-3 pt-4 pb-1.5 text-[10px] font-bold uppercase tracking-wider text-white/70',
                    idx === 0 && 'pt-1',
                    !isMobile && 'hidden lg:block'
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
                  'relative flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-[13px] font-medium transition-colors',
                  isActive
                    ? 'text-white font-semibold'
                    : 'text-white/90 hover:text-white hover:bg-white/10',
                  isIconOnly ? 'justify-center' : !isMobile && 'md:justify-center lg:justify-start'
                )}
              >
                {isActive && (
                  <motion.span
                    layoutId={shouldReduceMotion ? undefined : 'activeNav'}
                    transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                    className="absolute inset-0 rounded-xl askeva-sidebar-active shadow-sm -z-0"
                  />
                )}
                <Icon
                  className={cn(
                    'w-4 h-4 shrink-0 relative z-10',
                    isActive ? 'text-white' : 'text-white/85'
                  )}
                />
                {!isIconOnly && (
                  <span className={cn('relative z-10 flex-1 truncate', !isMobile && 'hidden lg:block')}>
                    {item.label}
                  </span>
                )}
                {!isIconOnly && typeof item.badge === 'number' && item.badge > 0 && (
                  <span
                    className={cn(
                      'relative z-10 min-w-[20px] h-5 px-1.5 rounded-full text-[11px] font-semibold inline-flex items-center justify-center',
                      isActive ? 'bg-white text-brand-700' : 'bg-white/20 text-white',
                      !isMobile && 'hidden lg:inline-flex'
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
          <div className={cn('p-3.5 border-t border-white/15 space-y-2 shrink-0', !isMobile && 'hidden lg:block')}>
            <button
              type="button"
              onClick={() => usePlatformStore.getState().resetDemoData()}
              className="w-full py-2 px-3 rounded-xl bg-white/10 hover:bg-white/20 border border-white/25 text-xs font-semibold text-white flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Reset Demo Data</span>
            </button>
          </div>
        ) : !isIconOnly && normalizeRole(currentUser?.role) === 'BUSINESS_OWNER' ? (
          <div className={cn('p-3.5 border-t border-white/15 space-y-2 shrink-0', !isMobile && 'hidden lg:block')}>
            <button
              type="button"
              onClick={() => navigate('/portal')}
              className="w-full py-2 px-3 rounded-xl bg-white/15 hover:bg-white/25 border border-white/30 text-xs font-semibold text-white flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <Globe className="w-3.5 h-3.5" />
              <span>Public Support Portal</span>
            </button>
          </div>
        ) : (
          !isIconOnly && (
            <div className="p-3.5 border-t border-white/10 bg-black/15 shrink-0">
              <div
                className={cn(
                  'p-2.5 rounded-xl bg-white/10 border border-white/15 flex items-center gap-2.5',
                  !isMobile && 'hidden lg:flex'
                )}
              >
                <div className="w-8 h-8 rounded-full bg-white/20 border border-white/30 text-white flex items-center justify-center shrink-0">
                  <Bot className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <div className="text-[11px] font-semibold text-white truncate">
                    Hi {firstName}, I'm Eva
                  </div>
                  <div className="text-[10px] text-white/80 truncate">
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

  return (
    <div className="min-h-screen bg-[#EEF8EC] flex">
      {/* Desktop / Tablet Collapsible Sidebar */}
      <aside
        className={cn(
          'hidden md:block shrink-0 sticky top-0 h-screen z-30 transition-all duration-200',
          collapsed ? 'w-[78px]' : 'md:w-[78px] lg:w-[256px]'
        )}
      >
        {renderSidebarContent(false)}
      </aside>

      {/* Mobile Drawer Sidebar */}
      <AnimatePresence>
        {mobileOpen && (
          <div className="fixed inset-0 z-50 md:hidden flex">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileOpen(false)}
              className="fixed inset-0 bg-slate-900/40 backdrop-blur-[2px]"
            />
            <motion.div
              initial={shouldReduceMotion ? { opacity: 0 } : { x: '-100%' }}
              animate={shouldReduceMotion ? { opacity: 1 } : { x: 0 }}
              exit={shouldReduceMotion ? { opacity: 0 } : { x: '-100%' }}
              transition={{ type: 'spring', stiffness: 320, damping: 32 }}
              className="relative z-10 w-64 h-full"
            >
              {renderSidebarContent(true)}
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Main Column */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Sticky Top CRM Navbar */}
        <header className="sticky top-0 z-20 h-16 bg-white/95 backdrop-blur-md border-b border-ink-900/10 px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open menu"
              className="md:hidden p-2 rounded-lg text-slate-600 hover:bg-slate-100 border border-slate-200"
            >
              <Menu className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setCollapsed((c) => !c)}
              aria-label="Toggle sidebar width"
              className="hidden lg:flex w-8 h-8 rounded-lg border border-slate-200 bg-white items-center justify-center text-slate-600 hover:text-ink-900 hover:border-brand-300 shrink-0 transition-colors cursor-pointer"
            >
              <PanelLeft className="w-4 h-4" />
            </button>
            <div className="min-w-0">
              <h1 className="text-base sm:text-lg font-bold text-ink-900 truncate leading-tight">
                {getGreeting()}, <span className="text-brand-600">{firstName}</span>
              </h1>
              <div className="flex items-center gap-1.5 text-[11px] truncate">
                <span className="px-1.5 py-0.2 rounded bg-brand-100 text-brand-800 border border-brand-200 font-semibold uppercase tracking-wider text-[10px]">
                  {getRoleLabel(currentUser)}
                </span>
                <span className="text-slate-300">•</span>
                <span className="text-slate-500 truncate">
                  {pageTitle} · {companyName}
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-2.5">
            {/* Global Search */}
            <div className="relative hidden xl:block w-56">
              <SearchInput
                data-global-search="true"
                value={globalSearch}
                onChange={setGlobalSearch}
                onFocus={() => setSearchFocused(true)}
                onBlur={() => setTimeout(() => setSearchFocused(false), 180)}
                onKeyDown={handleSearchKeyDown}
                placeholder="Search #ASK-101 (Ctrl+K)..."
              />
              <AnimatePresence>
                {searchFocused && globalSearch.trim().length > 0 && (
                  <motion.div
                    initial={{ opacity: 0, y: -4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    transition={{ duration: 0.14 }}
                    className="absolute left-0 right-0 mt-1.5 rounded-xl bg-white border border-slate-200 shadow-xl z-50 overflow-hidden"
                  >
                    {searchMatches.length === 0 ? (
                      <div className="px-4 py-3 text-xs text-slate-500">
                        No matching tickets found.
                      </div>
                    ) : (
                      <div className="divide-y divide-slate-100 max-h-72 overflow-y-auto">
                        {searchMatches.map((t) => (
                          <button
                            key={t.id}
                            type="button"
                            onMouseDown={() => openTicketById(t.id)}
                            className="w-full text-left px-3.5 py-2.5 hover:bg-brand-50/60 flex items-center justify-between gap-2"
                          >
                            <div className="min-w-0">
                              <div className="flex items-center gap-2">
                                <span className="font-mono text-xs font-semibold text-brand-700">
                                  {t.id}
                                </span>
                                <PriorityBadge priority={t.priority} />
                              </div>
                              <p className="text-xs text-slate-700 truncate mt-0.5">{t.title}</p>
                            </div>
                            <StatusBadge status={t.status} />
                          </button>
                        ))}
                      </div>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Agent Availability Selector */}
            {(isAgentRole(normalizeRole(currentUser?.role, currentUser?.tier)) ||
              normalizeRole(currentUser?.role) === 'MANAGER') && (
              <Dropdown
                trigger={
                  <button
                    type="button"
                    aria-label="Agent availability"
                    className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-brand-50 text-xs font-medium text-ink-900 transition-colors cursor-pointer"
                  >
                    <span
                      className={cn(
                        'w-2 h-2 rounded-full',
                        currentUser?.availability === 'online'
                          ? 'bg-emerald-500'
                          : currentUser?.availability === 'away'
                          ? 'bg-amber-500'
                          : currentUser?.availability === 'busy'
                          ? 'bg-rose-500'
                          : 'bg-slate-400'
                      )}
                    />
                    <span className="capitalize">{currentUser?.availability || 'online'}</span>
                    <ChevronDown className="w-3 h-3 text-slate-400" />
                  </button>
                }
                items={[
                  { key: 'online', label: 'Online', dot: 'bg-emerald-500' },
                  { key: 'away', label: 'Away', dot: 'bg-amber-500' },
                  { key: 'busy', label: 'Busy', dot: 'bg-rose-500' },
                  { key: 'offline', label: 'Offline', dot: 'bg-slate-400' },
                ].map((opt) => ({
                  label: opt.label,
                  icon: <span className={cn('w-2 h-2 rounded-full inline-block', opt.dot)} />,
                  onClick: () => {
                    setAvailability(currentUser.id, opt.key)
                    updateCurrentUser({ availability: opt.key })
                  },
                }))}
              />
            )}

            {/* Date Pill */}
            <div className="hidden lg:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-brand-100/70 border border-brand-200 text-xs font-semibold text-brand-800 shrink-0">
              <Calendar className="w-3.5 h-3.5 text-brand-700" />
              <span>{getFormattedToday()}</span>
            </div>

            {/* Quick Role Switch Modal Button */}
            <button
              type="button"
              onClick={() => setRoleModalOpen(true)}
              title="Switch Demo Role"
              aria-label="Switch Demo Role"
              className="p-2 rounded-lg text-slate-500 hover:text-ink-900 hover:bg-brand-50 border border-transparent hover:border-brand-200 transition-colors"
            >
              <ArrowLeftRight className="w-4 h-4" />
            </button>

            {/* SLA & Deadline Alerts Dropdown */}
            <div ref={slaRef} className="relative">
              <button
                type="button"
                onClick={() => setSlaAlertsOpen((o) => !o)}
                aria-label="SLA alerts"
                title="SLA & Deadline Alerts"
                className="relative p-2 rounded-lg text-slate-500 hover:text-ink-900 hover:bg-amber-50 transition-colors"
              >
                <AlertTriangle className="w-4 h-4" />
                {criticalAlertCount > 0 && (
                  <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-rose-500 ring-2 ring-white" />
                )}
              </button>

              <AnimatePresence>
                {slaAlertsOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: -6, scale: 0.97 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -6, scale: 0.97 }}
                    transition={{ duration: 0.15 }}
                    className="absolute right-0 mt-2 w-80 rounded-xl bg-white border border-slate-200 shadow-xl z-50 overflow-hidden"
                  >
                    <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
                      <span className="text-xs font-bold uppercase tracking-wider text-ink-900">
                        SLA Watchlist
                      </span>
                      <Badge tone={criticalAlertCount > 0 ? 'rose' : 'amber'}>
                        {slaAlerts.length} tracked
                      </Badge>
                    </div>
                    <div className="max-h-72 overflow-y-auto divide-y divide-slate-100">
                      {slaAlerts.length === 0 ? (
                        <div className="p-5 text-center text-xs text-slate-500">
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
                                'w-full text-left px-4 py-3 hover:bg-slate-50 transition-colors flex items-start justify-between gap-2',
                                isCritical && 'bg-[#fff1ee]/70'
                              )}
                            >
                              <div className="min-w-0">
                                <div className="flex items-center gap-1.5">
                                  <span className="font-mono text-xs font-bold text-brand-700">
                                    {ticket.id}
                                  </span>
                                  <Badge tone={isCritical ? 'rose' : 'amber'}>
                                    {sla.label}
                                  </Badge>
                                </div>
                                <p className="text-xs text-slate-700 truncate mt-1">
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

            <NotificationBell />

            <Dropdown
              trigger={
                <button
                  type="button"
                  className="flex items-center gap-2 pl-1 pr-2 py-1 rounded-xl hover:bg-brand-50 transition-colors"
                  aria-label="Account menu"
                >
                  <Avatar name={currentUser?.name} size="sm" />
                  <div className="hidden sm:block text-left leading-tight">
                    <div className="text-xs font-semibold text-ink-900 truncate max-w-[110px]">
                      {firstName}
                    </div>
                    <div className="text-[11px] text-slate-500 truncate max-w-[110px]">
                      {getRoleLabel(currentUser)}
                    </div>
                  </div>
                  <ChevronDown className="w-3.5 h-3.5 text-slate-400 hidden sm:block" />
                </button>
              }
              items={[
                {
                  label: currentUser?.name || 'User',
                  badge: <Badge tone="indigo">{getRoleLabel(currentUser)}</Badge>,
                  disabled: true,
                },
                { divider: true },
                {
                  label: 'Switch Role',
                  icon: <ArrowLeftRight className="w-4 h-4" />,
                  onClick: () => setRoleModalOpen(true),
                },
                {
                  label: 'Sign out',
                  icon: <LogOut className="w-4 h-4" />,
                  danger: true,
                  onClick: handleLogout,
                },
              ]}
            />
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 p-4 sm:p-6 w-full">
          <Suspense
            fallback={
              <div className="space-y-5">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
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

      {/* Quick Role Switch Modal */}
      <Modal
        open={roleModalOpen}
        onClose={() => setRoleModalOpen(false)}
        title="Switch Demo Role"
        description="Jump immediately into any role workspace while preserving all ticket & tenant state."
        size="sm"
      >
        <div className="grid grid-cols-2 gap-2.5">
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
                  'p-3 rounded-xl border text-left transition-all cursor-pointer',
                  active
                    ? 'bg-brand-100 border-brand-600 text-ink-900 font-semibold'
                    : 'bg-white border-slate-200 hover:border-brand-300 hover:bg-brand-50/40 text-slate-700'
                )}
              >
                <div className="text-xs font-semibold">{item.label}</div>
                <div className="text-[10px] text-slate-500 mt-0.5">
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
