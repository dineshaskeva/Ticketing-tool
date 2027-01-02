import { Badge, Button, Modal, PlanBadge, Table } from '@/components/elements'
import { formatDateTime } from '@/utils/helpers/formatters'

const TONES = { up: 'emerald', down: 'rose', none: 'slate' }

const COLUMNS = [
  {
    key: 'label',
    label: 'What Changed',
    headerClassName: 'nowrap data-cell',
    className: 'data-cell',
    render: ({ label, group }) => (
      <>
        <div className="text-semibold text-strong-2">{label}</div>
        <div className="text-11px text-muted">{group}</div>
      </>
    ),
  },
  { key: 'before', label: 'Before', headerClassName: 'data-cell', className: 'data-cell text-muted' },
  {
    key: 'after',
    label: 'After',
    headerClassName: 'data-cell',
    className: 'data-cell',
    render: ({ after }) => <strong className="text-strong">{after}</strong>,
  },
  {
    key: 'difference',
    label: 'Difference',
    headerClassName: 'data-cell',
    className: 'nowrap data-cell',
    render: ({ difference, direction }) => <Badge tone={TONES[direction]}>{difference || 'Updated'}</Badge>,
  },
]

/** Before and after of one plan edit, from a "Plan Edited" entry of the history. */
export function PlanComparisonModal({ entry, open, onClose }) {
  if (!entry) return null
  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Plan Comparison"
      description={`Edited by ${entry.by} on ${formatDateTime(entry.at)}`}
      size="2xl"
      footer={<Button variant="secondary" onClick={onClose}>Close</Button>}
    >
      <div className="stack-md">
        <div className="row wrap gap-2">
          <PlanBadge name={entry.plan} size="lg" />
          <span className="text-small text-muted">{entry.ownerName}</span>
        </div>
        <div className="table-scroll">
          <Table
            columns={COLUMNS}
            data={entry.changes}
            rowKey={(change) => `${change.label}-${change.direction}`}
            headerRowClassName="text-small text-semibold askeva-table-head"
            className="table-compact text-small"
          />
        </div>
      </div>
    </Modal>
  )
}
