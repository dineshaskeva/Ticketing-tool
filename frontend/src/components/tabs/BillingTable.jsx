import { useState } from 'react'
import { Badge, Button, FilterBar, PlanBadge, Table } from '@/components/elements'
import { formatDate, formatINR } from '@/utils/helpers/formatters'

const PAGE_SIZE = 10
const cell = { headerClassName: 'data-cell', className: 'data-cell' }

const getRowKey = (row) => `${row.activity || ''}-${row.id}`

/** Columns shared by the plan request, invoice, payment and billing history tables. */
export const BILLING_COLUMNS = {
  business: {
    ...cell,
    key: 'business',
    label: 'Business',
    render: (row) => (
      <>
        <div className="card-title-soft">{row.business}</div>
        {row.owner && <div className="text-muted">{row.owner}</div>}
      </>
    ),
  },
  plan: { ...cell, key: 'plan', label: 'Plan', render: (row) => <PlanBadge name={row.plan} /> },
  cycle: { ...cell, key: 'cycle', label: 'Cycle' },
  amount: {
    ...cell,
    key: 'amount',
    label: 'Amount',
    className: 'text-semibold data-cell text-strong-2 nowrap',
    render: (row) => formatINR(row.amount),
  },
  date: { ...cell, key: 'date', label: 'Date', className: 'data-cell-secondary nowrap', render: (row) => formatDate(row.date) },
  status: {
    ...cell,
    key: 'status',
    label: 'Status',
    className: 'data-cell nowrap',
    render: (row) => <Badge tone={row.tone} dot>{row.status}</Badge>,
  },
  invoiceNumber: {
    ...cell,
    key: 'invoiceNumber',
    label: 'Invoice Number',
    className: 'mono-bold text-strong-2 data-cell nowrap',
    render: (row) => row.invoiceNumber || <span className="text-faint">—</span>,
  },
}

const getOptions = (rows, key, allLabel) => [
  { value: 'all', label: allLabel },
  ...[...new Set(rows.map((row) => row[key]).filter(Boolean))].map((value) => ({ value, label: value })),
]

/** The latest payment of an invoice. */
export const INVOICE_PAYMENT_COLUMN = {
  ...cell,
  key: 'payment',
  label: 'Payment',
  className: 'data-cell-secondary nowrap',
  render: ({ payment }) =>
    payment ? (
      <>
        <div className="text-strong">{payment.reference || 'Recorded by ASKEVA'}</div>
        <div>{formatDate(payment.date)}</div>
      </>
    ) : (
      <span className="text-faint">Not paid yet</span>
    ),
}

const PLAN_AND_STATUS = [
  { key: 'plan', label: 'Plan', allLabel: 'All Plans' },
  { key: 'status', label: 'Status', allLabel: 'All Statuses' },
]

/**
 * Rows with search, filters (plan and status unless `filters` is given) and paging.
 * `searchKeys` are the row fields to search. A filter, like `extraFilter`, is { key, label, allLabel }.
 * `selection` adds checkboxes: { ids, onChange(ids), canSelect(row), actions }, where `actions` show once rows are ticked.
 */
export function BillingTable({ rows, columns, searchKeys, searchPlaceholder, extraFilter, filters: ownFilters = PLAN_AND_STATUS, emptyText, selection }) {
  const [search, setSearch] = useState('')
  const [values, setValues] = useState({})
  const [page, setPage] = useState(1)

  const filters = [extraFilter, ...ownFilters].filter(Boolean)
  const query = search.trim().toLowerCase()
  const shown = rows.filter(
    (row) =>
      filters.every(({ key }) => !values[key] || values[key] === 'all' || row[key] === values[key]) &&
      (!query || searchKeys.some((key) => String(row[key] || '').toLowerCase().includes(query)))
  )

  return (
    <div className="table-card">
      <FilterBar
        embedded
        search={{ value: search, onChange: setSearch, placeholder: searchPlaceholder }}
        filters={filters.map(({ key, label, allLabel }) => ({
          label,
          value: values[key] || 'all',
          onChange: (value) => setValues((prev) => ({ ...prev, [key]: value })),
          options: getOptions(rows, key, allLabel),
        }))}
        count={shown.length}
        onChange={() => {
          setPage(1)
          // A hidden row must not stay ticked
          selection?.onChange([])
        }}
      />
      {selection?.ids.length > 0 && (
        <div className="select-bar">
          <strong className="text-strong">{selection.ids.length} selected</strong>
          {selection.actions}
          <Button variant="ghost" size="sm" onClick={() => selection.onChange([])}>Clear</Button>
        </div>
      )}
      <div className="table-scroll">
        <Table
          columns={columns}
          data={shown}
          rowKey={getRowKey}
          rowSelection={
            selection && {
              selectedRowKeys: rows.filter((row) => selection.ids.includes(row.id)).map(getRowKey),
              onChange: (_, picked) => selection.onChange(picked.map((row) => row.id)),
              getCheckboxProps: (row) => ({ disabled: !selection.canSelect(row), 'aria-label': `Select ${row.business} ${row.plan || row.integration}` }),
            }
          }
          emptyText={emptyText}
          headerRowClassName="text-small-semibold-body-2 askeva-table-head"
          className="text-small"
          pagination={{ current: page, onChange: setPage, pageSize: PAGE_SIZE, hideOnSinglePage: true, showSizeChanger: false }}
        />
      </div>
    </div>
  )
}
