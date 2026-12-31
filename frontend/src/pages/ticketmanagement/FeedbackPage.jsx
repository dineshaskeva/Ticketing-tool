import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { CheckCircle2, MessageSquareHeart, Send, Star } from 'lucide-react'
import {
  Badge,
  Button,
  ConfettiCheck,
  EmptyState,
  Form,
  Input,
  StarRating,
  StatusBadge,
  Textarea,
} from '@/components/elements'
import { useDispatch, useSelector } from 'react-redux'
import { customerApproveReview, submitFeedback } from '@/redux/slices/ticketsSlice'
import { addToast } from '@/redux/slices/toastsSlice'
import { formatDate } from '@/utils/helpers/formatters'

export default function FeedbackPage() {
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const currentUser = useSelector((s) => s.auth.currentUser)
  const tickets = useSelector((s) => s.tickets.tickets)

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
      dispatch(customerApproveReview(ticketId, currentUser))
    }
    const draft = getDraft(ticketId)
    dispatch(submitFeedback(ticketId, { rating: draft.rating, comment: draft.comment }, currentUser))
    setJustRatedIds((prev) => [...prev, ticketId])
  }

  const handleSubmitSuggestion = (e) => {
    e.preventDefault()
    if (!subject.trim() || !suggestion.trim()) return
    dispatch(addToast({
      title: 'Suggestion received',
      message: 'Thank you for helping us improve AskEva!',
      type: 'success',
    }))
    setSubject('')
    setSuggestion('')
  }

  return (
    <div className="stack-xl">
      <div>
        <h1 className="page-title-soft">Feedback & Suggestions</h1>
        <p className="text-body mt-0-5-secondary">
          Rate your recently resolved tickets or share product improvement ideas.
        </p>
      </div>

      <div className="grid-1 gap-6 dashboard-grid">
        {/* Left: Unrated Tickets Queue */}
        <div className="stack-md feedback-awaiting-rating-stack">
          <h2 className="card-title-soft caps">
            Awaiting Your Rating
          </h2>

          {unratedTickets.length === 0 ? (
            <EmptyState
              icon={<CheckCircle2 className="text-success-600 icon-xl" />}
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
                  className="stack-md p-5-bg-surface-shadow rounded-3-border"
                >
                  {isJustRated ? (
                    <div className="stack-xs pt-4 pb-4 text-center">
                      <ConfettiCheck />
                      <p className="card-title-soft pad-top">
                        Thank you for rating {ticket.id}!
                      </p>
                      <p className="text-small text-muted">
                        Your {ticket.rating}-star rating has been recorded.
                      </p>
                    </div>
                  ) : (
                    <>
                      <div className="row-top between gap-3">
                        <div className="stack-tight">
                          <div className="row gap-2">
                            <span className="text-small text-primary text-semibold code-text">
                              {ticket.id}
                            </span>
                            <StatusBadge status={ticket.status} />
                            <span className="text-small text-faint">
                              Resolved {formatDate(ticket.updatedAt)}
                            </span>
                          </div>
                          <h3 className="card-title-soft">{ticket.title}</h3>
                        </div>
                      </div>

                      <div className="row between gap-3 wrap-pt-1">
                        <span className="text-small medium text-secondary">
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

                      <div className="justify-end flex">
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
            <div className="stack-sm pt-4">
              <h3 className="text-small text-muted text-semibold caps">
                Previously Rated
              </h3>
              {ratedTickets.map((t) => (
                <div
                  key={t.id}
                  className="row rounded-3-border between gap-4 p-4 feedback-comment-card"
                >
                  <div className="can-shrink">
                    <div className="row gap-2">
                      <span className="text-small text-primary text-semibold code-text">
                        {t.id}
                      </span>
                      <Badge tone="emerald">Rated</Badge>
                    </div>
                    <p className="clip-medium-strong text-body mt-1">{t.title}</p>
                    {t.feedbackComment && (
                      <p className="text-small text-muted mt-0-5">"{t.feedbackComment}"</p>
                    )}
                  </div>
                  <div className="inline-row text-body no-shrink-warning-600 text-semibold gap-1">
                    <Star className="icon-md star-filled" />
                    {t.rating}/5
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Right: Suggestion Box */}
        <div className="layout-side">
          <div className="stack-md card-p-6 feedback-suggestion-box-card">
            <div className="row gap-3">
              <div className="row text-primary rounded-3 bg-primary-50 size-10-justify-center">
                <MessageSquareHeart className="icon-lg" />
              </div>
              <div>
                <h2 className="text-large text-semibold text-strong-2">Suggestion Box</h2>
                <p className="text-small text-muted">
                  Share product ideas or service improvements directly with our team.
                </p>
              </div>
            </div>

            <Form onSubmit={handleSubmitSuggestion} className="stack-md pt-2">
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
            </Form>
          </div>
        </div>
      </div>
    </div>
  )
}
