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
import { images } from '@/assets/assets'
import { AiAssistantWidget } from '@/components/elements/AiAssistantWidget'
import { Avatar, Badge, Dropdown, Modal, SkeletonCard, SkeletonTable } from '@/components/elements'
import { NotificationBell } from '@/components/elements/NotificationBell'
import { DEMO_PERSONAS, getRoleLabel } from '@/utils/domain/permissions'
import { useDispatch, useSelector, useStore } from 'react-redux'
import { logout, switchRole } from '@/redux/slices/authSlice'
import { selectNotificationsForUser } from '@/redux/slices/notificationsSlice'
import { runAutoReviewChecks } from '@/redux/slices/ticketsSlice'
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

export function PortalLayout() {
  const dispatch = useDispatch()
  const store = useStore()
  const location = useLocation()
  const navigate = useNavigate()
  const shouldReduceMotion = useReducedMotion()

  const currentUser = useSelector((s) => s.auth.currentUser)
  const companies = useSelector((s) => s.users.companies)
  const notifications = useSelector((s) => s.notifications.notifications)

  const [collapsed, setCollapsed] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)
  const [roleModalOpen, setRoleModalOpen] = useState(false)

  useEffect(() => {
    if (!currentUser?.companyId) return
    dispatch(runAutoReviewChecks(currentUser.companyId))
    const id = setInterval(() => dispatch(runAutoReviewChecks(currentUser.companyId)), 30000)
    return () => clearInterval(id)
  }, [currentUser?.companyId, dispatch])

  const companyName = useMemo(
    () => companies.find((c) => c.id === currentUser?.companyId)?.name || 'Support Portal',
    [companies, currentUser]
  )

  const unreadNotifCount = useMemo(() => {
    if (!currentUser) return 0
    return selectNotificationsForUser(store.getState(), currentUser).filter((n) => !n.read).length
    // oxlint-disable-next-line react/exhaustive-deps
  }, [currentUser, notifications, store])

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
    dispatch(logout())
    navigate('/login')
  }

  const renderSidebarContent = (isMobile = false) => {
    const isIconOnly = !isMobile && collapsed

    return (
      <div className="stack-column on-primary h-100 customer-layout-column askeva-sidebar-bg">
        {/* Brand Header */}
        <div className="row between keep-size pr-4 customer-layout-bar">
          <NavLink to="/customer" className="row-lg-shrink">
            <img
              src={images.logo}
              alt="AskEva Logo"
              className="no-shrink-rounded-3 shadow fit-cover size-9 customer-layout-image"
            />
            {!isIconOnly && (
              <div className={cn('can-shrink', !isMobile && 'is-hidden customer-layout-ask-eva-block-not-mobile')}>
                <div className="text-body ellipsis bold tracking-0-025em on-primary">ASK EVA</div>
                <div className="text-11px ellipsis customer-layout-company-name-text">{companyName}</div>
              </div>
            )}
          </NavLink>
          {isMobile && (
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              aria-label="Close navigation"
              className="p-1-5-rounded-2 hover-white hover-bg-white-10 customer-layout-close-navigation-button"
            >
              <X className="icon-lg" />
            </button>
          )}
        </div>

        {/* Navigation Links */}
        <nav className="stack-tight overflow-y-auto fill-space customer-layout-customer-sidebar-navigation-nav" aria-label="Customer Sidebar Navigation">
          {navItems.map((item, idx) => {
            if (item.header) {
              if (isIconOnly) return <div key={`hdr-${idx}`} className="mb-2 mt-2 border-top-white-15" />
              return (
                <div
                  key={`hdr-${idx}`}
                  className={cn(
                    'customer-layout-header-text',
                    idx === 0 && 'pad-top',
                    !isMobile && 'is-hidden customer-layout-ask-eva-block-not-mobile'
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
                  <span className={cn('ellipsis fill-space relative-z-10', !isMobile && 'is-hidden customer-layout-ask-eva-block-not-mobile')}>
                    {item.label}
                  </span>
                )}
                {!isIconOnly && typeof item.badge === 'number' && item.badge > 0 && (
                  <span
                    className={cn(
                      'customer-layout-badge-label',
                      isActive ? 'customer-layout-badge-label-active' : 'on-primary count-on-primary',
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
          <div className="keep-size p-3-5 customer-layout-hi-block">
            <div
              className={cn(
                'customer-layout-hi-panel',
                !isMobile && 'customer-layout-hi-panel-not-mobile'
              )}
            >
              <div className="row rounded-full size-8 keep-size justify-center customer-layout-icon-box">
                <Bot className="icon-md" />
              </div>
              <div className="can-shrink">
                <div className="text-11px ellipsis text-semibold on-primary">
                  Hi {firstName}, I'm Eva
                </div>
                <div className="ellipsis text-10px text-success-200-80">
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
          'is-hidden keep-size column transition-timing-function-cubic-bezier0-4x0x0-2x1 customer-layout-aside',
          collapsed ? 'customer-layout-aside-collapsed' : 'customer-layout-aside-not-collapsed'
        )}
      >
        {renderSidebarContent(false)}
      </aside>

      {/* Mobile Drawer Sidebar */}
      <AnimatePresence>
        {mobileOpen && (
          <div className="fixed-z-50 inset-0px-flex customer-layout-overlay">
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
      <div className="fill-shrink stack-column">
        <header className="row between gap-4 pr-4 customer-layout-first-name-header">
          <div className="row-lg-shrink">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open menu"
              className="rounded-2-border text-secondary hover-bg-surface-subtle p-2 customer-layout-open-menu-button"
            >
              <Menu className="icon-md" />
            </button>
            <button
              type="button"
              onClick={() => setCollapsed((c) => !c)}
              aria-label="Toggle sidebar width"
              className="is-hidden rounded-2-border size-8 text-secondary clickable customer-layout-toggle-sidebar-width-button"
            >
              <PanelLeft className="icon-md" />
            </button>
            <div className="can-shrink">
              <h1 className="ellipsis bold text-ink leading-1-25 customer-layout-first-name-title">
                {getGreeting()}, <span className="text-primary">{firstName}</span>
              </h1>
              <div className="row text-11px ellipsis gap-1-5">
                <span className="text-10px text-semibold caps rounded-1 text-primary-800 customer-layout-label-3">
                  {getRoleLabel(currentUser)}
                </span>
                <span className="text-pale">•</span>
                <span className="clip-muted">
                  {pageTitle} · {companyName}
                </span>
              </div>
            </div>
          </div>

          <div className="row gap-2 customer-layout-row-2">
            <div className="is-hidden text-small gap-1-5 text-semibold no-shrink-rounded-3 customer-layout-panel">
              <Calendar className="icon-sm text-primary-dark" />
              <span>{getFormattedToday()}</span>
            </div>

            <button
              type="button"
              onClick={() => setRoleModalOpen(true)}
              title="Switch Demo Role"
              aria-label="Switch Demo Role"
              className="text-muted smooth rounded-2 hover-ink hover-bg-primary-50 customer-layout-switch-demo-role-button"
            >
              <ArrowLeftRight className="icon-md" />
            </button>

            <NotificationBell />

            <Dropdown
              trigger={
                <button
                  type="button"
                  className="row rounded-3 gap-2 smooth hover-bg-primary-50 customer-layout-customer-account-menu-button"
                  aria-label="Customer account menu"
                >
                  <Avatar name={currentUser?.name} size="sm" />
                  <div className="is-hidden text-left leading-1-25 profile-summary">
                    <div className="text-small ellipsis semibold-ink max-w-110px">
                      {firstName}
                    </div>
                    <div className="clip-muted text-11px max-w-110px">
                      {currentUser?.organization || companyName}
                    </div>
                  </div>
                  <ChevronDown className="is-hidden icon-sm text-faint customer-layout-chevron-down-icon" />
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

        <main className="grow-p-4 full-width customer-layout-main">
          <Suspense
            fallback={
              <div className="stack-lg">
                <div className="grid-1 gap-4 three-column-grid">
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
        <div className="gap-2-5 grid half-grid-medium">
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
                  dispatch(switchRole(item.role, navigate, item.tier ? { tier: item.tier } : {}))
                }}
                className={cn(
                  'smooth-all-p-3-outlined-rounded-3',
                  active
                    ? 'semibold-ink customer-layout-label-button-active'
                    : 'choice-idle hover-bg-primary-50-40 text-body-2'
                )}
              >
                <div className="text-small-semibold">{item.label}</div>
                <div className="text-10px-muted mt-0-5">
                  {active ? 'Current role' : 'Click to switch'}
                </div>
              </button>
            )
          })}
        </div>
      </Modal>
      <AiAssistantWidget />
    </div>
  )
}
