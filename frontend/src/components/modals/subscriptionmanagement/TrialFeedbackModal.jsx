import { Button, Form, Modal, Select, Textarea } from '@/components/elements'

export function TrialFeedbackModal({
  feedbackOpen,
  setFeedbackOpen,
  rating,
  setRating,
  feedbackText,
  setFeedbackText,
  feedbackError,
  handleFeedbackSubmit,
}) {
  return (
    <Modal
      open={feedbackOpen}
      onClose={() => setFeedbackOpen(false)}
      title="Submit 14-Day Trial Feedback"
    >
      <Form onSubmit={handleFeedbackSubmit} className="stack-md">
        {feedbackError && (
          <div className="text-small p-2-5 bg-danger-50 text-danger-700 rounded-2">{feedbackError}</div>
        )}
        <Select
          label="Rating"
          value={rating}
          onChange={(e) => setRating(e.target.value)}
          options={[
            { value: '5', label: '5 — Excellent' },
            { value: '4', label: '4 — Good' },
            { value: '3', label: '3 — Average' },
            { value: '2', label: '2 — Needs Improvement' },
            { value: '1', label: '1 — Poor' },
          ]}
        />
        <Textarea
          label="Your Feedback"
          value={feedbackText}
          onChange={(e) => setFeedbackText(e.target.value)}
          placeholder="Share your experience with ASKEVA Ticketing Tool..."
          rows={3}
          required
        />
        <div className="justify-end flex-gap-2">
          <Button variant="secondary" type="button" onClick={() => setFeedbackOpen(false)}>
            Cancel
          </Button>
          <Button variant="primary" type="submit">
            Submit Feedback
          </Button>
        </div>
      </Form>
    </Modal>
  )
}
