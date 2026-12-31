import { Button, Modal } from '@/components/elements'

export function BusinessCreatedModal({ createdCredentials, setCreatedCredentials }) {
  return (
    <Modal
      open={Boolean(createdCredentials)}
      onClose={() => setCreatedCredentials(null)}
      title="Business & Owner Account Created"
      description="Save these initial credentials now. Passwords are never stored in plaintext or audit logs."
    >
      {createdCredentials && (
        <div className="stack-md text-small">
          <div className="stack-xs p-4 bg-success-50 rounded-3 border-success-200">
            <div><span className="text-muted">Business:</span> <strong>{createdCredentials.businessName}</strong> ({createdCredentials.slug})</div>
            <div><span className="text-muted">Plan:</span> <strong>{createdCredentials.planLabel}</strong></div>
            <div><span className="text-muted">Owner Name:</span> <strong>{createdCredentials.ownerName}</strong></div>
            <div><span className="text-muted">Login Email:</span> <strong className="code-text">{createdCredentials.loginEmail}</strong></div>
            <div><span className="text-muted">Initial Password:</span> <strong className="code-text">{createdCredentials.initialPassword}</strong></div>
          </div>
          <div className="justify-end flex">
            <Button variant="primary" onClick={() => setCreatedCredentials(null)}>
              Done
            </Button>
          </div>
        </div>
      )}
    </Modal>
  )
}
