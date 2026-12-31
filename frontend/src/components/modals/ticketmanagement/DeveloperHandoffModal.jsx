import { Button, Form, Input, Modal, Select, Textarea } from '@/components/elements'

export function DeveloperHandoffModal({
  reqApprovalOpen,
  setReqApprovalOpen,
  approvalModule,
  setApprovalModule,
  approvalDesc,
  setApprovalDesc,
  approvalLogs,
  setApprovalLogs,
  approvalSteps,
  setApprovalSteps,
  approvalRisk,
  setApprovalRisk,
  handleRequestApproval,
}) {
  return (
    <Modal
      open={reqApprovalOpen}
      onClose={() => setReqApprovalOpen(false)}
      title="Request Developer Handoff"
      description="Blueprint gate: include troubleshooting notes, logs, and steps to reproduce before Team Lead sign-off."
      size="md"
      footer={
        <>
          <Button variant="secondary" onClick={() => setReqApprovalOpen(false)}>
            Cancel
          </Button>
          <Button type="submit" form="req-approval-form">
            Submit for Approval
          </Button>
        </>
      }
    >
      <Form id="req-approval-form" onSubmit={handleRequestApproval} className="stack-form">
        <Input
          label="Target Module / Service"
          placeholder="e.g., billing-pdf-renderer"
          value={approvalModule}
          onChange={(e) => setApprovalModule(e.target.value)}
          required
        />
        <Select
          label="Risk Level"
          value={approvalRisk}
          onChange={(e) => setApprovalRisk(e.target.value)}
          options={[
            { value: 'low', label: 'Low Risk' },
            { value: 'medium', label: 'Medium Risk' },
            { value: 'high', label: 'High Risk' },
          ]}
        />
        <Textarea
          label="Troubleshooting Notes"
          placeholder="Summarize findings and why engineering intervention is needed..."
          value={approvalDesc}
          onChange={(e) => setApprovalDesc(e.target.value)}
          rows={2}
          required
        />
        <Textarea
          label="Steps to Reproduce"
          placeholder="1. Navigate to... 2. Trigger... 3. Observe..."
          value={approvalSteps}
          onChange={(e) => setApprovalSteps(e.target.value)}
          rows={2}
          required
        />
        <Textarea
          label="Logs / Error Payload"
          placeholder="Paste relevant server logs, status codes, or request IDs..."
          value={approvalLogs}
          onChange={(e) => setApprovalLogs(e.target.value)}
          rows={2}
          required
        />
      </Form>
    </Modal>
  )
}
