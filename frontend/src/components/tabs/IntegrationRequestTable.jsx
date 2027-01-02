import { IntegrationIcon } from '@/components/elements'
import { BILLING_COLUMNS, BillingTable } from '@/components/tabs/BillingTable'

const cell = { headerClassName: 'data-cell', className: 'data-cell' }

const INTEGRATION_COLUMN = {
  ...cell,
  key: 'integration',
  label: 'Integration',
  render: (row) => (
    <div className="row gap-3">
      <IntegrationIcon id={row.integrationId} />
      <div>
        <div className="card-title-soft nowrap">{row.integration}</div>
        {row.isCustom && <div className="text-muted">New integration</div>}
      </div>
    </div>
  ),
}

/** Integration requests with search, filters and paging. `renderActions(row)` fills the last column. */
export function IntegrationRequestTable({ showBusiness = false, renderActions, ...props }) {
  return (
    <BillingTable
      {...props}
      filters={[
        showBusiness && { key: 'business', label: 'Business', allLabel: 'All Businesses' },
        { key: 'integration', label: 'Integration', allLabel: 'All Integrations' },
        { key: 'status', label: 'Status', allLabel: 'All Statuses' },
      ]}
      columns={[
        showBusiness && BILLING_COLUMNS.business,
        INTEGRATION_COLUMN,
        {
          ...cell,
          key: 'notes',
          label: 'Reason',
          className: 'data-cell-secondary',
          render: (row) => (row.notes ? <div className="ellipsis max-w-220px" title={row.notes}>{row.notes}</div> : <span className="text-faint">—</span>),
        },
        { ...BILLING_COLUMNS.date, label: 'Requested On' },
        BILLING_COLUMNS.status,
        { ...cell, key: 'stage', label: 'Progress', className: 'data-cell-secondary' },
        {
          key: 'actions',
          label: 'Actions',
          headerClassName: 'text-right data-cell',
          className: 'text-right nowrap data-cell',
          render: (row) => <div className="inline-row-wide">{renderActions(row)}</div>,
        },
      ].filter(Boolean)}
    />
  )
}
