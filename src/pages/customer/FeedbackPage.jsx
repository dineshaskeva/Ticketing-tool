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
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900">Feedback & Suggestions</h1>
        <p className="text-sm text-slate-600 mt-0.5">
          Rate your recently resolved tickets or share product improvement ideas.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Unrated Tickets Queue */}
        <div className="lg:col-span-7 space-y-4">
          <h2 className="text-sm font-semibold text-slate-900 uppercase tracking-wider">
            Awaiting Your Rating
          </h2>

          {unratedTickets.length === 0 ? (
            <EmptyState
              icon={<CheckCircle2 className="w-6 h-6 text-emerald-600" />}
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
                  className="bg-white rounded-xl border border-slate-200 shadow-sm p-5 space-y-4"
                >
                  {isJustRated ? (
                    <div className="py-4 text-center space-y-2">
                      <ConfettiCheck />
                      <p className="text-sm font-semibold text-slate-900 pt-1">
                        Thank you for rating {ticket.id}!
                      </p>
                      <p className="text-xs text-slate-500">
                        Your {ticket.rating}-star rating has been recorded.
                      </p>
                    </div>
                  ) : (
                    <>
                      <div className="flex items-start justify-between gap-3">
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-xs font-semibold text-brand-600">
                              {ticket.id}
                            </span>
                            <StatusBadge status={ticket.status} />
                            <span className="text-xs text-slate-400">
                              Resolved {formatDate(ticket.updatedAt)}
                            </span>
                          </div>
                          <h3 className="text-sm font-semibold text-slate-900">{ticket.title}</h3>
                        </div>
                      </div>

                      <div className="flex items-center justify-between flex-wrap gap-3 pt-1">
                        <span className="text-xs font-medium text-slate-600">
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

                      <div className="flex justify-end">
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
            <div className="pt-4 space-y-3">
              <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                Previously Rated
              </h3>
              {ratedTickets.map((t) => (
                <div
                  key={t.id}
                  className="bg-white rounded-xl border border-slate-200 p-4 flex items-center justify-between gap-4"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-semibold text-brand-600">
                        {t.id}
                      </span>
                      <Badge tone="emerald">Rated</Badge>
                    </div>
                    <p className="text-sm font-medium text-slate-900 truncate mt-1">{t.title}</p>
                    {t.feedbackComment && (
                      <p className="text-xs text-slate-500 mt-0.5">"{t.feedbackComment}"</p>
                    )}
                  </div>
                  <div className="inline-flex items-center gap-1 shrink-0 text-sm font-semibold text-amber-600">
                    <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
                    {t.rating}/5
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Right: Suggestion Box */}
        <div className="lg:col-span-5">
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 space-y-4 sticky top-24">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-brand-50 text-brand-600 flex items-center justify-center">
                <MessageSquareHeart className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-base font-semibold text-slate-900">Suggestion Box</h2>
                <p className="text-xs text-slate-500">
                  Share product ideas or service improvements directly with our team.
                </p>
              </div>
            </div>

            <form onSubmit={handleSubmitSuggestion} className="space-y-4 pt-2">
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
                className="w-full"
                rightIcon={<Send className="w-4 h-4" />}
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
