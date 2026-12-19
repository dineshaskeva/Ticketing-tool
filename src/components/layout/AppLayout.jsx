import { useEffect, useMemo, useRef, useState } from 'react'
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import {
  AlertTriangle,
  ArrowLeftRight,
  BarChart3,
  Bot,
  Building2,
  Calendar,
  CheckSquare,
  ChevronDown,
  CreditCard,
  FileText,
  HelpCircle,
  Kanban,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquareText,
  PanelLeft,
  Shield,
  SlidersHorizontal,
  Ticket,
  TrendingUp,
  UserCheck,
  Users,
  Wallet,
  Wrench,
  X,
} from 'lucide-react'
import { Avatar, Badge, Dropdown, Modal, PriorityBadge, SearchInput, StatusBadge } from '@/components/ui'
import { NotificationBell } from '@/components/layout/NotificationBell'
import { RoleSwitcher } from '@/components/layout/RoleSwitcher'
import { usePermission } from '@/hooks/usePermission'
import { ROLE_LABELS, ROLES } from '@/services/permissions'
import { useAuthStore } from '@/store/authStore'
import { useTicketStore } from '@/store/ticketStore'
import { useUserStore } from '@/store/userStore'
import { cn } from '@/utils/cn'
import { getSlaStatus } from '@/utils/sla'

