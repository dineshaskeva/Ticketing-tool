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
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Internal Support Reports</h1>
        <p className="text-sm text-slate-500 mt-0.5">
          Ticket volume, escalation rate, and product-wise breakdown across ASKEVA websites &amp; services
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-5">
          <div className="text-xs font-semibold text-slate-500">Total Internal Tickets</div>
          <div className="text-2xl font-bold text-slate-900 mt-1">{tickets.length}</div>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-5">
          <div className="text-xs font-semibold text-slate-500">Resolved / Closed</div>
          <div className="text-2xl font-bold text-emerald-700 mt-1">
            {tickets.filter((t) => ['Resolved', 'Closed'].includes(t.status)).length}
          </div>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-5">
          <div className="text-xs font-semibold text-slate-500">L1-to-L2 Escalations</div>
          <div className="text-2xl font-bold text-amber-700 mt-1">{escalations.length}</div>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-6 space-y-4">
          <h2 className="text-base font-bold text-slate-900">Tickets by Status</h2>
          <div className="h-[240px]">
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

        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-6 space-y-4">
          <h2 className="text-base font-bold text-slate-900">Tickets by Product / Website</h2>
          <div className="space-y-3">
            {productData.map((p) => (
              <div key={p.name} className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between text-xs">
                <span className="font-semibold text-slate-800">{p.name}</span>
                <span className="font-bold text-brand-700">{p.count} ticket(s)</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
