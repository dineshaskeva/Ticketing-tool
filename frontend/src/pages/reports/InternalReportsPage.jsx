import { useMemo } from 'react'
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { useSelector } from 'react-redux'
import { getInternalStatuses } from '@/utils/entities/internalSupportUtils'

const INTERNAL_STATUSES = getInternalStatuses()

export default function InternalReportsPage() {
  const tickets = useSelector((s) => s.internalSupport.tickets)
  const products = useSelector((s) => s.internalSupport.products)
  const escalations = useSelector((s) => s.internalSupport.escalations)

  const statusData = useMemo(
    () =>
      INTERNAL_STATUSES.map((status) => ({
        status,
        count: tickets.filter((t) => t.status === status).length,
      })),
    [tickets]
  )

  const productData = useMemo(
    () =>
      products.map((p) => ({
        name: p.name,
        count: tickets.filter((t) => t.productId === p.id).length,
      })),
    [products, tickets]
  )

  return (
    <div className="stack-xl">
      <div>
        <h1 className="page-title">Internal Support Reports</h1>
        <p className="text-body text-muted mt-0-5">
          Ticket volume, escalation rate, and product-wise breakdown across ASKEVA websites &amp; services
        </p>
      </div>

      <div className="grid-1 gap-4 three-column-grid">
        <div className="p-5-bg-surface-shadow rounded-4-border-80">
          <div className="text-small text-muted text-semibold">Total Internal Tickets</div>
          <div className="text-3xl bold mt-1 text-strong-2">{tickets.length}</div>
        </div>
        <div className="p-5-bg-surface-shadow rounded-4-border-80">
          <div className="text-small text-muted text-semibold">Resolved / Closed</div>
          <div className="text-3xl bold text-success-700 mt-1">
            {tickets.filter((t) => ['Resolved', 'Closed'].includes(t.status)).length}
          </div>
        </div>
        <div className="p-5-bg-surface-shadow rounded-4-border-80">
          <div className="text-small text-muted text-semibold">L1-to-L2 Escalations</div>
          <div className="text-3xl bold mt-1 text-warning-700">{escalations.length}</div>
        </div>
      </div>

      <div className="grid-1 gap-5 internal-reports-tickets-status-grid">
        <div className="card">
          <h2 className="text-large bold text-strong-2">Tickets by Status</h2>
          <div className="internal-reports-block">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={statusData}>
                <XAxis dataKey="status" axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: 'var(--text-muted)' }} />
                <YAxis allowDecimals={false} axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: 'var(--gray-400)' }} />
                <Tooltip />
                <Bar dataKey="count" fill="var(--primary)" radius={[8, 8, 4, 4]} barSize={36} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card">
          <h2 className="text-large bold text-strong-2">Tickets by Product / Website</h2>
          <div className="stack-sm">
            {productData.map((p) => (
              <div key={p.name} className="row text-small rounded-3-border between p-3-bg-surface-muted">
                <span className="text-semibold-title">{p.name}</span>
                <span className="text-bold-primary-dark">{p.count} ticket(s)</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
