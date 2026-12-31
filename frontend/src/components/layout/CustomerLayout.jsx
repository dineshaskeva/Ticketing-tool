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
      <div className="customer-layout-column askeva-sidebar-bg">
        {/* Brand Header */}
        <div className="customer-layout-bar">
          <NavLink to="/customer" className="row-lg-shrink">
            <img
              src="/askeva-logo.png"
              alt="AskEva Logo"
              className="customer-layout-image"
            />
            {!isIconOnly && (
              <div className={cn('can-shrink', !isMobile && 'customer-layout-ask-eva-block-not-mobile')}>
                <div className="customer-layout-ask-eva-text">ASK EVA</div>
                <div className="customer-layout-company-name-text">{companyName}</div>
              </div>
            )}
          </NavLink>
          {isMobile && (
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              aria-label="Close navigation"
              className="customer-layout-close-navigation-button"
            >
              <X className="icon-lg" />
            </button>
          )}
        </div>

        {/* Navigation Links */}
        <nav className="customer-layout-customer-sidebar-navigation-nav" aria-label="Customer Sidebar Navigation">
          {navItems.map((item, idx) => {
            if (item.header) {
              if (isIconOnly) return <div key={`hdr-${idx}`} className="customer-layout-block" />
              return (
                <div
                  key={`hdr-${idx}`}
                  className={cn(
                    'customer-layout-header-text',
                    idx === 0 && 'pad-top',
                    !isMobile && 'customer-layout-ask-eva-block-not-mobile'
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
                  'customer-layout-link',
                  isActive
                    ? 'customer-layout-link-active'
                    : 'customer-layout-link-inactive',
                  isIconOnly ? 'customer-layout-link-icon-only' : !isMobile && 'customer-layout-link-not-mobile'
                )}
              >
                {isActive && (
                  <motion.span
                    layoutId={shouldReduceMotion ? undefined : 'customerActiveNav'}
                    transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                    className="customer-layout-label askeva-sidebar-active"
                  />
                )}
                <Icon
                  className={cn(
                    'customer-layout-icon',
                    isActive ? 'on-primary' : 'customer-layout-icon-inactive'
                  )}
                />
                {!isIconOnly && (
                  <span className={cn('customer-layout-label-2', !isMobile && 'customer-layout-ask-eva-block-not-mobile')}>
                    {item.label}
                  </span>
                )}
                {!isIconOnly && typeof item.badge === 'number' && item.badge > 0 && (
                  <span
                    className={cn(
                      'customer-layout-badge-label',
                      isActive ? 'customer-layout-badge-label-active' : 'count-on-primary',
                      !isMobile && 'customer-layout-badge-label-not-mobile'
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
          <div className="customer-layout-hi-block">
            <div
              className={cn(
                'customer-layout-hi-panel',
                !isMobile && 'customer-layout-hi-panel-not-mobile'
              )}
            >
              <div className="customer-layout-icon-box">
                <Bot className="icon-md" />
              </div>
              <div className="can-shrink">
                <div className="customer-layout-hi-text">
                  Hi {firstName}, I'm Eva
                </div>
                <div className="customer-layout-support-assistant-text">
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
    <div className="customer-layout-row">
      {/* Desktop / Tablet Collapsible Sidebar */}
      <aside
        className={cn(
          'customer-layout-aside',
          collapsed ? 'customer-layout-aside-collapsed' : 'customer-layout-aside-not-collapsed'
        )}
      >
        {renderSidebarContent(false)}
      </aside>

      {/* Mobile Drawer Sidebar */}
      <AnimatePresence>
        {mobileOpen && (
          <div className="customer-layout-overlay">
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
              className="customer-layout-block-2"
            >
              {renderSidebarContent(true)}
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Full-Width Main Column */}
      <div className="content-column">
        <header className="customer-layout-first-name-header">
          <div className="row-lg-shrink">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open menu"
              className="customer-layout-open-menu-button"
            >
              <Menu className="icon-md" />
            </button>
            <button
              type="button"
              onClick={() => setCollapsed((c) => !c)}
              aria-label="Toggle sidebar width"
              className="customer-layout-toggle-sidebar-width-button"
            >
              <PanelLeft className="icon-md" />
            </button>
            <div className="can-shrink">
              <h1 className="customer-layout-first-name-title">
                {getGreeting()}, <span className="text-primary">{firstName}</span>
              </h1>
              <div className="customer-layout-page-title-row">
                <span className="customer-layout-label-3">
                  {getRoleLabel(currentUser)}
                </span>
                <span className="text-pale">•</span>
                <span className="customer-layout-page-title-label">
                  {pageTitle} · {companyName}
                </span>
              </div>
            </div>
          </div>

          <div className="customer-layout-row-2">
            <div className="customer-layout-panel">
              <Calendar className="icon-sm-primary-dark" />
              <span>{getFormattedToday()}</span>
            </div>

            <button
              type="button"
              onClick={() => setRoleModalOpen(true)}
              title="Switch Demo Role"
              aria-label="Switch Demo Role"
              className="customer-layout-switch-demo-role-button"
            >
              <ArrowLeftRight className="icon-md" />
            </button>

            <NotificationBell />

            <Dropdown
              trigger={
                <button
                  type="button"
                  className="customer-layout-customer-account-menu-button"
                  aria-label="Customer account menu"
                >
                  <Avatar name={currentUser?.name} size="sm" />
                  <div className="profile-summary">
                    <div className="customer-layout-first-name-text">
                      {firstName}
                    </div>
                    <div className="customer-layout-text">
                      {currentUser?.organization || companyName}
                    </div>
                  </div>
                  <ChevronDown className="customer-layout-chevron-down-icon" />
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

        <main className="customer-layout-main">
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

      {/* Quick Role Switch Modal */}
      <Modal
        open={roleModalOpen}
        onClose={() => setRoleModalOpen(false)}
        title="Switch Demo Role"
        description="Jump immediately into any role workspace while preserving your active account state."
        size="sm"
      >
        <div className="half-grid-medium">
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
                  'customer-layout-label-button',
                  active
                    ? 'customer-layout-label-button-active'
                    : 'customer-layout-label-button-inactive'
                )}
              >
                <div className="text-small-semibold">{item.label}</div>
                <div className="customer-layout-current-role-text">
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