function buildNavItems({ role, can, queueCount, approvalCount }) {
  if (role === 'superadmin') {
    return [
      { to: '/superadmin', label: 'Dashboard', icon: LayoutDashboard, end: true },
      { to: '/superadmin/companies', label: 'Companies', icon: Building2 },
      { to: '/superadmin/admins', label: 'Admins', icon: Shield },
      { to: '/superadmin/leads', label: 'Leads', icon: TrendingUp },
      { to: '/superadmin/finance', label: 'Platform Finance', icon: Wallet },
      { to: '/superadmin/access', label: 'Access Control', icon: UserCheck },
    ]
  }

  if (role === 'admin') {
    return [
      { to: '/admin', label: 'Dashboard', icon: LayoutDashboard, end: true },
      { to: '/admin/team', label: 'Team', icon: Users },
      can('user.manageCustomers') && { to: '/admin/customers', label: 'Customers', icon: UserCheck },
      { to: '/admin/tickets', label: 'Tickets', icon: Ticket },
      can('finance.company') && { to: '/admin/finance', label: 'Company Finance', icon: Wallet },
      can('jira.configure') && { to: '/admin/jira', label: 'Jira Settings', icon: Wrench },
      { to: '/admin/settings', label: 'Ticket Settings', icon: SlidersHorizontal },
      { to: '/admin/subscription', label: 'Subscription', icon: CreditCard },
      { to: '/admin/help', label: 'Help Center', icon: HelpCircle },
      can('audit.view') && { to: '/admin/audit', label: 'Audit Log', icon: FileText },
    ].filter(Boolean)
  }

  if (role === 'manager' || role === 'tl') {
    return [
      { to: '/manager', label: 'Dashboard', icon: LayoutDashboard, end: true },
      { to: '/manager/queue', label: 'Tickets', icon: Ticket, badge: queueCount },
      { to: '/manager/kanban', label: 'Kanban', icon: Kanban },
      { to: '/manager/approvals', label: 'Approvals', icon: CheckSquare, badge: approvalCount },
      { to: '/manager/team', label: 'Team', icon: Users },
      can('user.manageCustomers') && { to: '/manager/customers', label: 'Customers', icon: UserCheck },
      can('reports.view') && { to: '/manager/reports', label: 'Reports', icon: BarChart3 },
      can('jira.configure') && { to: '/manager/jira', label: 'Jira Settings', icon: Wrench },
      { to: '/manager/settings', label: 'Ticket Settings', icon: SlidersHorizontal },
      can('audit.view') && { to: '/manager/audit', label: 'Audit Log', icon: FileText },
    ].filter(Boolean)
  }

  if (role === 'agent') {
    return [
      { to: '/agent', label: 'My Tickets', icon: Ticket, end: true },
      { to: '/agent/kanban', label: 'Kanban', icon: Kanban },
      { to: '/agent/canned', label: 'Canned Replies', icon: MessageSquareText },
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
  const tickets = useTicketStore((s) => s.tickets)
  const checkSlaRisks = useTicketStore((s) => s.checkSlaRisks)
  const approvals = useTicketStore((s) => s.approvals)
  const companies = useUserStore((s) => s.companies)

  useEffect(() => {
    if (!currentUser || currentUser.role === 'superadmin') return
    checkSlaRisks(currentUser.companyId)
    const id = setInterval(() => {
      checkSlaRisks(currentUser.companyId)
    }, 30000)
    return () => clearInterval(id)
  }, [currentUser, checkSlaRisks])

  const [collapsed, setCollapsed] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)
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
    if (currentUser.role === 'superadmin') return 'AskEva Platform'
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
    const scoped =
      currentUser.role === 'superadmin'
        ? tickets
        : currentUser.role === 'agent'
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
        can,
        queueCount,
        approvalCount,
      }),
    [currentUser?.role, can, queueCount, approvalCount]
  )

  const activeNav = navItems.find((item) =>
    item.end ? location.pathname === item.to : location.pathname.startsWith(item.to)
  )
  const pageTitle = activeNav?.label || 'Workspace'
  const firstName = currentUser?.name?.split(' ')[0] || 'User'

  const searchMatches = useMemo(() => {
    const q = globalSearch.trim().toLowerCase()
    if (!q || !currentUser) return []
    const scoped =
      currentUser.role === 'superadmin'
        ? tickets
        : tickets.filter((t) => t.companyId === currentUser.companyId)
    return scoped
      .filter((t) => t.id.toLowerCase().includes(q) || t.title.toLowerCase().includes(q))
      .slice(0, 6)
  }, [globalSearch, tickets, currentUser])

  const openTicketById = (ticketId) => {
    setGlobalSearch('')
    setSearchFocused(false)
    setSlaAlertsOpen(false)
    if (!currentUser) return
    const q = `?ticket=${encodeURIComponent(ticketId)}`
    if (currentUser.role === 'admin') navigate(`/admin/tickets${q}`)
    else if (currentUser.role === 'manager' || currentUser.role === 'tl') navigate(`/manager/kanban${q}`)
    else if (currentUser.role === 'agent') navigate(`/agent${q}`)
    else if (currentUser.role === 'superadmin') navigate(`/superadmin/companies`)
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

    return (
      <div className="flex flex-col h-full askeva-sidebar-bg text-white border-r border-[#0f3d22]">
        {/* Brand Header */}
        <div className="h-16 px-4 flex items-center justify-between border-b border-white/10 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-brand-600 shadow-sm shadow-black/25 text-white flex flex-col items-center justify-center shrink-0 font-bold leading-none tracking-tighter border border-brand-300/40">
              <span className="text-[9px]">ASK</span>
              <span className="text-[9px]">EVA</span>
            </div>
            {!isIconOnly && (
              <div className={cn('min-w-0', !isMobile && 'hidden lg:block')}>
                <div className="text-sm font-semibold text-white truncate">AskEva</div>
                <div className="text-[11px] text-emerald-200/80 truncate">{companyName}</div>
              </div>
            )}
          </div>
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
        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1.5" aria-label="Sidebar Navigation">
          {navItems.map((item) => {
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
                title={item.label}
                className={cn(
                  'relative flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors',
                  isActive
                    ? 'text-ink-900 font-semibold'
                    : 'text-emerald-50/90 hover:text-white hover:bg-white/10',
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
                    isActive ? 'text-ink-900' : 'text-emerald-200/85'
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
                      isActive ? 'bg-ink-900 text-white' : 'bg-white/15 text-white',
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

        {/* Bottom Eva Assistant Widget + Role Switcher + User */}
        <div className="p-3.5 border-t border-white/10 space-y-3 bg-black/15 shrink-0">
          {!isIconOnly && (
            <div
              className={cn(
                'p-2.5 rounded-xl bg-white/10 border border-white/15 flex items-center gap-2.5',
                !isMobile && 'hidden lg:flex'
              )}
            >
              <div className="w-8 h-8 rounded-full bg-brand-400/25 border border-brand-300/40 text-brand-200 flex items-center justify-center shrink-0">
                <Bot className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <div className="text-[11px] font-semibold text-white truncate">
                  Hi {firstName}, I'm Eva
                </div>
                <div className="text-[10px] text-emerald-200/80 truncate">
                  Your support assistant
                </div>
              </div>
            </div>
          )}

          {!isIconOnly && (
            <div className={cn(!isMobile && 'hidden lg:block')}>
              <RoleSwitcher theme="sidebar" />
            </div>
          )}
          <div className={cn(!isIconOnly && 'hidden md:block lg:hidden')}>
            <RoleSwitcher compact theme="sidebar" />
          </div>

          <div className="flex items-center justify-between gap-2 px-1">
            <div className="flex items-center gap-2.5 min-w-0">
              <Avatar name={currentUser?.name} size="sm" online />
              {!isIconOnly && (
                <div className={cn('min-w-0', !isMobile && 'hidden lg:block')}>
                  <div className="text-xs font-semibold text-white truncate">
                    {currentUser?.name}
                  </div>
                  <div className="text-[11px] text-emerald-200/80 truncate">
                    {ROLE_LABELS[currentUser?.role] || currentUser?.role}
                  </div>
                </div>
              )}
            </div>
            {!isIconOnly && (
              <button
                type="button"
                onClick={handleLogout}
                title="Sign out"
                aria-label="Sign out"
                className={cn(
                  'p-1.5 rounded-lg text-emerald-200 hover:text-white hover:bg-white/10 transition-colors shrink-0',
                  !isMobile && 'hidden lg:inline-flex'
                )}
              >
                <LogOut className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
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
                  {ROLE_LABELS[currentUser?.role] || currentUser?.role}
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
                value={globalSearch}
                onChange={setGlobalSearch}
                onFocus={() => setSearchFocused(true)}
                onBlur={() => setTimeout(() => setSearchFocused(false), 180)}
                onKeyDown={handleSearchKeyDown}
                placeholder="Search #ASK-101..."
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
                      {ROLE_LABELS[currentUser?.role] || ''}
                    </div>
                  </div>
                  <ChevronDown className="w-3.5 h-3.5 text-slate-400 hidden sm:block" />
                </button>
              }
              items={[
                {
                  label: currentUser?.name || 'User',
                  icon: <Badge tone="indigo">{ROLE_LABELS[currentUser?.role] || ''}</Badge>,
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

        {/* Page Content with AnimatePresence */}
        <main className="flex-1 p-4 sm:p-6 max-w-7xl w-full mx-auto">
          <AnimatePresence mode="wait">
            <motion.div
              key={location.pathname}
              initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: -4 }}
              transition={{ duration: 0.2, ease: 'easeOut' }}
            >
              <Outlet />
            </motion.div>
          </AnimatePresence>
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
          {ROLES.map((r) => {
            const active = currentUser?.role === r
            return (
              <button
                key={r}
                type="button"
                onClick={() => {
                  setRoleModalOpen(false)
                  switchRole(r, navigate)
                }}
                className={cn(
                  'p-3 rounded-xl border text-left transition-all cursor-pointer',
                  active
                    ? 'bg-brand-100 border-brand-600 text-ink-900 font-semibold'
                    : 'bg-white border-slate-200 hover:border-brand-300 hover:bg-brand-50/40 text-slate-700'
                )}
              >
                <div className="text-xs font-semibold">{ROLE_LABELS[r]}</div>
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
