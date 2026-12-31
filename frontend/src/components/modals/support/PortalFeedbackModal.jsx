import { Button, Modal, Textarea } from '@/components/elements'
import { Headphones, Star } from 'lucide-react'
import { cn } from '@/utils/helpers/cn'

export function PortalFeedbackModal({
  feedbackTicketId,
  setFeedbackTicketId,
  feedbackRating,
  setFeedbackRating,
  feedbackComment,
  setFeedbackComment,
  handleSaveFeedback,
}) {
  return (
    <Modal
      open={Boolean(feedbackTicketId)}
      onClose={() => setFeedbackTicketId(null)}
      title="Rate Your Experience"
      description="Help us improve our support quality."
      size="sm"
    >
      <div className="stack-md">
        <div className="row pt-2-pb-2 gap-2 justify-center">
          {[1, 2, 3, 4, 5].map((n) => (
            <Button
              key={n}
              variant="plain"
              onClick={() => setFeedbackRating(n)}
              className="p-1 clickable"
              aria-label={`Rate ${n} stars`}
            >
              <Star
                className={cn(
                  'size-8 smooth',
                  n <= feedbackRating
                    ? 'star-filled'
                    : 'public-support-portal-star-icon-4-not-state'
                )}
              />
            </Button>
          ))}
        </div>
        <Textarea
          bare
          rows={3}
          value={feedbackComment}
          onChange={(e) => setFeedbackComment(e.target.value)}
          placeholder="Optional comment..."
          className="full-width"
        />
        <div className="justify-end flex-gap-2">
          <Button variant="secondary" onClick={() => setFeedbackTicketId(null)}>
            Skip
          </Button>
          <Button variant="primary" onClick={handleSaveFeedback}>
            <Headphones className="icon-md" />
            Submit Rating
          </Button>
        </div>
      </div>
    </Modal>
  )
}
