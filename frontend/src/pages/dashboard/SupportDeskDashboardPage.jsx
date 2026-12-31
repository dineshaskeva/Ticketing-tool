import { useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { AlertCircle, ArrowRight, CheckCircle2, Clock, Headphones } from 'lucide-react'
import { Badge, Button } from '@/components/elements'
import { useSelector } from 'react-redux'

export default function SupportDeskDashboardPage() {
  const navigate = useNavigate()
  const currentUser = useSelector((s) => s.auth.currentUser)
  const supportTickets = useSelector((s) => s.platform.supportTickets)

  const stats = useMemo(() => {
    const mine = supportTickets.filter(
      (t) => t.assignedEmployee?.toLowerCase() === currentUser?.name?.toLowerCase()
    )
    const open = supportTickets.filter((t) => t.status === 'Open').length
    const inProgress = supportTickets.filter((t) => t.status === 'In Progress').length
    const resolved = supportTickets.filter((t) => t.status === 'Resolved').length
    return { total: supportTickets.length, myCount: mine.length, open, inProgress, resolved }
  }, [supportTickets, currentUser])

  const kpis = [
    { label: 'My Assigned Tickets', value: stats.myCount, icon: Headphones, bg: 'tone-success' },
    { label: 'Open Software Tickets', value: stats.open, icon: AlertCircle, bg: 'tone-warning' },
    { label: 'In Progress', value: stats.inProgress, icon: Clock, bg: 'tone-sky' },
    { label: 'Resolved', value: stats.resolved, icon: CheckCircle2, bg: 'tone-success' },
  ]

  return (
    <div className="stack-xl">
      <div className="stack-column-gap-4 between page-header">
        <div>
          <div className="text-small text-muted mb-1">
            Platform Support <span className="text-pale dot-separator">/</span>{' '}
            <span className="medium text-title">Dashboard</span>
          </div>
          <h1 className="page-title">
            ASKEVA Platform Support Desk
          </h1>
          <p className="text-body text-muted mt-0-5">
            Dedicated to ASKEVA Ticketing Tool software enquiries raised by Business Owners
          </p>
        </div>
        <Button rightIcon={<ArrowRight className="icon-md" />} onClick={() => navigate('/platform-support/tickets')}>
          Open My Tickets
        </Button>
      </div>

      <div className="grid-1 gap-4 stat-grid">
        {kpis.map((k) => {
          const Icon = k.icon
          return (
            <div key={k.label} className="stack-xs p-5-bg-surface-shadow rounded-4-border-80">
              <div className="row between">
                <span className="text-small text-muted text-semibold">{k.label}</span>
                <span className={`platform-support-dashboard-label ${k.bg}`}>
                  <Icon className="icon-md" />
                </span>
              </div>
              <div className="bold-tabular-strong text-3xl">{k.value}</div>
            </div>
          )
        })}
      </div>

      <div className="table-card">
        <div className="row p-4x6 between border-bottom-light">
          <div>
            <h2 className="text-large bold text-strong-2">Active Business Owner Software Tickets</h2>
            <p className="text-small text-muted">Scoped strictly to ASKEVA Ticketing Tool platform support</p>
          </div>
          <Button
            variant="plain"
            onClick={() => navigate('/platform-support/tickets')}
            className="text-small text-semibold clickable text-primary-dark platform-support-dashboard-navigate-button"
          >
            View all
          </Button>
        </div>
        <div className="divided-list">
          {supportTickets.filter((t) => t.status !== 'Resolved').slice(0, 6).map((tk) => (
            <div
              key={tk.id}
              onClick={() => navigate('/platform-support/tickets')}
              className="row hover-bg-surface-muted-70 between gap-4 clickable platform-support-dashboard-navigate-bar"
            >
              <div className="can-shrink">
                <div className="card-title-soft ellipsis">
                  <span className="text-primary-dark platform-support-dashboard-id-label">{tk.id}</span>{tk.subject}
                </div>
                <div className="text-small text-muted">{tk.business} · {tk.requestedBy} · {tk.createdAt}</div>
              </div>
              <div className="row no-shrink-gap-2">
                <Badge tone={tk.priority === 'HIGH' ? 'rose' : tk.priority === 'MEDIUM' ? 'amber' : 'sky'}>
                  {tk.priority}
                </Badge>
                <Badge tone={tk.status === 'In Progress' ? 'indigo' : 'amber'}>{tk.status}</Badge>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
