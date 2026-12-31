import { Button, Modal } from '@/components/elements'

export function ConfirmMemberModal({
  newRole,
  newDepartment,
  newSkills,
  newName,
  confirmCreateOpen,
  setConfirmCreateOpen,
  trimmedEmail,
  trimmedPhone,
  handleConfirmedCreate,
}) {
  return (
    <Modal
      open={confirmCreateOpen}
      onClose={() => setConfirmCreateOpen(false)}
      title="Confirm New Team Member"
      size="sm"
      footer={
        <>
          <Button variant="secondary" onClick={() => setConfirmCreateOpen(false)}>
            Back to Edit
          </Button>
          <Button onClick={handleConfirmedCreate}>
            Confirm & Create Account
          </Button>
        </>
      }
    >
      <div className="stack-sm text-body">
        <p className="text-small text-muted">
          Please verify the entered member details before creating the account:
        </p>
        <div className="stack-xs text-small rounded-3-border p-3-5 bg-surface-muted">
          <div className="between flex"><span className="text-muted">Name</span><span className="text-semibold text-strong-2">{newName}</span></div>
          <div className="between flex"><span className="text-muted">Role</span><span className="text-semibold text-strong-2">{newRole.replace('_', ' ')}</span></div>
          <div className="between flex"><span className="text-muted">Department</span><span className="text-semibold text-strong-2">{newDepartment}</span></div>
          <div className="between flex"><span className="text-muted">Work Email</span><span className="text-semibold text-strong-2">{trimmedEmail}</span></div>
          <div className="between flex"><span className="text-muted">Phone</span><span className="text-semibold text-strong-2">{trimmedPhone || 'Default'}</span></div>
          {newSkills.trim() && (
            <div className="between flex"><span className="text-muted">Skills</span><span className="text-semibold text-strong-2">{newSkills}</span></div>
          )}
        </div>
      </div>
    </Modal>
  )
}
