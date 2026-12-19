import { useEffect, useMemo, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import {
  AlertCircle,
  CheckCircle2,
  Paperclip,
  RotateCcw,
  Search,
  Send,
  Star,
} from 'lucide-react'
import {
  Avatar,
  Badge,
  Button,
  ConfettiCheck,
  EmptyState,
  Modal,
  PriorityBadge,
  SearchInput,
  SLARing,
  StarRating,
  StatusBadge,
  Stepper,
  Textarea,
} from '@/components/ui'
import { useAuthStore } from '@/store/authStore'
import { useTicketStore } from '@/store/ticketStore'
import { useUserStore } from '@/store/userStore'
import { cn } from '@/utils/cn'
import { formatDateTime, formatRelativeTime } from '@/utils/formatters'

function normalizeTicketId(raw) {
  if (!raw) return ''
  const trimmed = raw.trim().toUpperCase()
  if (!trimmed) return ''
  if (trimmed.startsWith('#ASK-')) return trimmed
  if (trimmed.startsWith('ASK-')) return `#${trimmed}`
  if (/^\d+$/.test(trimmed)) return `#ASK-${trimmed}`
  return trimmed.startsWith('#') ? trimmed : `#${trimmed}`
}

export default function TrackTicketPage() {
  const { id: paramId } = useParams()
  const navigate = useNavigate()

  const currentUser = useAuthStore((s) => s.currentUser)
  const tickets = useTicketStore((s) => s.tickets)
  const messages = useTicketStore((s) => s.messages)
  const addMessage = useTicketStore((s) => s.addMessage)
  const reopenTicket = useTicketStore((s) => s.reopenTicket)
  const submitFeedback = useTicketStore((s) => s.submitFeedback)
  const users = useUserStore((s) => s.users)

  const myTickets = useMemo(
    () =>
      tickets.filter(
        (t) =>
          t.companyId === currentUser?.companyId &&
          t.customerId === currentUser?.id
      ),
    [tickets, currentUser]
  )

  const [queryId, setQueryId] = useState(() =>
    paramId ? normalizeTicketId(paramId) : myTickets[0]?.id || ''
  )
  const [replyText, setReplyText] = useState('')
  const [reopenOpen, setReopenOpen] = useState(false)
  const [reopenReason, setReopenReason] = useState('')
  const [reopenError, setReopenError] = useState('')
  const [ratingVal, setRatingVal] = useState(5)
  const [ratingComment, setRatingComment] = useState('')

  useEffect(() => {
    if (paramId) {
      setQueryId(normalizeTicketId(paramId))
    } else if (!queryId && myTickets[0]?.id) {
      setQueryId(myTickets[0].id)
    }
  }, [paramId, myTickets, queryId])

  const targetId = paramId ? normalizeTicketId(paramId) : queryId
  const ticket = useMemo(
    () => myTickets.find((t) => t.id.toUpperCase() === targetId.toUpperCase()) || null,
    [myTickets, targetId]
  )

  // Strictly public + system messages only (never internal team notes!)
  const publicMessages = useMemo(() => {
    if (!ticket) return []
    return messages.filter((m) => m.ticketId === ticket.id && m.type !== 'internal')
  }, [messages, ticket])

  const getSenderName = (senderId) => {
    if (senderId === 'system') return 'AskEva System'
    return users.find((u) => u.id === senderId)?.name || 'Support Specialist'
  }

  const stepperConfig = useMemo(() => {
    if (!ticket) return { steps: [], currentStep: 0 }
    const hasCodeReview =
      ticket.status === 'approval' || ticket.status === 'jira_dev' || Boolean(ticket.jiraKey)

    if (hasCodeReview) {
      const steps = [
        { label: 'Raised' },
        { label: 'Assigned' },
        { label: 'In Progress' },
        { label: 'Under code review' },
        { label: 'Resolved' },
      ]
      const map = {
        new: 0,
        assigned: 1,
        in_progress: 2,
        approval: 3,
        jira_dev: 3,
        resolved: 5,
        closed: 5,
      }
      return { steps, currentStep: map[ticket.status] ?? 0 }
    }

    const steps = [
      { label: 'Raised' },
      { label: 'Assigned' },
      { label: 'In Progress' },
      { label: 'Resolved' },
    ]
    const map = {
      new: 0,
      assigned: 1,
      in_progress: 2,
      resolved: 4,
      closed: 4,
    }
    return { steps, currentStep: map[ticket.status] ?? 0 }
  }, [ticket])

  const handleLookup = (e) => {
    e.preventDefault()
    const normalized = normalizeTicketId(queryId)
    if (!normalized) return
    navigate(`/track/${normalized.replace('#', '')}`)
  }

  const handleSendReply = (e) => {
    e.preventDefault()
    if (!ticket || !replyText.trim()) return
    addMessage(ticket.id, {
      body: replyText,
      type: 'public',
      senderId: currentUser.id,
    })
    setReplyText('')
  }

  const handleConfirmReopen = () => {
    if (!reopenReason.trim()) {
      setReopenError('Please explain why this ticket needs to be reopened.')
      return
    }
    const res = reopenTicket(ticket.id, reopenReason, currentUser)
    if (res.ok) {
      setReopenOpen(false)
      setReopenReason('')
      setReopenError('')
    } else {
      setReopenError(res.error)
    }
  }

  const handleRateSubmit = (e) => {
    e.preventDefault()
    if (!ticket) return
    submitFeedback(ticket.id, { rating: ratingVal, comment: ratingComment }, currentUser)
    setRatingComment('')
  }

  return (
    <div className="space-y-6">
      {/* ID Search Header */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="text-xl font-semibold text-slate-900">Track Ticket Progress</h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Enter your ticket ID (e.g., #ASK-101) to view real-time status and messages.
            </p>
          </div>
          <form onSubmit={handleLookup} className="flex items-center gap-2 w-full sm:w-auto">
            <SearchInput
              value={queryId}
              onChange={setQueryId}
              placeholder="#ASK-101"
              className="sm:w-56"
            />
            <Button type="submit" size="sm" leftIcon={<Search className="w-3.5 h-3.5" />}>
              Track
            </Button>
          </form>
        </div>

        {myTickets.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-slate-100">
            <span className="text-xs text-slate-500 mr-1">Your tickets:</span>
            {myTickets.slice(0, 6).map((t) => {
              const clean = t.id.replace('#', '')
              const active = ticket?.id === t.id
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => navigate(`/track/${clean}`)}
                  className={cn(
                    'px-2.5 py-1 rounded-md text-xs font-mono font-medium transition-colors cursor-pointer',
                    active
                      ? 'bg-brand-600 text-white'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  )}
                >
                  {t.id}
                </button>
              )
            })}
          </div>
        )}
      </div>

      {!ticket ? (
        <EmptyState
          icon={<AlertCircle className="w-6 h-6 text-rose-500" />}
          title={targetId ? `Ticket ${targetId} not found` : 'No ticket selected'}
          description="Verify the ticket ID or select one of your active tickets from My Tickets."
          action={
            <Button variant="secondary" onClick={() => navigate('/customer')}>
              View My Tickets
            </Button>
          }
        />
      ) : (
        <div className="space-y-6">
          {/* Status Stepper Card */}
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-sm font-semibold text-brand-600 bg-brand-50 px-2.5 py-0.5 rounded">
                    {ticket.id}
                  </span>
                  <StatusBadge status={ticket.status} />
                  <PriorityBadge priority={ticket.priority} />
                  <Badge tone="slate">{ticket.category}</Badge>
                </div>
                <h2 className="text-xl font-semibold text-slate-900">{ticket.title}</h2>
                <p className="text-xs text-slate-500">
                  Created {formatDateTime(ticket.createdAt)} • Last updated{' '}
                  {formatRelativeTime(ticket.updatedAt)}
                </p>
              </div>
              <SLARing ticket={ticket} size="md" showLabel />
            </div>

            <div className="pt-2">
              <Stepper steps={stepperConfig.steps} currentStep={stepperConfig.currentStep} />
            </div>

            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
              <div className="text-xs font-medium text-slate-500 uppercase tracking-wider">
                Issue Description
              </div>
              <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-line">
                {ticket.description}
              </p>
              {ticket.attachments?.length > 0 && (
                <div className="flex flex-wrap gap-2 pt-2">
                  {ticket.attachments.map((att, idx) => (
                    <span
                      key={idx}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-xs text-slate-700"
                    >
                      <Paperclip className="w-3.5 h-3.5 text-slate-400" />
                      {att.name}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Resolved: Rating + Reopen Actions */}
          {['resolved', 'closed'].includes(ticket.status) && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="md:col-span-2 bg-white rounded-xl border border-slate-200 shadow-sm p-6">
                {ticket.rating ? (
                  <div className="flex items-center gap-4">
                    <ConfettiCheck />
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-semibold text-slate-900">
                          Your Rating
                        </span>
                        <StarRating value={ticket.rating} readOnly size="sm" />
                      </div>
                      {ticket.feedbackComment && (
                        <p className="text-sm text-slate-600 mt-1">
                          "{ticket.feedbackComment}"
                        </p>
                      )}
                    </div>
                  </div>
                ) : (
                  <form onSubmit={handleRateSubmit} className="space-y-4">
                    <div className="flex items-center justify-between flex-wrap gap-2">
                      <div>
                        <h3 className="text-base font-semibold text-slate-900 flex items-center gap-2">
                          <Star className="w-4 h-4 text-amber-500" />
                          Rate your experience
                        </h3>
                        <p className="text-xs text-slate-500">
                          How satisfied were you with the resolution?
                        </p>
                      </div>
                      <StarRating value={ratingVal} onChange={setRatingVal} size="lg" />
                    </div>
                    <Textarea
                      placeholder="Share an optional comment about our support team..."
                      value={ratingComment}
                      onChange={(e) => setRatingComment(e.target.value)}
                      rows={2}
                    />
                    <div className="flex justify-end">
                      <Button type="submit" size="sm" leftIcon={<CheckCircle2 className="w-4 h-4" />}>
                        Submit Rating
                      </Button>
                    </div>
                  </form>
                )}
              </div>

              <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 flex flex-col justify-between gap-4">
                <div>
                  <h3 className="text-sm font-semibold text-slate-900">Issue still persisting?</h3>
                  <p className="text-xs text-slate-500 mt-1">
                    You can reopen this ticket anytime and it will return to our active queue.
                  </p>
                </div>
                <Button
                  variant="secondary"
                  leftIcon={<RotateCcw className="w-4 h-4" />}
                  onClick={() => {
                    setReopenReason('')
                    setReopenError('')
                    setReopenOpen(true)
                  }}
                >
                  Reopen Ticket
                </Button>
              </div>
            </div>
          )}

          {/* Public Timeline & Chat */}
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <h3 className="text-sm font-semibold text-slate-900">Conversation & Updates</h3>
              <span className="text-xs text-slate-500">{publicMessages.length} messages</span>
            </div>

            <div className="p-6 space-y-4 max-h-[420px] overflow-y-auto bg-slate-50/40">
              {publicMessages.length === 0 ? (
                <p className="text-sm text-slate-500 text-center py-6">
                  No updates posted yet. Send a message below to reach our support team.
                </p>
              ) : (
                publicMessages.map((msg) => {
                  const isMe = msg.senderId === currentUser?.id
                  const isSystem = msg.type === 'system'
                  if (isSystem) {
                    return (
                      <div key={msg.id} className="flex justify-center">
                        <span className="px-3 py-1 rounded-full bg-slate-100 border border-slate-200 text-xs text-slate-600 text-center">
                          {msg.body} · {formatRelativeTime(msg.createdAt)}
                        </span>
                      </div>
                    )
                  }
                  const senderName = getSenderName(msg.senderId)
                  return (
                    <div
                      key={msg.id}
                      className={cn('flex items-start gap-3', isMe && 'flex-row-reverse')}
                    >
                      <Avatar name={senderName} size="sm" />
                      <div
                        className={cn(
                          'max-w-lg rounded-xl px-4 py-3 text-sm shadow-sm border',
                          isMe
                            ? 'bg-brand-600 text-white border-brand-600'
                            : 'bg-white text-slate-800 border-slate-200'
                        )}
                      >
                        <div className="flex items-center justify-between gap-4 mb-1">
                          <span
                            className={cn(
                              'text-xs font-semibold',
                              isMe ? 'text-brand-100' : 'text-slate-900'
                            )}
                          >
                            {isMe ? 'You' : senderName}
                          </span>
                          <span
                            className={cn(
                              'text-[11px]',
                              isMe ? 'text-brand-200' : 'text-slate-400'
                            )}
                          >
                            {formatRelativeTime(msg.createdAt)}
                          </span>
                        </div>
                        <p className="leading-relaxed whitespace-pre-line">{msg.body}</p>
                      </div>
                    </div>
                  )
                })
              )}
            </div>

            {ticket.status !== 'closed' && (
              <form
                onSubmit={handleSendReply}
                className="p-4 border-t border-slate-200 bg-white flex items-end gap-3"
              >
                <div className="flex-1">
                  <Textarea
                    placeholder="Write a reply to support..."
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                    rows={2}
                  />
                </div>
                <Button
                  type="submit"
                  disabled={!replyText.trim()}
                  rightIcon={<Send className="w-4 h-4" />}
                >
                  Send
                </Button>
              </form>
            )}
          </div>
        </div>
      )}

      {/* Reopen Modal */}
      <Modal
        open={reopenOpen}
        onClose={() => setReopenOpen(false)}
        title={`Reopen ${ticket?.id || ''}`}
        description="Tell us what is still unresolved so our team can pick it up immediately."
        footer={
          <>
            <Button variant="secondary" onClick={() => setReopenOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleConfirmReopen}>Confirm Reopen</Button>
          </>
        }
      >
        <Textarea
          label="Reason for reopening"
          placeholder="e.g., The issue recurred after today's deployment..."
          value={reopenReason}
          onChange={(e) => {
            setReopenReason(e.target.value)
            setReopenError('')
          }}
          error={reopenError}
          rows={3}
          required
        />
      </Modal>
    </div>
  )
}
