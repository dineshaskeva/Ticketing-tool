import { Suspense, useEffect, useMemo, useState } from 'react'
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import {
  ArrowLeftRight,
  Bell,
  BookOpen,
  Bot,
  Calendar,
  ChevronDown,
  ClipboardList,
  LayoutDashboard,
  ListChecks,
  LogOut,
  Menu,
  PanelLeft,
  X,
} from 'lucide-react'
import { CustomerAiWidget } from '@/components/customer/CustomerAiWidget'
import { Avatar, Badge, Dropdown, Modal, SkeletonCard, SkeletonTable } from '@/components/ui'
import { NotificationBell } from '@/components/notifications/NotificationBell'
import { DEMO_PERSONAS, getRoleLabel } from '@/utils/domain/permissions'
import { useAuthStore } from '@/store/authStore'
import { useNotificationStore } from '@/store/notificationStore'
import { useTicketStore } from '@/store/ticketStore'
import { useUserStore } from '@/store/userStore'
import { cn } from '@/utils/helpers/cn'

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

export function CustomerLayout() {
  const location = useLocation()
  const navigate = useNavigate()
  const shouldReduceMotion = useReducedMotion()

  const currentUser = useAuthStore((s) => s.currentUser)
  const logout = useAuthStore((s) => s.logout)
  const switchRole = useAuthStore((s) => s.switchRole)
  const companies = useUserStore((s) => s.companies)
  const runAutoReviewChecks = useTicketStore((s) => s.runAutoReviewChecks)
  const notifications = useNotificationStore((s) => s.notifications)
  const getNotifsForUser = useNotificationStore((s) => s.getForUser)

  const [collapsed, setCollapsed] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)
  const [roleModalOpen, setRoleModalOpen] = useState(false)

  useEffect(() => {
    if (!currentUser?.companyId) return
    runAutoReviewChecks(currentUser.companyId)
    const id = setInterval(() => runAutoReviewChecks(currentUser.companyId), 30000)
    return () => clearInterval(id)
  }, [currentUser?.companyId, runAutoReviewChecks])

  const companyName = useMemo(
    () => companies.find((c) => c.id === currentUser?.companyId)?.name || 'Support Portal',
    [companies, currentUser]
  )

  const unreadNotifCount = useMemo(() => {
    if (!currentUser) return 0
    return getNotifsForUser(currentUser).filter((n) => !n.read).length
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentUser, notifications, getNotifsForUser])

  const navItems = useMemo(
    () => [
      { header: 'SUPPORT PORTAL' },
      { to: '/customer', label: 'Dashboard', icon: LayoutDashboard, end: true },
      { to: '/customer/all-tickets', label: 'All Tickets', icon: ListChecks },
      { to: '/customer/profile', label: 'Ticket Profile', icon: ClipboardList },
      { header: 'HELP & UPDATES' },
      { to: '/customer/help', label: 'Help Center', icon: BookOpen },
      { to: '/customer/notifications', label: 'Notifications', icon: Bell, badge: unreadNotifCount },
    ],
    [unreadNotifCount]
  )

  const activeNav = navItems.find(
    (item) =>
      item.to &&
      (item.end ? location.pathname === item.to : location.pathname.startsWith(item.to))
  )
  const pageTitle = activeNav?.label || 'Customer Portal'
  const firstName = currentUser?.name?.split(' ')[0] || 'Customer'

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  const renderSidebarContent = (isMobile = false) => {
    const isIconOnly = !isMobile && collapsed

    return (
      <div className="flex flex-col h-full askeva-sidebar-bg text-white border-r border-emerald-700/20">
        {/* Brand Header */}
        <div className="h-16 px-4 flex items-center justify-between border-b border-white/15 shrink-0">
          <NavLink to="/customer" className="flex items-center gap-3 min-w-0">
            <img
              src="/askeva-logo.png"
              alt="AskEva Logo"
              className="w-9 h-9 rounded-xl object-cover shrink-0 shadow-sm border border-white/25"
            />
            {!isIconOnly && (
              <div className={cn('min-w-0', !isMobile && 'hidden lg:block')}>
                <div className="text-sm font-bold tracking-tight text-white truncate">ASK EVA</div>
                <div className="text-[11px] text-white/85 truncate">{companyName}</div>
              </div>
            )}
          </NavLink>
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
        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1" aria-label="Customer Sidebar Navigation">
          {navItems.map((item, idx) => {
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
                title={item.label}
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
                    layoutId={shouldReduceMotion ? undefined : 'customerActiveNav'}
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

        {/* Bottom Eva Assistant Widget */}
        {!isIconOnly && (
          <div className="p-3.5 border-t border-white/10 bg-black/15 shrink-0">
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
          </div>
        )}
      </div>
    )
  }

  return (
    <div className="min-h-screen w-full bg-[#EEF8EC] flex">
      {/* Desktop / Tablet Collapsible Sidebar */}
      <aside
        className={cn(
          'hidden md:flex flex-col shrink-0 sticky top-0 h-screen transition-all duration-200 z-30',
          collapsed ? 'w-20' : 'md:w-20 lg:w-60'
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

      {/* Full-Width Main Column */}
      <div className="flex-1 min-w-0 flex flex-col">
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
            <div className="hidden lg:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-brand-100/70 border border-brand-200 text-xs font-semibold text-brand-800 shrink-0">
              <Calendar className="w-3.5 h-3.5 text-brand-700" />
              <span>{getFormattedToday()}</span>
            </div>

            <button
              type="button"
              onClick={() => setRoleModalOpen(true)}
              title="Switch Demo Role"
              aria-label="Switch Demo Role"
              className="p-2 rounded-lg text-slate-500 hover:text-ink-900 hover:bg-brand-50 border border-transparent hover:border-brand-200 transition-colors"
            >
              <ArrowLeftRight className="w-4 h-4" />
            </button>

            <NotificationBell />

            <Dropdown
              trigger={
                <button
                  type="button"
                  className="flex items-center gap-2 pl-1 pr-2 py-1 rounded-xl hover:bg-brand-50 transition-colors"
                  aria-label="Customer account menu"
                >
                  <Avatar name={currentUser?.name} size="sm" />
                  <div className="hidden sm:block text-left leading-tight">
                    <div className="text-xs font-semibold text-ink-900 truncate max-w-[110px]">
                      {firstName}
                    </div>
                    <div className="text-[11px] text-slate-500 truncate max-w-[110px]">
                      {currentUser?.organization || companyName}
                    </div>
                  </div>
                  <ChevronDown className="w-3.5 h-3.5 text-slate-400 hidden sm:block" />
                </button>
              }
              items={[
                {
                  label: currentUser?.name || 'Customer',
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

        <main className="flex-1 w-full p-4 sm:p-6">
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
        description="Jump immediately into any role workspace while preserving your active account state."
        size="sm"
      >
        <div className="grid grid-cols-2 gap-2.5">
          {DEMO_PERSONAS.map((item) => {
            const active =
              currentUser?.role === item.role &&
              (!item.tier || currentUser?.tier === item.tier)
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
      <CustomerAiWidget />
    </div>
  )
}
