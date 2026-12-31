import { Button, Form, Input, Modal, Select } from '@/components/elements'

export function AddIntegrationModal({
  addOpen,
  setAddOpen,
  newName,
  setNewName,
  newCategory,
  setNewCategory,
  newSubtitle,
  setNewSubtitle,
  newPurpose,
  setNewPurpose,
  newTags,
  setNewTags,
  newEndpoint,
  setNewEndpoint,
  handleAddSubmit,
}) {
  return (
    <Modal
      open={addOpen}
      onClose={() => setAddOpen(false)}
      title="Add Platform Integration"
      description="Register a new communication, lead generation, or payment integration module."
      size="md"
    >
      <Form onSubmit={handleAddSubmit} className="stack-md">
        <div className="grid-1 gap-3 form-grid">
          <Input
            label="Integration Name *"
            placeholder="e.g., SendPulse Email"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            required
          />
          <Select
            label="Category"
            value={newCategory}
            onChange={(e) => setNewCategory(e.target.value)}
            options={[
              { value: 'communication', label: 'Communication & Support' },
              { value: 'lead_gen', label: 'Lead Generation' },
              { value: 'payment', label: 'Payment Gateway' },
            ]}
          />
        </div>
        <Input
          label="Subtitle"
          placeholder="e.g., Billing & System Dispatch"
          value={newSubtitle}
          onChange={(e) => setNewSubtitle(e.target.value)}
        />
        <Input
          label="Purpose / Description"
          placeholder="Describe what this integration does..."
          value={newPurpose}
          onChange={(e) => setNewPurpose(e.target.value)}
        />
        <div className="grid-1 gap-3 form-grid">
          <Input
            label="Capability Tags (comma-separated)"
            placeholder="e.g., REST API, SMTP Relay, Webhooks"
            value={newTags}
            onChange={(e) => setNewTags(e.target.value)}
          />
          <Input
            label="Endpoint / Webhook URL (Optional)"
            placeholder="https://api.example.com/webhook"
            value={newEndpoint}
            onChange={(e) => setNewEndpoint(e.target.value)}
          />
        </div>
        <div className="justify-end flex-gap-2 pt-2-border-top-light">
          <Button variant="secondary" type="button" onClick={() => setAddOpen(false)}>
            Cancel
          </Button>
          <Button type="submit">Add Integration</Button>
        </div>
      </Form>
    </Modal>
  )
}
