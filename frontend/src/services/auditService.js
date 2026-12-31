import { addAuditLog } from '@/redux/slices/platformSlice'
import { addAuditEntry } from '@/redux/slices/ticketsSlice'

/**
 * Centralized audit logging thunk (writes tenant activity logs & platform audit logs).
 * Designed to be swapped with an API call in backend integration stage.
 */
export const logAuditEvent = ({
  companyId = 'platform',
  actorId,
  actorName,
  actorRole,
  action,
  detail = '',
  ticketId = null,
}) => (dispatch) => {
  if (companyId === 'platform') {
    dispatch(addAuditLog({
      actor: actorName || 'System',
      role: actorRole || 'SUPER_ADMIN',
      action,
      detail,
    }))
  } else {
    dispatch(addAuditEntry({
      companyId,
      actorId: actorId || 'system',
      actorName: actorName || 'System',
      action,
      detail,
      ticketId,
    }))
  }
}

export const auditService = {
  log: logAuditEvent,
}
