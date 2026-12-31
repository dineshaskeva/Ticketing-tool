import { useTicketStore } from '@/store/ticketStore'
import { usePlatformStore } from '@/store/platformStore'

/**
 * Centralized audit logging service (writes tenant activity logs & platform audit logs).
 * Designed to be swapped with an API call in backend integration stage.
 */
export function logAuditEvent({
  companyId = 'platform',
  actorId,
  actorName,
  actorRole,
  action,
  detail = '',
  ticketId = null,
}) {
  if (companyId === 'platform') {
    usePlatformStore.getState().addAuditLog?.({
      actor: actorName || 'System',
      role: actorRole || 'SUPER_ADMIN',
      action,
      detail,
    })
  } else {
    useTicketStore.getState().addAuditEntry?.({
      companyId,
      actorId: actorId || 'system',
      actorName: actorName || 'System',
      action,
      detail,
      ticketId,
    })
  }
}

export const auditService = {
  log: logAuditEvent,
}
