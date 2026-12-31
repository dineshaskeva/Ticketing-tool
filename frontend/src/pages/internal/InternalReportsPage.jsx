import { useMemo } from 'react'
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { INTERNAL_STATUSES, useInternalSupportStore } from '@/store/internalSupportStore'

export default function InternalReportsPage() {
  const tickets = useInternalSupportStore((s) => s.tickets)
  const products = useInternalSupportStore((s) => s.products)
  const escalations = useInternalSupportStore((s) => s.escalations)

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
        <p className="page-subtitle">
          Ticket volume, escalation rate, and product-wise breakdown across ASKEVA websites &amp; services
        </p>
      </div>

      <div className="three-column-grid">
        <div className="internal-reports-total-internal-tickets-card">
          <div className="text-small-semibold-muted">Total Internal Tickets</div>
          <div className="stat-value">{tickets.length}</div>
        </div>
        <div className="internal-reports-total-internal-tickets-card">
          <div className="text-small-semibold-muted">Resolved / Closed</div>
          <div className="internal-reports-text">
            {tickets.filter((t) => ['Resolved', 'Closed'].includes(t.status)).length}
          </div>
        </div>
        <div className="internal-reports-total-internal-tickets-card">
          <div className="text-small-semibold-muted">L1-to-L2 Escalations</div>
          <div className="internal-reports-text-2">{escalations.length}</div>
        </div>
      </div>

      <div className="internal-reports-tickets-status-grid">
        <div className="card">
          <h2 className="section-title">Tickets by Status</h2>
          <div className="internal-reports-block">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={statusData}>
                <XAxis dataKey="status" axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: '#64748b' }} />
                <YAxis allowDecimals={false} axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: '#94a3b8' }} />
                <Tooltip />
                <Bar dataKey="count" fill="#28a735" radius={[8, 8, 4, 4]} barSize={36} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card">
          <h2 className="section-title">Tickets by Product / Website</h2>
          <div className="stack-sm">
            {productData.map((p) => (
              <div key={p.name} className="internal-reports-name-panel">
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
