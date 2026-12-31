import { Button, Form, Input, Modal, Select } from '@/components/elements'
import { Eye, EyeOff } from 'lucide-react'

export function AddSupportEmployeeModal({
  addOpen,
  setAddOpen,
  addError,
  showPass,
  setShowPass,
  form,
  setForm,
  handleAdd,
}) {
  return (
    <Modal open={addOpen} onClose={() => setAddOpen(false)} title="Add ASKEVA Support Employee">
      <Form onSubmit={handleAdd} className="stack-md">
        {addError && (
          <div className="text-small p-2-5 bg-danger-50 text-danger-700 rounded-2">{addError}</div>
        )}
        <Input
          label="Full Name"
          value={form.name}
          onChange={(e) => setForm({ ...form, name: e.target.value })}
          required
        />
        <Input
          label="Work Email"
          type="email"
          value={form.email}
          onChange={(e) => setForm({ ...form, email: e.target.value })}
          required
        />
        <div className="grid-1 gap-3 form-grid">
          <Input
            label="Phone"
            value={form.phone}
            onChange={(e) => setForm({ ...form, phone: e.target.value })}
          />
          <Select
            label="Status"
            value={form.status}
            onChange={(e) => setForm({ ...form, status: e.target.value })}
            options={[
              { value: 'active', label: 'Active' },
              { value: 'inactive', label: 'Inactive' },
            ]}
          />
        </div>
        <div className="grid-1 gap-3 form-grid">
          <div className="anchor">
            <Input
              label="Login Password"
              type={showPass ? 'text' : 'password'}
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              placeholder="Min 6 characters"
              required
            />
            <Button
              variant="plain"
              onClick={() => setShowPass((s) => !s)}
              aria-label="Toggle password visibility"
              className="hover-body text-faint clickable absolute internal-support-team-toggle-password-visibility-button"
            >
              {showPass ? <EyeOff className="icon-md" /> : <Eye className="icon-md" />}
            </Button>
          </div>
          <Input
            label="Confirm Password"
            type={showPass ? 'text' : 'password'}
            value={form.confirmPassword}
            onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })}
            placeholder="Re-enter password"
            required
          />
        </div>
        <div className="justify-end flex-gap-2">
          <Button variant="secondary" type="button" onClick={() => setAddOpen(false)}>
            Cancel
          </Button>
          <Button variant="primary" type="submit">
            Add Employee
          </Button>
        </div>
      </Form>
    </Modal>
  )
}
