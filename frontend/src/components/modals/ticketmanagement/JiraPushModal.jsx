import { Button, Form, Input, Modal } from '@/components/elements'

export function JiraPushModal({
  jiraModalOpen,
  setJiraModalOpen,
  jiraSummary,
  setJiraSummary,
  handlePushJira,
}) {
  return (
    <Modal
      open={jiraModalOpen}
      onClose={() => setJiraModalOpen(false)}
      title="Push Ticket to Jira"
      description="Creates an engineering issue in your connected Jira project and moves ticket to In Jira Dev."
      size="md"
      footer={
        <>
          <Button variant="secondary" onClick={() => setJiraModalOpen(false)}>
            Cancel
          </Button>
          <Button type="submit" form="jira-push-form">
            Push to Jira
          </Button>
        </>
      }
    >
      <Form id="jira-push-form" onSubmit={handlePushJira} className="stack-md">
        <Input
          label="Jira Issue Summary"
          value={jiraSummary}
          onChange={(e) => setJiraSummary(e.target.value)}
          required
        />
        <p className="text-small text-muted">
          A sequential Jira key (e.g., ASK-JRA-45) will be assigned automatically.
        </p>
      </Form>
    </Modal>
  )
}
