import { useEffect, useMemo, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import {
  AlertCircle,
  BellRing,
  Check,
  CheckCircle2,
  Eye,
  FileText,
  Inbox,
  RotateCcw,
  Search,
  Send,
} from 'lucide-react'
import {
  Avatar,
  Badge,
  Button,
  EmptyState,
  Modal,
  SearchInput,
  Textarea,
} from '@/components/elements'
import { useDispatch, useSelector } from 'react-redux'
import {
  addMessage,
  customerApproveReview,
  customerNotFixed,
  reopenTicket,
} from '@/redux/slices/ticketsSlice'
import { cn } from '@/utils/helpers/cn'
import { formatDateTime, formatRelativeTime } from '@/utils/helpers/formatters'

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
  const dispatch = useDispatch()
  const { id: paramId } = useParams()
  const navigate = useNavigate()

  const currentUser = useSelector((s) => s.auth.currentUser)
  const tickets = useSelector((s) => s.tickets.tickets)
  const messages = useSelector((s) => s.tickets.messages)
  const users = useSelector((s) => s.users.users)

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
  const [reopenMode, setReopenMode] = useState('reopen') // 'reopen' | 'not_fixed'
  const [reopenReason, setReopenReason] = useState('')
  const [reopenError, setReopenError] = useState('')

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

  const getCustomerStatus = (status) => {
    if (status === 'resolved') {
      return {
        label: 'Review',
        tone: 'indigo',
        activeIndex: 2,
        summary: 'A fix has been posted — please verify and approve or report if unresolved.',
      }
    }
    if (status === 'closed') {
      return {
        label: 'Complete',
        tone: 'emerald',
        activeIndex: 3,
        summary: 'This ticket has been verified and completed.',
      }
    }
    return {
      label: 'Open',
      tone: 'blue',
      activeIndex: 1,
      summary: 'Your ticket is currently active with our support team.',
    }
  }

  const progressSteps = [
    { key: 'raised', step: 'STEP 1', label: 'Submitted', icon: FileText },
    { key: 'open', step: 'STEP 2', label: 'Open', icon: Inbox },
    { key: 'review', step: 'STEP 3', label: 'Review', icon: Eye },
    { key: 'complete', step: 'STEP 4', label: 'Complete', icon: CheckCircle2 },
  ]

  const handleLookup = (e) => {
    e.preventDefault()
    const normalized = normalizeTicketId(queryId)
    if (!normalized) return
    navigate(`/track/${normalized.replace('#', '')}`)
  }

  const handleSendReply = (e) => {
    e.preventDefault()
    if (!ticket || !replyText.trim()) return
    dispatch(addMessage(ticket.id, {
      body: replyText,
      type: 'public',
      senderId: currentUser.id,
    }))
    setReplyText('')
  }

  const handleConfirmReopen = () => {
    if (!reopenReason.trim()) {
      setReopenError('Please explain what still needs attention.')
      return
    }
    const res =
      reopenMode === 'not_fixed'
        ? dispatch(customerNotFixed(ticket.id, reopenReason, currentUser))
        : dispatch(reopenTicket(ticket.id, reopenReason, currentUser))
    if (res.ok) {
      setReopenOpen(false)
      setReopenReason('')
      setReopenError('')
    } else {
      setReopenError(res.error)
    }
  }

  return (
    <div className="stack-xl">
      {/* Only show lookup box when user navigates to /track with no ticket selected, without showing other ticket IDs */}
      {!paramId && (
        <div className="p-5-bg-surface-shadow rounded-3-border between gap-3 stack-column track-ticket-track-ticket-progress-card">
          <div>
            <h1 className="page-title-small">Track Ticket Progress</h1>
            <p className="text-small text-muted mt-0-5">
              Enter your ticket ID (e.g., #ASK-101) to view status and messages.
            </p>
          </div>
          <form onSubmit={handleLookup} className="row full-width gap-2 track-ticket-track-form">
            <SearchInput
              value={queryId}
              onChange={setQueryId}
              placeholder="#ASK-101"
              className="track-ticket-ask-search"
            />
            <Button type="submit" size="sm" leftIcon={<Search className="icon-sm" />}>
              Track
            </Button>
          </form>
        </div>
      )}

      {!ticket ? (
        <EmptyState
          icon={<AlertCircle className="required-mark icon-xl" />}
          title={targetId ? `Ticket ${targetId} not found` : 'No ticket selected'}
          description="Verify the ticket ID or select one of your active tickets from My Tickets."
          action={
            <Button variant="secondary" onClick={() => navigate('/customer')}>
              View My Tickets
            </Button>
          }
        />
      ) : (
        <div className="stack-xl">
          {/* Ticket Title Card (clean header, actions live inside Current Status below) */}
          {(() => {
            const customerStatus = getCustomerStatus(ticket.status)
            return (
              <>
                <div className="stack-xs card-p-6">
                  <div className="row wrap-gap-2">
                    <span className="text-body text-primary text-semibold bg-primary-50 code-text track-ticket-id-label">
                      {ticket.id}
                    </span>
                    {ticket.autoClosed && <Badge tone="emerald">Auto-completed</Badge>}
                  </div>
                  <h2 className="page-title-small">{ticket.title}</h2>
                  <p className="text-small text-muted">
                    Created {formatDateTime(ticket.createdAt)}
                  </p>
                </div>

                {/* Current Status Card (Image 1 style stepper + left-side actions) */}
                <div className="stack-lg card-p-6">
                  <div className="row between wrap-gap-2">
                    <div>
                      <div className="row gap-2">
                        <h3 className="text-large bold text-strong-2">
                          Current Ticket Status
                        </h3>
                        <Badge tone={customerStatus.tone} dot>
                          {customerStatus.label}
                        </Badge>
                      </div>
                      <p className="text-small text-muted mt-0-5">{customerStatus.summary}</p>
                    </div>
                  </div>

                  <div className="table-scroll pb-1">
                    <div className="row-top between pt-2 pl-2-pr-2 track-ticket-bar">
                      {progressSteps.map((st, idx) => {
                        const Icon = st.icon
                        const isDone = idx < customerStatus.activeIndex
                        const isCurrent = idx === customerStatus.activeIndex
                        return (
                          <div key={st.key} className="row-top fill-space">
                            <div className="row full-width column-center">
                              <div className="row justify-center anchor">
                                <div
                                  className={cn(
                                    'row rounded-full smooth-all justify-center outlined track-ticket-icon-box',
                                    isCurrent
                                      ? 'fill-primary-outlined track-ticket-icon-box-current'
                                      : isDone
                                      ? 'fill-primary-outlined'
                                      : 'step-idle'
                                  )}
                                >
                                  {isDone ? <Check className="icon-lg" /> : <Icon className="icon-lg" />}
                                </div>
                              </div>
                              <span
                                className={cn(
                                  'text-10px bold caps mt-2-5',
                                  isCurrent || isDone ? 'text-primary-dark' : 'text-faint'
                                )}
                              >
                                {st.step}
                              </span>
                              <span
                                className={cn(
                                  'text-small mt-0-5 text-semibold',
                                  isCurrent ? 'text-ink' : isDone ? 'text-body-2' : 'text-faint'
                                )}
                              >
                                {st.label}
                              </span>
                            </div>

                            {idx < progressSteps.length - 1 && (
                              <div className="row fill-space track-ticket-row-2">
                                <div
                                  className={cn(
                                    'full-width track-ticket-block',
                                    idx < customerStatus.activeIndex
                                      ? 'border-secondary'
                                      : 'edge-default'
                                  )}
                                />
                              </div>
                            )}
                          </div>
                        )
                      })}
                    </div>
                  </div>

                  {ticket.reminderSentAt && ticket.status === 'resolved' && (
                    <div className="row text-small medium gap-2 bg-warning-50 track-ticket-reminder-panel">
                      <BellRing className="icon-md no-shrink-warning-600" />
                      <span>
                        24h Reminder ({formatRelativeTime(ticket.reminderSentAt)}): Please verify whether this fix resolved your issue.
                      </span>
                    </div>
                  )}

                  {/* Left-side actions inside Current Status */}
                  <div className="row wrap-gap-2-5 pt-4 border-top-light track-ticket-back-my-tickets-row">
                    {ticket.status === 'resolved' && (
                      <>
                        <Button
                          leftIcon={<CheckCircle2 className="icon-md" />}
                          onClick={() => dispatch(customerApproveReview(ticket.id, currentUser))}
                        >
                          Approve Fix
                        </Button>
                        <Button
                          variant="secondary"
                          leftIcon={<RotateCcw className="icon-md text-danger-600" />}
                          onClick={() => {
                            setReopenMode('not_fixed')
                            setReopenReason('')
                            setReopenError('')
                            setReopenOpen(true)
                          }}
                        >
                          Not Fixed
                        </Button>
                      </>
                    )}
                    {ticket.status === 'closed' && (
                      <Button
                        variant="secondary"
                        leftIcon={<RotateCcw className="icon-md" />}
                        onClick={() => {
                          setReopenMode('reopen')
                          setReopenReason('')
                          setReopenError('')
                          setReopenOpen(true)
                        }}
                      >
                        Reopen Ticket
                      </Button>
                    )}
                    <Button variant="ghost" onClick={() => navigate('/customer')}>
                      Back to My Tickets
                    </Button>
                  </div>
                </div>
              </>
            )
          })()}

          {/* Public Timeline & Chat */}
          <div className="table-card-small">
            <div className="row border-bottom p-4x6 between">
              <h3 className="card-title-soft">Conversation & Updates</h3>
              <span className="text-small text-muted">{publicMessages.length} messages</span>
            </div>

            <div className="stack-md overflow-y-auto p-6 track-ticket-stack">
              {publicMessages.length === 0 ? (
                <p className="text-center-muted text-body track-ticket-updates-posted-yet-text">
                  No updates posted yet. Send a message below to reach our support team.
                </p>
              ) : (
                publicMessages.map((msg) => {
                  const isMe = msg.senderId === currentUser?.id
                  const isSystem = msg.type === 'system'
                  if (isSystem) {
                    return (
                      <div key={msg.id} className="flex justify-center">
                        <span className="text-small rounded-full text-secondary bg-surface-subtle text-center track-ticket-body-label">
                          {msg.body} · {formatRelativeTime(msg.createdAt)}
                        </span>
                      </div>
                    )
                  }
                  const senderName = getSenderName(msg.senderId)
                  return (
                    <div
                      key={msg.id}
                      className={cn('row-top gap-3', isMe && 'track-ticket-you-block-me')}
                    >
                      <Avatar name={senderName} size="sm" />
                      <div
                        className={cn(
                          'text-body rounded-3 data-cell-compact shadow outlined track-ticket-you-panel',
                          isMe
                            ? 'fill-primary-outlined'
                            : 'border-border bg-surface-title'
                        )}
                      >
                        <div className="row between gap-4 mb-1">
                          <span
                            className={cn(
                              'text-small-semibold',
                              isMe ? 'track-ticket-you-label-me' : 'text-strong'
                            )}
                          >
                            {isMe ? 'You' : senderName}
                          </span>
                          <span
                            className={cn(
                              'text-11px',
                              isMe ? 'track-ticket-label-2-me' : 'text-faint'
                            )}
                          >
                            {formatRelativeTime(msg.createdAt)}
                          </span>
                        </div>
                        <p className="leading-1-625 pre-line">{msg.body}</p>
                      </div>
                    </div>
                  )
                })
              )}
            </div>

            {ticket.status !== 'closed' && (
              <form
                onSubmit={handleSendReply}
                className="gap-3 p-4 align-bottom bg-surface flex track-ticket-send-form"
              >
                <div className="fill-space">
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
                  rightIcon={<Send className="icon-md" />}
                >
                  Send
                </Button>
              </form>
            )}
          </div>
        </div>
      )}

      {/* Reopen / Not Fixed Modal */}
      <Modal
        open={reopenOpen}
        onClose={() => setReopenOpen(false)}
        title={
          reopenMode === 'not_fixed'
            ? `Report Not Fixed (${ticket?.id || ''})`
            : `Reopen ${ticket?.id || ''}`
        }
        description="Tell us what is still unresolved so your support engineer can resume work immediately."
        footer={
          <>
            <Button variant="secondary" onClick={() => setReopenOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleConfirmReopen}>
              {reopenMode === 'not_fixed' ? 'Return to In Progress' : 'Confirm Reopen'}
            </Button>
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
