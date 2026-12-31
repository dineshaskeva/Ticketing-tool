import { Button, Form, Input, Modal, Select } from '@/components/elements'

export function AddInternalCustomerModal({
  products,
  addOpen,
  setAddOpen,
  addError,
  form,
  setForm,
  handleAdd,
}) {
  return (
    <Modal open={addOpen} onClose={() => setAddOpen(false)} title="Add Internal Customer">
      <Form onSubmit={handleAdd} className="stack-md">
        {addError && <div className="text-small p-2-5 bg-danger-50 text-danger-700 rounded-2">{addError}</div>}
        <div className="grid-1 gap-3 form-grid">
          <Input
            label="Customer Name"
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
        </div>
        <div className="grid-1 gap-3 form-grid">
          <Input label="Phone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
          <Input
            label="Company Name"
            value={form.companyName}
            onChange={(e) => setForm({ ...form, companyName: e.target.value })}
          />
        </div>
        <Select
          label="Associated Product / Website"
          value={form.productId}
          onChange={(e) => setForm({ ...form, productId: e.target.value })}
          options={products.map((p) => ({ value: p.id, label: p.name }))}
        />
        <div className="justify-end flex-gap-2">
          <Button variant="secondary" type="button" onClick={() => setAddOpen(false)}>Cancel</Button>
          <Button variant="primary" type="submit">Create Customer</Button>
        </div>
      </Form>
    </Modal>
  )
}
