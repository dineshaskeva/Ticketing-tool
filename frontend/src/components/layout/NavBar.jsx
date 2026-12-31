import { useNavigate } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import {
  AlertTriangle,
  ArrowLeftRight,
  Building2,
  Calendar,
  ChevronDown,
  Compass,
  LogOut,
  Menu,
  Moon,
  PanelLeft,
  Sun,
} from 'lucide-react'
import { Avatar, Badge, Button, Dropdown } from '@/components/elements'
import { NotificationBell } from '@/components/elements/NotificationBell'
import { getRoleLabel, isAgentRole, normalizeRole } from '@/utils/domain/permissions'
import { useDispatch, useSelector } from 'react-redux'
import { updateCurrentUser } from '@/redux/slices/authSlice'
import { setAvailability } from '@/redux/slices/usersSlice'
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

export function NavBar({
  criticalAlertCount,
  darkMode,
  handleLogout,
  handleToggleDarkMode,
  openTicketById,
  setCollapsed,
  setMobileOpen,
  setRoleModalOpen,
  setSlaAlertsOpen,
  setTourOpen,
  setTourStep,
  slaAlerts,
  slaAlertsOpen,
  slaRef,
}) {
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const currentUser = useSelector((s) => s.auth.currentUser)
  const firstName = currentUser?.name?.split(' ')[0] || 'User'

  return (
    <header className="row between gap-4 pr-4 app-layout-first-name-header">
      <div className="row-lg-shrink">
        <Button
          variant="plain"
          onClick={() => setMobileOpen(true)}
          aria-label="Open menu"
          className="rounded-2-border text-secondary hover-bg-surface-subtle p-2 app-layout-open-menu-button"
        >
          <Menu className="icon-md" />
        </Button>
        <Button
          variant="plain"
          onClick={() => setCollapsed((c) => !c)}
          aria-label="Toggle sidebar width"
          className="is-hidden rounded-2-border size-8 text-secondary clickable app-layout-toggle-sidebar-width-button"
        >
          <PanelLeft className="icon-md" />
        </Button>
        <div className="can-shrink">
          <h1 className="ellipsis bold text-ink leading-1-25 app-layout-first-name-title">
            {getGreeting()}, <span className="text-primary">{firstName}</span>
          </h1>
        </div>
      </div>

      <div className="row gap-2 app-layout-view-tour-row">
        {/* View Tour Button (All Workspaces) */}
        <Button
          variant="plain"
          onClick={() => {
            setTourStep(0)
            setTourOpen(true)
          }}
          className="is-hidden text-small hover-bg-primary-100 gap-1-5 text-semibold app-layout-view-tour-button"
        >
          <Compass className="icon-sm" />
          <span>View Tour</span>
        </Button>

        {/* Agent Availability Selector */}
        {(isAgentRole(normalizeRole(currentUser?.role, currentUser?.tier)) ||
          normalizeRole(currentUser?.role) === 'MANAGER') && (
          <Dropdown
            trigger={
              <Button
                variant="plain"
                aria-label="Agent availability"
                className="is-hidden text-small rounded-3-border gap-1-5 medium app-layout-agent-availability-button"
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
                <span className="capitalize">{currentUser?.availability || 'online'}</span>
                <ChevronDown className="text-faint icon-xs" />
              </Button>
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
                dispatch(setAvailability(currentUser.id, opt.key))
                dispatch(updateCurrentUser({ availability: opt.key }))
              },
            }))}
          />
        )}

        {/* Date Pill */}
        <div className="is-hidden text-small gap-1-5 text-semibold no-shrink-rounded-3 app-layout-panel">
          <Calendar className="icon-sm text-primary-dark" />
          <span>{getFormattedToday()}</span>
        </div>

        {/* Quick Role Switch Modal Button */}
        <Button
          variant="plain"
          onClick={() => setRoleModalOpen(true)}
          title="Switch Demo Role"
          aria-label="Switch Demo Role"
          className="text-muted smooth rounded-2 hover-ink hover-bg-primary-50 app-layout-switch-demo-role-button"
        >
          <ArrowLeftRight className="icon-md" />
        </Button>

        {/* SLA & Deadline Alerts Dropdown (Hidden on Super Admin side) */}
        {normalizeRole(currentUser?.role) !== 'SUPER_ADMIN' && (
          <div ref={slaRef} className="anchor">
            <Button
              variant="plain"
              onClick={() => setSlaAlertsOpen((o) => !o)}
              aria-label="SLA alerts"
              title="SLA & Deadline Alerts"
              className="text-muted smooth rounded-2 hover-ink anchor app-layout-sla-alerts-button"
            >
              <AlertTriangle className="icon-md" />
              {criticalAlertCount > 0 && (
                <span className="rounded-full h-2 absolute app-layout-label-5" />
              )}
            </Button>

            <AnimatePresence>
              {slaAlertsOpen && (
                <motion.div
                  initial={{ opacity: 0, y: -6, scale: 0.97 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -6, scale: 0.97 }}
                  transition={{ duration: 0.15 }}
                  className="app-layout-sla-watchlist-box"
                >
                  <div className="row between border-bottom-light data-cell-compact">
                    <span className="text-small bold caps text-ink">
                      SLA Watchlist
                    </span>
                    <Badge tone={criticalAlertCount > 0 ? 'rose' : 'amber'}>
                      {slaAlerts.length} tracked
                    </Badge>
                  </div>
                  <div className="divided-list overflow-y-auto max-h-72">
                    {slaAlerts.length === 0 ? (
                      <div className="text-center-muted text-small p-5">
                        All open tickets are healthy within SLA.
                      </div>
                    ) : (
                      slaAlerts.map(({ ticket, sla }) => {
                        const isCritical = sla.riskLevel === 'breached' || sla.riskLevel === 'critical'
                        return (
                          <Button
                            key={ticket.id}
                            variant="plain"
                            onClick={() => openTicketById(ticket.id)}
                            className={cn(
                              'app-layout-open-ticket-id-button',
                              isCritical && 'app-layout-open-ticket-id-button-critical'
                            )}
                          >
                            <div className="can-shrink">
                              <div className="row gap-1-5">
                                <span className="text-small text-bold-primary-dark code-text">
                                  {ticket.id}
                                </span>
                                <Badge tone={isCritical ? 'rose' : 'amber'}>
                                  {sla.label}
                                </Badge>
                              </div>
                              <p className="text-small ellipsis mt-1-body">
                                {ticket.title}
                              </p>
                            </div>
                          </Button>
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
        <Button
          variant="plain"
          onClick={handleToggleDarkMode}
          aria-label={darkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
          title={darkMode ? 'Light Mode' : 'Dark Mode'}
          className="row rounded-full hover-primary-dark size-9-justify-center text-secondary app-layout-toggle-dark-mode-button"
        >
          <span
            className={cn(
              'inline-row justify-center transition-timing-function-cubic-bezier0-4x0x0-2x1 app-layout-label-6',
              darkMode ? 'app-layout-label-6-dark-mode' : 'app-layout-label-6-not-dark-mode'
            )}
          >
            {darkMode ? <Sun className="icon-md text-warning" /> : <Moon className="icon-md" />}
          </span>
        </Button>

        <Dropdown
          trigger={
            <Button
              variant="plain"
              className="row rounded-3 gap-2 smooth hover-bg-primary-50 app-layout-account-menu-button"
              aria-label="Account menu"
            >
              <Avatar name={currentUser?.name} size="sm" />
              <div className="is-hidden text-left leading-1-25 profile-summary">
                <div className="text-small ellipsis semibold-ink max-w-110px">
                  {firstName}
                </div>
                <div className="clip-muted text-11px max-w-110px">
                  {getRoleLabel(currentUser)}
                </div>
              </div>
              <ChevronDown className="is-hidden icon-sm text-faint app-layout-chevron-down-icon-2" />
            </Button>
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
  )
}
