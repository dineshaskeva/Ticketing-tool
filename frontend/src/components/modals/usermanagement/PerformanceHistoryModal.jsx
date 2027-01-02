import { CheckCircle2, ShieldCheck, Ticket } from 'lucide-react'
import { Modal, StatCard, StatusBadge } from '@/components/elements'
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
              <StatCard title="Total Handled" value={memberTickets.length} icon={<Ticket className="icon-lg" />} tone="green" />
              <StatCard title="Resolved / Closed" value={resolved.length} icon={<CheckCircle2 className="icon-lg" />} tone="emerald" index={1} />
              <StatCard title="SLA Compliance" value={`${compliance}%`} icon={<ShieldCheck className="icon-lg" />} tone="sky" index={2} />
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
