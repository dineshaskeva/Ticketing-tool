import { Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { Outlet, useLocation, useNavigate } from 'react-router-dom'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { X } from 'lucide-react'
import { Button, Modal, SkeletonCard, SkeletonTable } from '@/components/elements'
import { usePermission } from '@/hooks/usePermission'
import {
  DEMO_PERSONAS,
  getRoleLabel,
  isAgentRole,
  isInternalSupportRole,
  normalizeRole,
} from '@/utils/domain/permissions'
import { useDispatch, useSelector, useStore } from 'react-redux'
import { logout, switchRole, updateCurrentUser } from '@/redux/slices/authSlice'
import { selectNotificationsForUser } from '@/redux/slices/notificationsSlice'
import { recordModuleAccess } from '@/redux/slices/platformSlice'
import { checkSlaRisks, runAutoReviewChecks } from '@/redux/slices/ticketsSlice'
import { setAvailability } from '@/redux/slices/usersSlice'
import { cn } from '@/utils/helpers/cn'
import { getSlaStatus } from '@/utils/domain/sla'
import { NavBar } from '@/components/layout/NavBar'
import { SideBar } from '@/components/layout/SideBar'
import { buildNavItems } from '@/components/layout/navigation'
import { applyTheme, useTheme } from '@/theme/theme.js'

export function AppLayout() {
  const dispatch = useDispatch()
  const store = useStore()
  const location = useLocation()
  const navigate = useNavigate()
  const shouldReduceMotion = useReducedMotion()
  const { can } = usePermission()

  const currentUser = useSelector((s) => s.auth.currentUser)
  const platform = useSelector((s) => s.platform)
  const tickets = useSelector((s) => s.tickets.tickets)
  const approvals = useSelector((s) => s.tickets.approvals)
  const companies = useSelector((s) => s.users.companies)
  const notifications = useSelector((s) => s.notifications.notifications)

  const unreadNotifCount = useMemo(() => {
    if (!currentUser) return 0
    return selectNotificationsForUser(store.getState(), currentUser).filter((n) => !n.read).length
    // oxlint-disable-next-line react/exhaustive-deps
  }, [currentUser, notifications, store])

  useEffect(() => {
    const r = normalizeRole(currentUser?.role)
    if (!currentUser || r === 'SUPER_ADMIN' || r === 'PLATFORM_SUPPORT' || isInternalSupportRole(r)) return
    dispatch(checkSlaRisks(currentUser.companyId))
    dispatch(runAutoReviewChecks(currentUser.companyId))
    const id = setInterval(() => {
      dispatch(checkSlaRisks(currentUser.companyId))
      dispatch(runAutoReviewChecks(currentUser.companyId))
    }, 30000)
    return () => clearInterval(id)
  }, [currentUser, dispatch])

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
    dispatch(recordModuleAccess(currentUser.companyId, mod))
  }, [location.pathname, currentUser, dispatch])

  useEffect(() => {
    const r = normalizeRole(currentUser?.role, currentUser?.tier)
    if (!currentUser || (!isAgentRole(r) && r !== 'MANAGER')) return
    let timer = null
    const resetIdle = () => {
      if (timer) clearTimeout(timer)
      if (currentUser.availability === 'online') {
        timer = setTimeout(() => {
          dispatch(setAvailability(currentUser.id, 'offline'))
          dispatch(updateCurrentUser({ availability: 'offline' }))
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
  }, [currentUser, dispatch])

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
  const { darkMode, setDarkMode } = useTheme()
  const slaRef = useRef(null)

  useEffect(() => {
    applyTheme(darkMode)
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
        platform,
        can,
        queueCount,
        approvalCount,
        unreadNotifCount,
      }),
    [currentUser?.role, currentUser?.companyId, platform, can, queueCount, approvalCount, unreadNotifCount]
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
    dispatch(logout())
    navigate('/login')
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
          'is-hidden keep-size transition-timing-function-cubic-bezier0-4x0x0-2x1 app-layout-aside',
          collapsed ? 'app-layout-aside-collapsed' : 'app-layout-aside-not-collapsed'
        )}
      >
        <SideBar
          collapsed={collapsed}
          companyName={companyName}
          expandedGroups={expandedGroups}
          navItems={navItems}
          setMobileOpen={setMobileOpen}
          toggleGroup={toggleGroup}
        />
      </aside>

      {/* Mobile Drawer Sidebar */}
      <AnimatePresence>
        {mobileOpen && (
          <div className="fixed-z-50 inset-0px-flex app-layout-overlay">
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
              <SideBar
                isMobile
                collapsed={collapsed}
                companyName={companyName}
                expandedGroups={expandedGroups}
                navItems={navItems}
                setMobileOpen={setMobileOpen}
                toggleGroup={toggleGroup}
              />
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Main Column */}
      <div className="fill-shrink stack-column">
        {/* Sticky Top CRM Navbar */}
        <NavBar
          criticalAlertCount={criticalAlertCount}
          darkMode={darkMode}
          handleLogout={handleLogout}
          handleToggleDarkMode={handleToggleDarkMode}
          openTicketById={openTicketById}
          setCollapsed={setCollapsed}
          setMobileOpen={setMobileOpen}
          setRoleModalOpen={setRoleModalOpen}
          setSlaAlertsOpen={setSlaAlertsOpen}
          setTourOpen={setTourOpen}
          setTourStep={setTourStep}
          slaAlerts={slaAlerts}
          slaAlertsOpen={slaAlertsOpen}
          slaRef={slaRef}
        />

        {/* Page Content */}
        <main className="grow-p-4 full-width app-layout-main">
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
            <div className="fixed-z-50 inset-0px app-layout-step-overlay">
              <div
                className="inset-0px app-layout-tour-open-backdrop"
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
                <div className="row between gap-2">
                  <span className="text-11px text-primary bold caps">
                    STEP {tourStep + 1} OF {TOUR_STEPS.length}
                  </span>
                  <button
                    type="button"
                    onClick={() => setTourOpen(false)}
                    aria-label="Close tour"
                    className="hover-body text-faint p-1 clickable hover-bg-surface-subtle app-layout-close-tour-button"
                  >
                    <X className="icon-md" />
                  </button>
                </div>

                <div className="field-stack">
                  <h3 className="text-large bold text-strong-2">{stepItem.title}</h3>
                  <p className="text-small-leading-1-625 text-secondary">{stepItem.body}</p>
                </div>

                <div className="row between pad-top">
                  <div className="row gap-1-5">
                    {TOUR_STEPS.map((_, idx) => (
                      <span
                        key={idx}
                        className={cn(
                          'rounded-full h-1-5 smooth-all',
                          tourStep === idx ? 'app-layout-label-7-tour-step' : 'bar-neutral app-layout-label-7-not-tour-step'
                        )}
                      />
                    ))}
                  </div>
                  <div className="row gap-2">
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
        <div className="gap-2-5 grid half-grid-medium">
          {DEMO_PERSONAS.map((item) => {
            const active =
              normalizeRole(currentUser?.role, currentUser?.tier) === item.role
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
                    ? 'semibold-ink app-layout-label-button-active'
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
    </div>
  )
}
