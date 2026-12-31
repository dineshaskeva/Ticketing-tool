import { Button, Form, Input, Modal } from '@/components/elements'

export function CreateCustomerModal({
  users,
  createOpen,
  setCreateOpen,
  name,
  setName,
  email,
  setEmail,
  organization,
  setOrganization,
  phone,
  setPhone,
  error,
  handleCreate,
}) {
  return (
    <Modal
      open={createOpen}
      onClose={() => setCreateOpen(false)}
      title="Create Customer Account"
      description="Customers receive portal access linked to your organization."
      size="md"
      footer={
        <>
          <Button variant="secondary" onClick={() => setCreateOpen(false)}>
            Cancel
          </Button>
          <Button type="submit" form="create-customer-form">
            Create Customer
          </Button>
        </>
      }
    >
      <Form id="create-customer-form" onSubmit={handleCreate} className="stack-md">
        <Input
          label="Full Name"
          placeholder="e.g., Kavita Nair"
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
        />
        <div>
          <Input
            label="Email Address"
            type="email"
            placeholder="kavita@clientorg.in"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
          {email.trim() &&
            users.some((u) => (u.email || '').toLowerCase() === email.trim().toLowerCase()) && (
              <p className="text-small mt-1 text-warning-700 bg-warning-50 rounded-2 admin-customers-duplicate-email-warning-text">
                Duplicate email warning: This email address is already registered.
              </p>
            )}
        </div>
        <Input
          label="Organization Name"
          placeholder="e.g., BrightRetail India"
          value={organization}
          onChange={(e) => setOrganization(e.target.value)}
        />
        <Input
          label="Phone Number"
          placeholder="+91 98300 11223"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
        />
        <Input
          label="Status"
          value="Active"
          readOnly
          disabled
          tabIndex={-1}
          className="admin-customers-input"
        />
        {error && (
          <p className="text-small bg-danger-50 text-danger-600 rounded-2 p-2x3 admin-customers-error-text">
            {error}
          </p>
        )}
      </Form>
    </Modal>
  )
}
