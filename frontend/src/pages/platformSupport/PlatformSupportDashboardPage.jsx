import { useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { AlertCircle, ArrowRight, CheckCircle2, Clock, Headphones } from 'lucide-react'
import { Badge, Button } from '@/components/ui'
import { useAuthStore } from '@/store/authStore'
import { usePlatformStore } from '@/store/platformStore'

export default function PlatformSupportDashboardPage() {
  const navigate = useNavigate()
  const currentUser = useAuthStore((s) => s.currentUser)
  const supportTickets = usePlatformStore((s) => s.supportTickets)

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
      <div className="page-header">
        <div>
          <div className="stat-label">
            Platform Support <span className="dot-separator">/</span>{' '}
            <span className="text-medium-weight-title">Dashboard</span>
          </div>
          <h1 className="page-title">
            ASKEVA Platform Support Desk
          </h1>
          <p className="page-subtitle">
            Dedicated to ASKEVA Ticketing Tool software enquiries raised by Business Owners
          </p>
        </div>
        <Button rightIcon={<ArrowRight className="icon-md" />} onClick={() => navigate('/platform-support/tickets')}>
          Open My Tickets
        </Button>
      </div>

      <div className="stat-grid">
        {kpis.map((k) => {
          const Icon = k.icon
          return (
            <div key={k.label} className="stat-card">
              <div className="bar">
                <span className="text-small-semibold-muted">{k.label}</span>
                <span className={`platform-support-dashboard-label ${k.bg}`}>
                  <Icon className="icon-md" />
                </span>
              </div>
              <div className="stat-number">{k.value}</div>
            </div>
          )
        })}
      </div>

      <div className="table-card">
        <div className="platform-support-dashboard-active-business-owner-bar">
          <div>
            <h2 className="section-title">Active Business Owner Software Tickets</h2>
            <p className="text-small-muted">Scoped strictly to ASKEVA Ticketing Tool platform support</p>
          </div>
          <button
            type="button"
            onClick={() => navigate('/platform-support/tickets')}
            className="platform-support-dashboard-navigate-button"
          >
            View all
          </button>
        </div>
        <div className="divided-list">
          {supportTickets.filter((t) => t.status !== 'Resolved').slice(0, 6).map((tk) => (
            <div
              key={tk.id}
              onClick={() => navigate('/platform-support/tickets')}
              className="platform-support-dashboard-navigate-bar"
            >
              <div className="can-shrink">
                <div className="text-medium-semibold-strong-clipped">
                  <span className="platform-support-dashboard-id-label">{tk.id}</span>{tk.subject}
                </div>
                <div className="text-small-muted">{tk.business} · {tk.requestedBy} · {tk.createdAt}</div>
              </div>
              <div className="row-fixed">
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
