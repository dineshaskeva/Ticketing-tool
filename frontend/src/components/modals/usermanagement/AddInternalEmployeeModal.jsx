import { Button, Form, Input, Modal, Select } from '@/components/elements'

export function AddInternalEmployeeModal({
  addOpen,
  setAddOpen,
  addError,
  form,
  setForm,
  handleAdd,
}) {
  return (
    <Modal open={addOpen} onClose={() => setAddOpen(false)} title="Create Internal Support Employee">
      <Form onSubmit={handleAdd} className="stack-md">
        {addError && <div className="text-small p-2-5 bg-danger-50 text-danger-700 rounded-2">{addError}</div>}
        <Input
          label="Full Name"
          value={form.name}
          onChange={(e) => setForm({ ...form, name: e.target.value })}
          required
        />
        <Input
          label="Email"
          type="email"
          value={form.email}
          onChange={(e) => setForm({ ...form, email: e.target.value })}
          required
        />
        <div className="grid-1 gap-3 form-grid">
          <Input label="Phone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
          <Select
            label="Role"
            value={form.role}
            onChange={(e) => setForm({ ...form, role: e.target.value })}
            options={[
              { value: 'INTERNAL_SUPPORT_MANAGER', label: 'Internal Support Manager' },
              { value: 'INTERNAL_SUPPORT_L1', label: 'Internal Support L1' },
              { value: 'INTERNAL_SUPPORT_L2', label: 'Internal Support L2' },
            ]}
          />
        </div>
        <Input label="Team Assignment" value={form.team} onChange={(e) => setForm({ ...form, team: e.target.value })} />
        <div className="justify-end flex-gap-2">
          <Button variant="secondary" type="button" onClick={() => setAddOpen(false)}>Cancel</Button>
          <Button variant="primary" type="submit">Create Employee</Button>
        </div>
      </Form>
    </Modal>
  )
}
