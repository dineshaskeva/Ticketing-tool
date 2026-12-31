import { Modal } from '@/components/elements'

export function LeadDetailsModal({ viewTarget, setViewTarget }) {
  return (
    <Modal open={Boolean(viewTarget)} onClose={() => setViewTarget(null)} title={viewTarget?.businessName || 'Lead Details'}>
      {viewTarget && (
        <div className="text-small-stack-2-5">
          <div><span className="text-faint">Contact Person:</span> <strong>{viewTarget.contactPerson}</strong></div>
          <div><span className="text-faint">Email:</span> <strong>{viewTarget.email}</strong></div>
          <div><span className="text-faint">Phone:</span> <strong>{viewTarget.phone || '—'}</strong></div>
          <div><span className="text-faint">Source:</span> <strong>{viewTarget.leadSource}</strong></div>
          <div><span className="text-faint">Status:</span> <strong>{viewTarget.status}</strong></div>
          <div><span className="text-faint">Follow-up:</span> <strong>{viewTarget.followUpDate || '—'}</strong></div>
          <div><span className="text-faint">Remarks:</span> <p className="mt-1-body">{viewTarget.remarks || '—'}</p></div>
        </div>
      )}
    </Modal>
  )
}
