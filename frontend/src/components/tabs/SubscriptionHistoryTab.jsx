import { useMemo, useState } from 'react'
import { ArrowRight, GitCompareArrows } from 'lucide-react'
import { useSelector } from 'react-redux'
import { Badge, Button, FilterBar, PlanBadge, Table } from '@/components/elements'
import { PlanComparisonModal } from '@/components/modals/subscriptionmanagement/PlanComparisonModal'
import { getFullHistory, HISTORY_TYPES } from '@/utils/entities/planHistory'
import { formatDate, formatDateTime } from '@/utils/helpers/formatters'

const PAGE_SIZE = 10

const TYPE_OPTIONS = [
  { value: 'all', label: 'All Changes' },
  ...Object.entries(HISTORY_TYPES).map(([value, { label }]) => ({ value, label })),
]

const renderValue = (value, isPlan) =>
  isPlan ? <PlanBadge name={value} /> : <span className="medium text-title">{value}</span>

/** Price changes of a plan edit in short. The rest is in the comparison. */
function PlanEditSummary({ entry, onCompare }) {
  const prices = entry.changes.filter((c) => c.group === 'Pricing' && c.label !== 'Annual Save')
  const otherCount = entry.changes.length - prices.length
  return (
    <div className="stack-tight">
      {prices.map(({ label, before, after }) => (
        <div key={label} className="row gap-2 nowrap">
          <span className="text-muted">{label}</span>
          <span className="text-muted">{before}</span>
          <ArrowRight className="icon-sm text-muted" aria-label="to" />
          <strong className="text-strong">{after}</strong>
        </div>
      ))}
      {otherCount > 0 && (
        <div className="text-muted">
          {prices.length > 0 && '+ '}{otherCount} {prices.length > 0 && 'other '}{otherCount === 1 ? 'change' : 'changes'}
        </div>
      )}
      <div>
        <Button size="sm" variant="secondary" leftIcon={<GitCompareArrows className="icon-sm" />} onClick={onCompare}>
          Compare
        </Button>
      </div>
    </div>
  )
}

const getColumns = (onCompare) => [
  {
    key: 'at',
    label: 'Date & Time',
    headerClassName: 'nowrap data-cell-wide',
    className: 'nowrap text-secondary p-4x5',
    render: ({ at, isDateOnly }) => (isDateOnly ? formatDate(at) : formatDateTime(at)),
  },
  {
    key: 'business',
    label: 'Owner / Business',
    headerClassName: 'data-cell-wide',
    className: 'p-4x5',
    render: ({ business, ownerName }) => (
      <>
        <div className="text-semibold text-strong-2">{business}</div>
        <div className="text-muted">{ownerName}</div>
      </>
    ),
  },
  {
    key: 'type',
    label: 'What Happened',
    headerClassName: 'nowrap data-cell-wide',
    className: 'nowrap p-4x5',
    render: ({ type }) => <Badge tone={HISTORY_TYPES[type].tone} dot>{HISTORY_TYPES[type].label}</Badge>,
  },
  {
    key: 'change',
    label: 'Change',
    headerClassName: 'data-cell-wide',
    className: 'p-4x5',
    render: ({ from, to, note, isPlan, ...entry }) => entry.changes ? (
      <PlanEditSummary entry={entry} onCompare={() => onCompare(entry)} />
    ) : (
      <>
        <div className="row gap-2 nowrap">
          {from && renderValue(from, isPlan)}
          {from && to && <ArrowRight className="icon-sm text-muted" aria-label="to" />}
          {to && renderValue(to, isPlan)}
        </div>
        {note && <div className="text-muted mt-1">{note}</div>}
      </>
    ),
  },
  {
    key: 'by',
    label: 'Changed By',
    headerClassName: 'nowrap data-cell-wide',
    className: 'nowrap text-secondary p-4x5',
    render: ({ by }) => by || '—',
  },
]

/** Log of every plan change and plan edit, newest first. `search` is the business, owner or plan to look for. */
export function SubscriptionHistoryTab({ search, onSearch }) {
  const planHistory = useSelector((s) => s.platform.planHistory)
  const tenants = useSelector((s) => s.platform.tenants)
  const [type, setType] = useState('all')
  const [page, setPage] = useState(1)
  const [comparison, setComparison] = useState({ open: false, entry: null })

  const history = useMemo(() => getFullHistory(planHistory || [], tenants), [planHistory, tenants])
  const query = search.trim().toLowerCase()
  const rows = history.filter(
    (h) =>
      (type === 'all' || h.type === type) &&
      (!query || [h.business, h.ownerName].some((text) => text?.toLowerCase().includes(query)))
  )

  return (
    <div className="table-card">
      <FilterBar
        embedded
        search={{ value: search, onChange: onSearch, placeholder: 'Search business, owner or plan' }}
        filters={[{ label: 'Change', value: type, onChange: setType, options: TYPE_OPTIONS }]}
        count={rows.length}
        onChange={() => setPage(1)}
      />
      <div className="table-scroll">
        <Table
          columns={getColumns((entry) => setComparison({ open: true, entry }))}
          data={rows}
          scroll={{ x: 'max-content' }}
          pagination={{ current: page, onChange: setPage, pageSize: PAGE_SIZE, hideOnSinglePage: true, showSizeChanger: false }}
          emptyText="No plan changes match your filters."
          headerRowClassName="text-small-semibold-body-2 askeva-table-head"
          className="text-small"
        />
      </div>

      <PlanComparisonModal
        {...comparison}
        onClose={() => setComparison((prev) => ({ ...prev, open: false }))}
      />
    </div>
  )
}
