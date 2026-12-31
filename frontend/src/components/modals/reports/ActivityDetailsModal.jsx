import { Badge, Modal } from '@/components/elements'
import { formatDateTime } from '@/utils/helpers/formatters'

export function ActivityDetailsModal({
  detailRow,
  setDetailRow,
  getActorName,
  getActorRole,
  ACTION_TONE,
}) {
  return (
    <Modal
      open={Boolean(detailRow)}
      onClose={() => setDetailRow(null)}
      title="Full Activity Details"
      size="md"
    >
      {detailRow && (
        <div className="stack-sm text-small">
          <div className="stack-xs rounded-3-border p-3-5 bg-surface-muted">
            <div className="between flex">
              <span className="text-muted">Timestamp</span>
              <strong className="text-strong">{formatDateTime(detailRow.createdAt)}</strong>
            </div>
            <div className="between flex">
              <span className="text-muted">Actor</span>
              <strong className="text-strong">{getActorName(detailRow)} ({getActorRole(detailRow)})</strong>
            </div>
            <div className="between flex">
              <span className="text-muted">Action</span>
              <Badge tone={ACTION_TONE[detailRow.action] || 'slate'}>
                {detailRow.action.replace(/_/g, ' ')}
              </Badge>
            </div>
            <div className="between flex">
              <span className="text-muted">Ticket Reference</span>
              <strong className="text-primary-dark code-text">{detailRow.ticketId || '—'}</strong>
            </div>
            {(detailRow.from || detailRow.to) && (
              <div className="between flex">
                <span className="text-muted">Before → After</span>
                <strong className="text-strong">{detailRow.from || '—'} → {detailRow.to || '—'}</strong>
              </div>
            )}
          </div>
          <div className="rounded-3-border p-3-5-bg-surface">
            <div className="text-semibold-title mb-1">Full Description / Reason</div>
            <p className="leading-1-625 text-secondary pre-wrap">{detailRow.reason || 'No details recorded.'}</p>
          </div>
        </div>
      )}
    </Modal>
  )
}
