import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { CheckCircle2, MessageSquareHeart, Send, Star } from 'lucide-react'
import {
  Badge,
  Button,
  ConfettiCheck,
  EmptyState,
  Input,
  StarRating,
  StatusBadge,
  Textarea,
} from '@/components/ui'
import { useAuthStore } from '@/store/authStore'
import { useTicketStore } from '@/store/ticketStore'
import { useToastStore } from '@/store/toastStore'
import { formatDate } from '@/utils/helpers/formatters'

export default function FeedbackPage() {
  const navigate = useNavigate()
  const currentUser = useAuthStore((s) => s.currentUser)
  const tickets = useTicketStore((s) => s.tickets)
  const customerApproveReview = useTicketStore((s) => s.customerApproveReview)
  const submitFeedback = useTicketStore((s) => s.submitFeedback)
  const addToast = useToastStore((s) => s.addToast)

  const [drafts, setDrafts] = useState({})
  const [justRatedIds, setJustRatedIds] = useState([])
  const [subject, setSubject] = useState('')
  const [suggestion, setSuggestion] = useState('')

  const resolvedTickets = useMemo(
    () =>
      tickets.filter(
        (t) =>
          t.companyId === currentUser?.companyId &&
          t.customerId === currentUser?.id &&
          ['resolved', 'closed'].includes(t.status)
      ),
    [tickets, currentUser]
  )

  const unratedTickets = resolvedTickets.filter(
    (t) => !t.rating || justRatedIds.includes(t.id)
  )
  const ratedTickets = resolvedTickets.filter(
    (t) => t.rating && !justRatedIds.includes(t.id)
  )

  const getDraft = (id) => drafts[id] || { rating: 5, comment: '' }

  const updateDraft = (id, patch) => {
    setDrafts((prev) => ({
      ...prev,
      [id]: { ...getDraft(id), ...patch },
    }))
  }

  const handleSubmitRating = (ticketId) => {
    const target = tickets.find((t) => t.id === ticketId)
    if (target?.status === 'resolved') {
      customerApproveReview(ticketId, currentUser)
    }
    const draft = getDraft(ticketId)
    submitFeedback(ticketId, { rating: draft.rating, comment: draft.comment }, currentUser)
    setJustRatedIds((prev) => [...prev, ticketId])
  }

  const handleSubmitSuggestion = (e) => {
    e.preventDefault()
    if (!subject.trim() || !suggestion.trim()) return
    addToast({
      title: 'Suggestion received',
      message: 'Thank you for helping us improve AskEva!',
      type: 'success',
    })
    setSubject('')
    setSuggestion('')
  }

  return (
    <div className="stack-xl">
      <div>
        <h1 className="page-title-soft">Feedback & Suggestions</h1>
        <p className="page-subtitle-dark">
          Rate your recently resolved tickets or share product improvement ideas.
        </p>
      </div>

      <div className="dashboard-grid">
        {/* Left: Unrated Tickets Queue */}
        <div className="feedback-awaiting-rating-stack">
          <h2 className="feedback-awaiting-rating-heading">
            Awaiting Your Rating
          </h2>

          {unratedTickets.length === 0 ? (
            <EmptyState
              icon={<CheckCircle2 className="feedback-check-circle2-icon" />}
              title="All resolved tickets rated!"
              description="Thank you for sharing feedback on your completed support requests."
              action={
                <Button variant="secondary" size="sm" onClick={() => navigate('/customer')}>
                  Back to My Tickets
                </Button>
              }
            />
          ) : (
            unratedTickets.map((ticket) => {
              const isJustRated = justRatedIds.includes(ticket.id)
              const draft = getDraft(ticket.id)
              return (
                <div
                  key={ticket.id}
                  className="card-square-compact"
                >
                  {isJustRated ? (
                    <div className="feedback-thank-you-rating-stack">
                      <ConfettiCheck />
                      <p className="feedback-thank-you-rating-text">
                        Thank you for rating {ticket.id}!
                      </p>
                      <p className="text-small-muted">
                        Your {ticket.rating}-star rating has been recorded.
                      </p>
                    </div>
                  ) : (
                    <>
                      <div className="bar-top-wide">
                        <div className="stack-tight">
                          <div className="row">
                            <span className="text-code-small-semibold-primary">
                              {ticket.id}
                            </span>
                            <StatusBadge status={ticket.status} />
                            <span className="text-small-faint">
                              Resolved {formatDate(ticket.updatedAt)}
                            </span>
                          </div>
                          <h3 className="card-title-soft">{ticket.title}</h3>
                        </div>
                      </div>

                      <div className="feedback-rating-bar">
                        <span className="feedback-rating-label">
                          Your rating:
                        </span>
                        <StarRating
                          value={draft.rating}
                          onChange={(r) => updateDraft(ticket.id, { rating: r })}
                          size="lg"
                        />
                      </div>

                      <Textarea
                        placeholder="Optional comment about resolution speed or helpfulness..."
                        value={draft.comment}
                        onChange={(e) => updateDraft(ticket.id, { comment: e.target.value })}
                        rows={2}
                      />

                      <div className="align-end">
                        <Button size="sm" onClick={() => handleSubmitRating(ticket.id)}>
                          Submit Rating
                        </Button>
                      </div>
                    </>
                  )}
                </div>
              )
            })
          )}

          {ratedTickets.length > 0 && (
            <div className="feedback-previously-rated-stack">
              <h3 className="caps-label">
                Previously Rated
              </h3>
              {ratedTickets.map((t) => (
                <div
                  key={t.id}
                  className="feedback-comment-card"
                >
                  <div className="can-shrink">
                    <div className="row">
                      <span className="text-code-small-semibold-primary">
                        {t.id}
                      </span>
                      <Badge tone="emerald">Rated</Badge>
                    </div>
                    <p className="feedback-title-text">{t.title}</p>
                    {t.feedbackComment && (
                      <p className="text-small-muted-spaced">"{t.feedbackComment}"</p>
                    )}
                  </div>
                  <div className="feedback-rating-row">
                    <Star className="feedback-star-icon" />
                    {t.rating}/5
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Right: Suggestion Box */}
        <div className="layout-side">
          <div className="feedback-suggestion-box-card">
            <div className="row-lg">
              <div className="feedback-icon-box">
                <MessageSquareHeart className="icon-lg" />
              </div>
              <div>
                <h2 className="section-title-soft">Suggestion Box</h2>
                <p className="text-small-muted">
                  Share product ideas or service improvements directly with our team.
                </p>
              </div>
            </div>

            <form onSubmit={handleSubmitSuggestion} className="feedback-send-suggestion-form">
              <Input
                label="Subject"
                placeholder="e.g., Add Slack notifications for ticket replies"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                required
              />
              <Textarea
                label="Your Suggestion"
                placeholder="Tell us what would make your support experience even better..."
                value={suggestion}
                onChange={(e) => setSuggestion(e.target.value)}
                rows={4}
                required
              />
              <Button
                type="submit"
                className="full-width"
                rightIcon={<Send className="icon-md" />}
              >
                Send Suggestion
              </Button>
            </form>
          </div>
        </div>
      </div>
    </div>
  )
}
