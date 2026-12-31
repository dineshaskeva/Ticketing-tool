import { useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { AlertTriangle, ArrowRight, CheckCircle2, Clock, Flame, Ticket, Users } from 'lucide-react'
import { Badge, Button } from '@/components/elements'
import { useSelector } from 'react-redux'
import { getInternalPriorities } from '@/utils/entities/internalSupportUtils'

const INTERNAL_PRIORITIES = getInternalPriorities()

export default function InternalDashboardPage({ mode = 'overview' }) {
  const navigate = useNavigate()
  const currentUser = useSelector((s) => s.auth.currentUser)
  const tickets = useSelector((s) => s.internalSupport.tickets)
  const escalations = useSelector((s) => s.internalSupport.escalations)
  const products = useSelector((s) => s.internalSupport.products)
  const users = useSelector((s) => s.users.users)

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
      <div className="stack-column-gap-4 between page-header">
        <div>
          <div className="text-small text-muted mb-1">
            Internal Support <span className="text-pale dot-separator">/</span>{' '}
            <span className="medium text-title">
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
          <p className="text-body text-muted mt-0-5">
            ASKEVA internal product &amp; website support operations ({products.length} active products)
          </p>
        </div>
        <Button rightIcon={<ArrowRight className="icon-md" />} onClick={() => navigate(`${basePath}/tickets`)}>
          {isManager ? 'All Tickets' : 'My Tickets'}
        </Button>
      </div>

      {/* KPIs */}
      <div className="grid-1 gap-4 stat-grid">
        <div className="stack-xs p-5-bg-surface-shadow rounded-4-border-80">
          <div className="row text-small text-muted between text-semibold">
            <span>{isManager ? 'Total Internal Tickets' : 'My Assigned Tickets'}</span>
            <Ticket className="icon-md text-primary" />
          </div>
          <div className="page-title-wide">{scopedTickets.length}</div>
          <div className="text-small text-muted">{openCount} active open</div>
        </div>
        <div className="stack-xs p-5-bg-surface-shadow rounded-4-border-80">
          <div className="row text-small text-muted between text-semibold">
            <span>Critical Open</span>
            <Flame className="icon-md text-danger-600" />
          </div>
          <div className="page-title-wide">{criticalCount}</div>
          <div className="text-small text-muted">Immediate attention</div>
        </div>
        <div className="stack-xs p-5-bg-surface-shadow rounded-4-border-80">
          <div className="row text-small text-muted between text-semibold">
            <span>{isManager || isL2 ? 'Pending Escalations' : 'Active In Progress'}</span>
            <AlertTriangle className="icon-md text-warning-600" />
          </div>
          <div className="page-title-wide">
            {isManager || isL2 ? pendingEsc : scopedTickets.filter((t) => t.status === 'In Progress').length}
          </div>
          <div className="text-small text-muted">{isManager ? 'Awaiting approval' : 'Active queue'}</div>
        </div>
        <div className="stack-xs p-5-bg-surface-shadow rounded-4-border-80">
          <div className="row text-small text-muted between text-semibold">
            <span>Resolved / Closed</span>
            <CheckCircle2 className="icon-md text-success-600" />
          </div>
          <div className="page-title-wide">{resolvedCount}</div>
          <div className="text-small text-muted">Completed tickets</div>
        </div>
      </div>

      {/* Priority Breakdown & Team Workload */}
      <div className="grid-1 gap-5 wide-grid">
        <div className="stack-md rounded-4-border-80 p-6-bg-surface-shadow internal-dashboard-priority-overview-card">
          <h2 className="text-large bold text-strong-2">Priority Overview</h2>
          <div className="stack-sm">
            {priorityCounts.map((p) => (
              <div key={p.priority} className="row text-small between p-3-bg-surface-muted rounded-3 internal-dashboard-priority-panel">
                <span className="text-semibold text-strong-2">{p.priority}</span>
                <div className="row gap-2">
                  <Badge tone={p.priority === 'Critical' ? 'rose' : p.priority === 'High' ? 'amber' : 'emerald'}>
                    {p.open} open
                  </Badge>
                  <span className="text-muted">{p.total} total</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="stack-md rounded-4-border-80 p-6-bg-surface-shadow main-card">
          <div className="row between">
            <h2 className="row text-large gap-2-bold-strong">
              <Users className="icon-md text-primary" /> L1 &amp; L2 Team Workload
            </h2>
            {isManager && (
              <Button
                variant="plain"
                onClick={() => navigate('/internal/manager/team/workload')}
                className="text-small text-semibold clickable text-primary-dark"
              >
                Manage Team
              </Button>
            )}
          </div>
          <div className="divided-list">
            {staff.map(({ user, open, resolved }) => (
              <div key={user.id} className="row text-small between pt-3-pb-3">
                <div>
                  <div className="text-semibold text-strong-2">{user.name}</div>
                  <div className="text-muted">
                    {user.role === 'INTERNAL_SUPPORT_L1' ? 'L1 Agent' : 'L2 Agent'} · {user.team || 'Core'}
                  </div>
                </div>
                <div className="row gap-2">
                  <Badge tone={user.availability === 'online' ? 'emerald' : 'amber'}>
                    <Clock className="icon-xs mr-1 inline" /> {user.availability || 'online'}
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
