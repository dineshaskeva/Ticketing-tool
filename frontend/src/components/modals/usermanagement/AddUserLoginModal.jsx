import { Button, Form, Input, Modal, Select } from '@/components/elements'
import { Eye, EyeOff } from 'lucide-react'

export function AddUserLoginModal({
  addOpen,
  setAddOpen,
  newName,
  setNewName,
  newEmail,
  setNewEmail,
  newPhone,
  setNewPhone,
  newRole,
  setNewRole,
  newPassword,
  setNewPassword,
  newConfirmPassword,
  setNewConfirmPassword,
  showNewPwd,
  setShowNewPwd,
  addError,
  handleAddUserSubmit,
}) {
  return (
    <Modal
      open={addOpen}
      onClose={() => setAddOpen(false)}
      title="Add User Login"
      description="Create a new user login with role and password."
      size="md"
    >
      <Form onSubmit={handleAddUserSubmit} className="stack-md">
        {addError && (
          <div className="text-small p-2-5 bg-danger-50 text-danger-700 rounded-3 user-management-add-error-panel">
            {addError}
          </div>
        )}
        <div className="grid-1 gap-3 form-grid">
          <Input
            label="Full Name *"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="e.g., Rahul Verma"
            required
          />
          <Select
            label="Role *"
            value={newRole}
            onChange={(e) => setNewRole(e.target.value)}
            options={[
              { value: 'MANAGER', label: 'Manager' },
              { value: 'L1_AGENT', label: 'L1 Support Agent' },
              { value: 'L2_AGENT', label: 'L2 Support Agent' },
              { value: 'CUSTOMER', label: 'Customer Portal' },
            ]}
          />
        </div>
        <div className="grid-1 gap-3 form-grid">
          <Input
            label="Login Email *"
            type="email"
            value={newEmail}
            onChange={(e) => setNewEmail(e.target.value)}
            placeholder="user@company.com"
            required
          />
          <Input
            label="Phone"
            value={newPhone}
            onChange={(e) => setNewPhone(e.target.value)}
            placeholder="+91 98765 43210"
          />
        </div>
        <div className="grid-1 gap-3 form-grid">
          <div>
            <label className="text-small block text-semibold mb-1-5-body">
              Password *
            </label>
            <div className="anchor">
              <Input
                bare
                type={showNewPwd ? 'text' : 'password'}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Min 6 characters"
                className="full-width user-management-min-characters-input"
                required
              />
              <Button
                variant="plain"
                onClick={() => setShowNewPwd((v) => !v)}
                className="hover-body text-faint clickable top-2-5 absolute user-management-show-new-pwd-button"
              >
                {showNewPwd ? <EyeOff className="icon-md" /> : <Eye className="icon-md" />}
              </Button>
            </div>
          </div>
          <div>
            <label className="text-small block text-semibold mb-1-5-body">
              Confirm Password *
            </label>
            <Input
              bare
              type={showNewPwd ? 'text' : 'password'}
              value={newConfirmPassword}
              onChange={(e) => setNewConfirmPassword(e.target.value)}
              placeholder="Re-enter password"
              className="full-width"
              required
            />
          </div>
        </div>
        <div className="justify-end flex-gap-2 pt-2-border-top-light">
          <Button variant="secondary" type="button" onClick={() => setAddOpen(false)}>
            Cancel
          </Button>
          <Button type="submit">Create Login</Button>
        </div>
      </Form>
    </Modal>
  )
}
