import { useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { AlertTriangle, ArrowRight, CheckCircle2, Clock, Flame, Ticket, Users } from 'lucide-react'
import { Badge, Button } from '@/components/ui'
import { useAuthStore } from '@/store/authStore'
import { INTERNAL_PRIORITIES, useInternalSupportStore } from '@/store/internalSupportStore'
import { useUserStore } from '@/store/userStore'

export default function InternalDashboardPage({ mode = 'overview' }) {
  const navigate = useNavigate()
  const currentUser = useAuthStore((s) => s.currentUser)
  const tickets = useInternalSupportStore((s) => s.tickets)
  const escalations = useInternalSupportStore((s) => s.escalations)
  const products = useInternalSupportStore((s) => s.products)
  const users = useUserStore((s) => s.users)

  const role = currentUser?.role
  const isManager = ['INTERNAL_SUPPORT_MANAGER', 'INTERNAL_SUPPORT'].includes(role)
  const isL1 = role === 'INTERNAL_SUPPORT_L1'
  const isL2 = role === 'INTERNAL_SUPPORT_L2'

  const myTickets = useMemo(
    () => tickets.filter((t) => t.assigneeId === currentUser?.id),
    [tickets, currentUser]
  )

  const scopedTickets = isManager ? tickets : myTickets
  const pendingEsc = escalations.filter((e) => e.status === 'pending').length
  const openCount = scopedTickets.filter((t) => !['Resolved', 'Closed'].includes(t.status)).length
  const criticalCount = scopedTickets.filter((t) => t.priority === 'Critical' && !['Resolved', 'Closed'].includes(t.status)).length
  const resolvedCount = scopedTickets.filter((t) => ['Resolved', 'Closed'].includes(t.status)).length

  const staff = useMemo(
    () =>
      users
        .filter((u) => ['INTERNAL_SUPPORT_L1', 'INTERNAL_SUPPORT_L2'].includes(u.role))
        .map((u) => ({
          user: u,
          open: tickets.filter((t) => t.assigneeId === u.id && !['Resolved', 'Closed'].includes(t.status)).length,
          resolved: tickets.filter((t) => t.assigneeId === u.id && ['Resolved', 'Closed'].includes(t.status)).length,
        })),
    [users, tickets]
  )

  const priorityCounts = useMemo(
    () =>
      INTERNAL_PRIORITIES.map((p) => ({
        priority: p,
        total: tickets.filter((t) => t.priority === p).length,
        open: tickets.filter((t) => t.priority === p && !['Resolved', 'Closed'].includes(t.status)).length,
      })),
    [tickets]
  )

  const basePath = isManager ? '/internal/manager' : isL1 ? '/internal/l1' : '/internal/l2'

  return (
    <div className="stack-xl">
      <div className="page-header">
        <div>
          <div className="stat-label">
            Internal Support <span className="dot-separator">/</span>{' '}
            <span className="text-medium-weight-title">
              {mode === 'priority' ? 'Priority Overview' : mode === 'workload' ? 'Team Workload' : 'Dashboard'}
            </span>
          </div>
          <h1 className="page-title">
            {isManager
              ? mode === 'priority'
                ? 'Priority Overview'
                : mode === 'workload'
                ? 'Internal Team Workload'
                : 'Internal Support Manager Dashboard'
              : isL1
              ? 'Internal Support L1 Dashboard'
              : 'Internal Support L2 Dashboard'}
          </h1>
          <p className="page-subtitle">
            ASKEVA internal product &amp; website support operations ({products.length} active products)
          </p>
        </div>
        <Button rightIcon={<ArrowRight className="icon-md" />} onClick={() => navigate(`${basePath}/tickets`)}>
          {isManager ? 'All Tickets' : 'My Tickets'}
        </Button>
      </div>

      {/* KPIs */}
      <div className="stat-grid">
        <div className="stat-card">
          <div className="internal-dashboard-total-internal-tickets-bar">
            <span>{isManager ? 'Total Internal Tickets' : 'My Assigned Tickets'}</span>
            <Ticket className="icon-md-primary" />
          </div>
          <div className="page-title-wide">{scopedTickets.length}</div>
          <div className="text-small-muted">{openCount} active open</div>
        </div>
        <div className="stat-card">
          <div className="internal-dashboard-total-internal-tickets-bar">
            <span>Critical Open</span>
            <Flame className="icon-md-danger" />
          </div>
          <div className="page-title-wide">{criticalCount}</div>
          <div className="text-small-muted">Immediate attention</div>
        </div>
        <div className="stat-card">
          <div className="internal-dashboard-total-internal-tickets-bar">
            <span>{isManager || isL2 ? 'Pending Escalations' : 'Active In Progress'}</span>
            <AlertTriangle className="icon-md-warning" />
          </div>
          <div className="page-title-wide">
            {isManager || isL2 ? pendingEsc : scopedTickets.filter((t) => t.status === 'In Progress').length}
          </div>
          <div className="text-small-muted">{isManager ? 'Awaiting approval' : 'Active queue'}</div>
        </div>
        <div className="stat-card">
          <div className="internal-dashboard-total-internal-tickets-bar">
            <span>Resolved / Closed</span>
            <CheckCircle2 className="internal-dashboard-check-circle2-icon" />
          </div>
          <div className="page-title-wide">{resolvedCount}</div>
          <div className="text-small-muted">Completed tickets</div>
        </div>
      </div>

      {/* Priority Breakdown & Team Workload */}
      <div className="wide-grid">
        <div className="internal-dashboard-priority-overview-card">
          <h2 className="section-title">Priority Overview</h2>
          <div className="stack-sm">
            {priorityCounts.map((p) => (
              <div key={p.priority} className="internal-dashboard-priority-panel">
                <span className="text-semibold-strong">{p.priority}</span>
                <div className="row">
                  <Badge tone={p.priority === 'Critical' ? 'rose' : p.priority === 'High' ? 'amber' : 'emerald'}>
                    {p.open} open
                  </Badge>
                  <span className="text-muted">{p.total} total</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="main-card">
          <div className="bar">
            <h2 className="internal-dashboard-l1-l2-team-heading">
              <Users className="icon-md-primary" /> L1 &amp; L2 Team Workload
            </h2>
            {isManager && (
              <button
                type="button"
                onClick={() => navigate('/internal/manager/team/workload')}
                className="internal-dashboard-navigate-button"
              >
                Manage Team
              </button>
            )}
          </div>
          <div className="divided-list">
            {staff.map(({ user, open, resolved }) => (
              <div key={user.id} className="internal-dashboard-name-bar">
                <div>
                  <div className="text-semibold-strong">{user.name}</div>
                  <div className="text-muted">
                    {user.role === 'INTERNAL_SUPPORT_L1' ? 'L1 Agent' : 'L2 Agent'} · {user.team || 'Core'}
                  </div>
                </div>
                <div className="row">
                  <Badge tone={user.availability === 'online' ? 'emerald' : 'amber'}>
                    <Clock className="icon-xs-inline" /> {user.availability || 'online'}
                  </Badge>
                  <Badge tone="sky">{open} open</Badge>
                  <span className="text-muted">{resolved} done</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
