import { Button, Form, Input, Modal } from '@/components/elements'
import { Eye, EyeOff } from 'lucide-react'

export function UserCredentialsModal({
  editTarget,
  setEditTarget,
  editEmail,
  setEditEmail,
  editPassword,
  setEditPassword,
  editConfirmPassword,
  setEditConfirmPassword,
  showEditPwd,
  setShowEditPwd,
  editError,
  handleSaveCredentials,
}) {
  return (
    <Modal
      open={Boolean(editTarget)}
      onClose={() => setEditTarget(null)}
      title={`User Login Credentials — ${editTarget?.name || ''}`}
      description="Update login email or set a new password for this user."
      size="sm"
    >
      {editTarget && (
        <Form onSubmit={handleSaveCredentials} className="stack-md">
          {editError && (
            <div className="text-small p-2-5 bg-danger-50 text-danger-700 rounded-3 user-management-add-error-panel">
              {editError}
            </div>
          )}
          <Input
            label="Login Email *"
            type="email"
            value={editEmail}
            onChange={(e) => setEditEmail(e.target.value)}
            required
          />
          <div>
            <label className="text-small block text-semibold mb-1-5-body">
              Enter New Password
            </label>
            <div className="anchor">
              <Input
                bare
                type={showEditPwd ? 'text' : 'password'}
                value={editPassword}
                onChange={(e) => setEditPassword(e.target.value)}
                placeholder="Enter new password (min 6 chars)"
                className="full-width user-management-min-characters-input"
              />
              <Button
                variant="plain"
                onClick={() => setShowEditPwd((v) => !v)}
                className="hover-body text-faint clickable top-2-5 absolute user-management-show-new-pwd-button"
              >
                {showEditPwd ? <EyeOff className="icon-md" /> : <Eye className="icon-md" />}
              </Button>
            </div>
          </div>
          <Input
            label="Confirm Password"
            type={showEditPwd ? 'text' : 'password'}
            value={editConfirmPassword}
            onChange={(e) => setEditConfirmPassword(e.target.value)}
            placeholder="Re-enter new password"
          />
          <div className="justify-end flex-gap-2 pt-2-border-top-light">
            <Button variant="secondary" type="button" onClick={() => setEditTarget(null)}>
              Cancel
            </Button>
            <Button type="submit">Confirm</Button>
          </div>
        </Form>
      )}
    </Modal>
  )
}
