import { useMemo, useState } from 'react'
import { Eye, History, MessageSquareQuote, MoreVertical, Search, ShieldCheck } from 'lucide-react'
import { Badge, Button, Drawer, Dropdown } from '@/components/ui'
import { getTrialStatus } from '@/services/tenantService'
import { usePlatformStore } from '@/store/platformStore'
import { formatDate, formatINR } from '@/utils/helpers/formatters'

const PAGE_SIZE = 6

export default function TrialManagementPage() {
  const tenants = usePlatformStore((s) => s.tenants)
  const plans = usePlatformStore((s) => s.plans)
  const trialFeedbacks = usePlatformStore((s) => s.trialFeedbacks)
  const subscriptionRequests = usePlatformStore((s) => s.subscriptionRequests)
  const invoices = usePlatformStore((s) => s.invoices)

  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState('all')
  const [page, setPage] = useState(1)
  const [drawer, setDrawer] = useState(null) // { row, tab }

  const rows = useMemo(() => {
    return tenants.map((t) => {
      const plan = plans.find((p) => p.id === t.planId)
      const trial = getTrialStatus(t)
      const feedback = (trialFeedbacks || []).filter((f) => f.tenantId === t.id)
      const convReq = (subscriptionRequests || []).find((r) => r.tenantId === t.id)

      const category =
        t.status === 'active'
          ? 'converted'
          : trial.isExpired
          ? 'expired'
          : trial.daysRemaining <= 3
          ? 'expiring'
          : 'active'

      return {
        t,
        plan,
        trial,
        feedback,
        convReq,
        category,
      }
    })
  }, [tenants, plans, trialFeedbacks, subscriptionRequests])

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return rows.filter((r) => {
      if (filter === 'active' && r.category !== 'active' && r.category !== 'expiring') return false
      if (filter === 'expiring' && r.category !== 'expiring') return false
      if (filter === 'expired' && r.category !== 'expired') return false
      if (filter === 'converted' && r.category !== 'converted') return false
      if (!q) return true
      return (
        r.t.name.toLowerCase().includes(q) ||
        r.t.ownerName.toLowerCase().includes(q) ||
        r.t.ownerEmail.toLowerCase().includes(q)
      )
    })
  }, [rows, search, filter])

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const safePage = Math.min(page, totalPages)
  const paged = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE)

  return (
    <div className="space-y-5">
      <div>
        <div className="text-xs text-slate-500 mb-1">
          Super Admin <span className="mx-1.5 text-slate-300">/</span> Billing &amp; Subscriptions{' '}
          <span className="mx-1.5 text-slate-300">/</span>{' '}
          <span className="text-slate-800 font-medium">Trial Management</span>
        </div>
        <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
          14-Day Trial Management
        </h1>
        <p className="text-sm text-slate-500 mt-0.5">
          Monitor 14-day free trial windows, customer feedback, and conversion requests
        </p>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-3.5 flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value)
              setPage(1)
            }}
            placeholder="Search business or Business Owner..."
            className="w-full h-9 pl-9 pr-3 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-brand-500"
          />
        </div>
        <select
          value={filter}
          onChange={(e) => {
            setFilter(e.target.value)
            setPage(1)
          }}
          className="h-9 px-3 rounded-xl border border-slate-200 text-xs bg-white"
        >
          <option value="all">All Trials</option>
          <option value="active">Active Trials</option>
          <option value="expiring">Expiring Soon (&le;3 days)</option>
          <option value="expired">Expired Trials</option>
          <option value="converted">Converted Trials</option>
        </select>
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="askeva-table-head text-xs font-semibold text-slate-700 border-b border-slate-200">
                <th className="py-3.5 px-4">Business &amp; Owner</th>
                <th className="py-3.5 px-4">Trial Start &rarr; End</th>
                <th className="py-3.5 px-4">Remaining Days</th>
                <th className="py-3.5 px-4">Trial Status</th>
                <th className="py-3.5 px-4">Feedback</th>
                <th className="py-3.5 px-4">Conversion Status</th>
                <th className="py-3.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {paged.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-slate-500">
                    No trial records match your filters.
                  </td>
                </tr>
              ) : (
                paged.map((row) => (
                  <tr key={row.t.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3.5 px-4">
                      <div className="font-semibold text-slate-900 text-sm">{row.t.name}</div>
                      <div className="text-slate-500">{row.t.ownerName} ({row.t.ownerEmail})</div>
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap text-slate-700">
                      {formatDate(row.t.trialStartedAt || row.t.joinedAt)} &rarr;{' '}
                      {formatDate(row.trial.trialEndsAt)}
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap font-semibold text-slate-800">
                      {row.category === 'converted' ? 'Converted' : `${row.trial.daysRemaining} day(s)`}
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <Badge
                        tone={
                          row.category === 'converted'
                            ? 'emerald'
                            : row.category === 'expired'
                            ? 'rose'
                            : row.category === 'expiring'
                            ? 'amber'
                            : 'sky'
                        }
                      >
                        {row.category === 'converted'
                          ? 'Converted'
                          : row.category === 'expired'
                          ? 'Expired'
                          : row.category === 'expiring'
                          ? 'Expiring Soon'
                          : 'Active Trial'}
                      </Badge>
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      {row.feedback.length > 0 ? (
                        <Badge tone="emerald">Submitted ({row.feedback[0].rating}/5)</Badge>
                      ) : (
                        <span className="text-slate-400">Pending</span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      {row.category === 'converted' ? (
                        <Badge tone="emerald">Paid Active</Badge>
                      ) : row.convReq ? (
                        <Badge tone={row.convReq.status === 'pending' ? 'amber' : 'slate'}>
                          Request {row.convReq.status}
                        </Badge>
                      ) : (
                        <span className="text-slate-400">Not Requested</span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      <Dropdown
                        trigger={
                          <button
                            type="button"
                            className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500 hover:text-slate-900 cursor-pointer"
                          >
                            <MoreVertical className="w-4 h-4" />
                          </button>
                        }
                        items={[
                          {
                            label: 'View Trial Details',
                            icon: <Eye className="w-4 h-4" />,
                            onClick: () => setDrawer({ row, tab: 'details' }),
                          },
                          {
                            label: 'View Trial Feedback',
                            icon: <MessageSquareQuote className="w-4 h-4" />,
                            onClick: () => setDrawer({ row, tab: 'feedback' }),
                          },
                          {
                            label: 'View Conversion Request',
                            icon: <ShieldCheck className="w-4 h-4" />,
                            onClick: () => setDrawer({ row, tab: 'conversion' }),
                          },
                          {
                            label: 'View Subscription History',
                            icon: <History className="w-4 h-4" />,
                            onClick: () => setDrawer({ row, tab: 'history' }),
                          },
                        ]}
                      />
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="px-5 py-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
          <span>Showing {paged.length} of {filtered.length} record(s)</span>
          <div className="flex items-center gap-2">
            <Button variant="secondary" size="sm" disabled={safePage <= 1} onClick={() => setPage((p) => p - 1)}>
              Previous
            </Button>
            <span className="font-medium text-slate-700">Page {safePage} of {totalPages}</span>
            <Button variant="secondary" size="sm" disabled={safePage >= totalPages} onClick={() => setPage((p) => p + 1)}>
              Next
            </Button>
          </div>
        </div>
      </div>

      {/* Trial Drawer */}
      <Drawer
        open={Boolean(drawer)}
        onClose={() => setDrawer(null)}
        title={drawer ? `${drawer.row.t.name} — 14-Day Trial` : ''}
      >
        {drawer && (() => {
          const { row, tab } = drawer
          const tenantInvoices = invoices.filter((i) => i.tenantId === row.t.id)
          return (
            <div className="space-y-4 text-xs">
              <div className="flex flex-wrap gap-1.5 pb-3 border-b border-slate-100">
                {[
                  ['details', 'Trial Details'],
                  ['feedback', 'Trial Feedback'],
                  ['conversion', 'Conversion Request'],
                  ['history', 'Sub History'],
                ].map(([k, l]) => (
                  <button
                    key={k}
                    type="button"
                    onClick={() => setDrawer({ row, tab: k })}
                    className={`px-2.5 py-1 rounded-lg font-medium cursor-pointer ${
                      tab === k ? 'bg-brand-600 text-white' : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    {l}
                  </button>
                ))}
              </div>

              {tab === 'details' && (
                <div className="space-y-2">
                  <div><span className="text-slate-400">Business:</span> <strong>{row.t.name}</strong></div>
                  <div><span className="text-slate-400">Business Owner:</span> <strong>{row.t.ownerName} ({row.t.ownerEmail})</strong></div>
                  <div><span className="text-slate-400">Trial Plan:</span> <strong>{row.plan?.name || row.t.plan}</strong></div>
                  <div><span className="text-slate-400">Start Date:</span> <strong>{formatDate(row.t.trialStartedAt || row.t.joinedAt)}</strong></div>
                  <div><span className="text-slate-400">End Date:</span> <strong>{formatDate(row.trial.trialEndsAt)}</strong></div>
                  <div><span className="text-slate-400">Remaining:</span> <strong>{row.trial.daysRemaining} day(s)</strong></div>
                </div>
              )}

              {tab === 'feedback' && (
                <div className="space-y-2">
                  {row.feedback.length === 0 ? (
                    <div className="text-slate-500">No trial feedback submitted yet.</div>
                  ) : (
                    row.feedback.map((f) => (
                      <div key={f.id} className="p-3 rounded-xl border border-slate-200 space-y-1">
                        <div className="font-semibold">Rating: {f.rating}/5 · {f.submittedBy}</div>
                        <div className="text-slate-600">{f.feedback}</div>
                      </div>
                    ))
                  )}
                </div>
              )}

              {tab === 'conversion' && (
                <div>
                  {!row.convReq ? (
                    <div className="text-slate-500">No conversion request submitted yet.</div>
                  ) : (
                    <div className="p-3 rounded-xl border border-slate-200 space-y-1.5">
                      <div className="font-semibold">{row.convReq.requestType} — {row.convReq.requestedPlanName} ({row.convReq.cycle})</div>
                      <div>Amount: <strong>{formatINR(row.convReq.amount)}</strong></div>
                      <div>Status: <Badge tone="amber">{row.convReq.status}</Badge></div>
                      <div className="text-slate-600">{row.convReq.notes}</div>
                    </div>
                  )}
                </div>
              )}

              {tab === 'history' && (
                <div className="space-y-2">
                  {tenantInvoices.length === 0 ? (
                    <div className="text-slate-500">No subscription history recorded.</div>
                  ) : (
                    tenantInvoices.map((inv) => (
                      <div key={inv.id} className="p-3 rounded-xl border border-slate-200 flex justify-between">
                        <div>
                          <div className="font-semibold">{inv.id}</div>
                          <div className="text-slate-500">{inv.plan} · {inv.date}</div>
                        </div>
                        <Badge tone={inv.status === 'Paid' ? 'emerald' : 'sky'}>{inv.status}</Badge>
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>
          )
        })()}
      </Drawer>
    </div>
  )
}
