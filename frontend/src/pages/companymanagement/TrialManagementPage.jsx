import { useMemo, useState } from 'react'
import { Eye, History, MessageSquareQuote, MoreVertical, ShieldCheck } from 'lucide-react'
import { Badge, Button, Drawer, Dropdown, FilterBar, Table } from '@/components/elements'
import { getTrialStatus } from '@/services/tenantService'
import { useSelector } from 'react-redux'
import { formatDate, formatINR } from '@/utils/helpers/formatters'

const PAGE_SIZE = 6

export default function TrialManagementPage() {
  const tenants = useSelector((s) => s.platform.tenants)
  const plans = useSelector((s) => s.platform.plans)
  const trialFeedbacks = useSelector((s) => s.platform.trialFeedbacks)
  const subscriptionRequests = useSelector((s) => s.platform.subscriptionRequests)
  const invoices = useSelector((s) => s.platform.invoices)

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
    <div className="stack-lg">
      <div>
        <h1 className="page-title">
          14-Day Trial Management
        </h1>
        <p className="text-body text-muted mt-0-5">
          Monitor 14-day free trial windows, customer feedback, and conversion requests
        </p>
      </div>

      {/* Filters */}
      <FilterBar
        search={{ value: search, onChange: setSearch, placeholder: 'Search business or Business Owner' }}
        filters={[
          {
            label: 'Trial',
            value: filter,
            onChange: setFilter,
            options: [
              { value: 'all', label: 'All Trials' },
              { value: 'active', label: 'Active Trials' },
              { value: 'expiring', label: 'Expiring Soon (≤3 days)' },
              { value: 'expired', label: 'Expired Trials' },
              { value: 'converted', label: 'Converted Trials' },
            ],
          },
        ]}
        count={filtered.length}
        onChange={() => setPage(1)}
      />

      {/* Table */}
      <div className="table-card">
        <div className="table-scroll">
          <Table
            columns={[
              {
                key: 'business_owner',
                label: <>Business &amp; Owner</>,
                headerClassName: 'data-cell',
                className: 'data-cell',
                render: (row) => (
                  <><div className="card-title-soft">{row.t.name}</div>
                  <div className="text-muted">{row.t.ownerName} ({row.t.ownerEmail})</div></>
                ),
              },
              {
                key: 'trial_start_end',
                label: 'Trial Start → End',
                headerClassName: 'data-cell',
                className: 'nowrap data-cell text-body-2',
                render: (row) => (
                  <>{formatDate(row.t.trialStartedAt || row.t.joinedAt)} &rarr;{' '}
                  {formatDate(row.trial.trialEndsAt)}</>
                ),
              },
              {
                key: 'remaining_days',
                label: 'Remaining Days',
                headerClassName: 'data-cell',
                className: 'text-semibold-title nowrap data-cell',
                render: (row) => row.category === 'converted' ? 'Converted' : `${row.trial.daysRemaining} day(s)`,
              },
              {
                key: 'trial_status',
                label: 'Trial Status',
                headerClassName: 'data-cell',
                className: 'nowrap data-cell',
                render: (row) => (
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
                ),
              },
              {
                key: 'feedback',
                label: 'Feedback',
                headerClassName: 'data-cell',
                className: 'nowrap data-cell',
                render: (row) => row.feedback.length > 0 ? (
                    <Badge tone="emerald">Submitted ({row.feedback[0].rating}/5)</Badge>
                  ) : (
                    <span className="text-faint">Pending</span>
                  ),
              },
              {
                key: 'conversion_status',
                label: 'Conversion Status',
                headerClassName: 'data-cell',
                className: 'nowrap data-cell',
                render: (row) => row.category === 'converted' ? (
                    <Badge tone="emerald">Paid Active</Badge>
                  ) : row.convReq ? (
                    <Badge tone={row.convReq.status === 'pending' ? 'amber' : 'slate'}>
                      Request {row.convReq.status}
                    </Badge>
                  ) : (
                    <span className="text-faint">Not Requested</span>
                  ),
              },
              {
                key: 'actions',
                label: 'Actions',
                headerClassName: 'text-right data-cell',
                className: 'text-right nowrap data-cell',
                render: (row) => (
                  <Dropdown
                    trigger={
                      <Button
                        variant="plain"
                        className="p-1-5-rounded-2 text-muted clickable hover-bg-surface-subtle hover-strong"
                      >
                        <MoreVertical className="icon-md" />
                      </Button>
                    }
                    items={[
                      {
                        label: 'View Trial Details',
                        icon: <Eye className="icon-md" />,
                        onClick: () => setDrawer({ row, tab: 'details' }),
                      },
                      {
                        label: 'View Trial Feedback',
                        icon: <MessageSquareQuote className="icon-md" />,
                        onClick: () => setDrawer({ row, tab: 'feedback' }),
                      },
                      {
                        label: 'View Conversion Request',
                        icon: <ShieldCheck className="icon-md" />,
                        onClick: () => setDrawer({ row, tab: 'conversion' }),
                      },
                      {
                        label: 'View Subscription History',
                        icon: <History className="icon-md" />,
                        onClick: () => setDrawer({ row, tab: 'history' }),
                      },
                    ]}
                  />
                ),
              },
            ]}
            data={paged}
            rowKey={(row) => row.t.id}
            emptyText="No trial records match your filters."
            headerRowClassName="text-small-semibold-body-2 askeva-table-head"
            className="text-small"
          />
        </div>

        {/* Pagination */}
        <div className="row text-small text-muted between p-3x5 table-footer">
          <span>Showing {paged.length} of {filtered.length} record(s)</span>
          <div className="row gap-2">
            <Button variant="secondary" size="sm" disabled={safePage <= 1} onClick={() => setPage((p) => p - 1)}>
              Previous
            </Button>
            <span className="medium text-body-2">Page {safePage} of {totalPages}</span>
            <Button
              variant="secondary"
              size="sm"
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => p + 1)}
            >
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
            <div className="stack-md text-small">
              <div className="gap-1-5 border-bottom-light wrap flex pb-3">
                {[
                  ['details', 'Trial Details'],
                  ['feedback', 'Trial Feedback'],
                  ['conversion', 'Conversion Request'],
                  ['history', 'Sub History'],
                ].map(([k, l]) => (
                  <Button
                    key={k}
                    variant="plain"
                    onClick={() => setDrawer({ row, tab: k })}
                    className={`trial-management-drawer-button ${
                      tab === k ? 'fill-primary' : 'tone-neutral'
                    }`}
                  >
                    {l}
                  </Button>
                ))}
              </div>

              {tab === 'details' && (
                <div className="stack-xs">
                  <div><span className="text-faint">Business:</span> <strong>{row.t.name}</strong></div>
                  <div><span className="text-faint">Business Owner:</span> <strong>{row.t.ownerName} ({row.t.ownerEmail})</strong></div>
                  <div><span className="text-faint">Trial Plan:</span> <strong>{row.plan?.name || row.t.plan}</strong></div>
                  <div><span className="text-faint">Start Date:</span> <strong>{formatDate(row.t.trialStartedAt || row.t.joinedAt)}</strong></div>
                  <div><span className="text-faint">End Date:</span> <strong>{formatDate(row.trial.trialEndsAt)}</strong></div>
                  <div><span className="text-faint">Remaining:</span> <strong>{row.trial.daysRemaining} day(s)</strong></div>
                </div>
              )}

              {tab === 'feedback' && (
                <div className="stack-xs">
                  {row.feedback.length === 0 ? (
                    <div className="text-muted">No trial feedback submitted yet.</div>
                  ) : (
                    row.feedback.map((f) => (
                      <div key={f.id} className="stack-tight rounded-3-border p-3">
                        <div className="text-semibold">Rating: {f.rating}/5 · {f.submittedBy}</div>
                        <div className="text-secondary">{f.feedback}</div>
                      </div>
                    ))
                  )}
                </div>
              )}

              {tab === 'conversion' && (
                <div>
                  {!row.convReq ? (
                    <div className="text-muted">No conversion request submitted yet.</div>
                  ) : (
                    <div className="field-stack rounded-3-border p-3">
                      <div className="text-semibold">{row.convReq.requestType} — {row.convReq.requestedPlanName} ({row.convReq.cycle})</div>
                      <div>Amount: <strong>{formatINR(row.convReq.amount)}</strong></div>
                      <div>Status: <Badge tone="amber">{row.convReq.status}</Badge></div>
                      <div className="text-secondary">{row.convReq.notes}</div>
                    </div>
                  )}
                </div>
              )}

              {tab === 'history' && (
                <div className="stack-xs">
                  {tenantInvoices.length === 0 ? (
                    <div className="text-muted">No subscription history recorded.</div>
                  ) : (
                    tenantInvoices.map((inv) => (
                      <div key={inv.id} className="rounded-3-border between flex p-3">
                        <div>
                          <div className="text-semibold">{inv.id}</div>
                          <div className="text-muted">{inv.plan} · {inv.date}</div>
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
