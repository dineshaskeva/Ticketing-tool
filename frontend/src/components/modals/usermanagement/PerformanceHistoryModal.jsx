import { Modal, StatusBadge } from '@/components/elements'
import { getSlaStatus } from '@/utils/domain/sla'
import { formatDate } from '@/utils/helpers/formatters'

export function PerformanceHistoryModal({
  currentUser,
  tickets,
  perfHistoryUser,
  setPerfHistoryUser,
}) {
  return (
    <Modal
      open={Boolean(perfHistoryUser)}
      onClose={() => setPerfHistoryUser(null)}
      title={perfHistoryUser ? `Performance History — ${perfHistoryUser.name}` : 'Performance History'}
      size="lg"
    >
      {perfHistoryUser && (() => {
        const memberTickets = tickets.filter(
          (t) => t.companyId === currentUser?.companyId && t.assigneeId === perfHistoryUser.id
        )
        const resolved = memberTickets.filter((t) => ['resolved', 'closed'].includes(t.status))
        const breached = memberTickets.filter((t) => getSlaStatus(t).riskLevel === 'breached').length
        const compliance = memberTickets.length > 0 ? Math.round(((memberTickets.length - breached) / memberTickets.length) * 100) : 100
        return (
          <div className="stack-md">
            <div className="gap-3 grid-cols-3">
              <div className="rounded-3-border p-3-bg-surface-muted">
                <div className="text-11px text-muted">Total Handled</div>
                <div className="bold-tabular-strong text-xl">{memberTickets.length}</div>
              </div>
              <div className="rounded-3-border p-3-bg-surface-muted">
                <div className="text-11px text-muted">Resolved / Closed</div>
                <div className="text-xl text-success-600 bold tabular">{resolved.length}</div>
              </div>
              <div className="rounded-3-border p-3-bg-surface-muted">
                <div className="text-11px text-muted">SLA Compliance</div>
                <div className="text-xl text-bold-primary-dark tabular">{compliance}%</div>
              </div>
            </div>
            <div className="stack-xs overflow-y-auto admin-team-stack-2">
              {memberTickets.length === 0 ? (
                <p className="text-small text-muted">No ticket-handling history recorded yet.</p>
              ) : (
                memberTickets.map((t) => (
                  <div
                    key={t.id}
                    className="row rounded-3-border between gap-3 p-3-bg-surface"
                  >
                    <div className="can-shrink">
                      <div className="text-small ellipsis text-semibold text-strong-2">
                        {t.ticketNumber || t.id} · {t.subject}
                      </div>
                      <div className="text-11px text-muted">
                        Created {formatDate(t.createdAt)} {t.resolvedAt ? `• Resolved ${formatDate(t.resolvedAt)}` : ''}
                      </div>
                    </div>
                    <StatusBadge status={t.status} />
                  </div>
                ))
              )}
            </div>
          </div>
        )
      })()}
    </Modal>
  )
}
