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
} from '@/components/ui'
import { useAuthStore } from '@/store/authStore'
import { useTicketStore } from '@/store/ticketStore'
import { useUserStore } from '@/store/userStore'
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
  const { id: paramId } = useParams()
  const navigate = useNavigate()

  const currentUser = useAuthStore((s) => s.currentUser)
  const tickets = useTicketStore((s) => s.tickets)
  const messages = useTicketStore((s) => s.messages)
  const addMessage = useTicketStore((s) => s.addMessage)
  const customerApproveReview = useTicketStore((s) => s.customerApproveReview)
  const customerNotFixed = useTicketStore((s) => s.customerNotFixed)
  const reopenTicket = useTicketStore((s) => s.reopenTicket)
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
    addMessage(ticket.id, {
      body: replyText,
      type: 'public',
      senderId: currentUser.id,
    })
    setReplyText('')
  }

  const handleConfirmReopen = () => {
    if (!reopenReason.trim()) {
      setReopenError('Please explain what still needs attention.')
      return
    }
    const res =
      reopenMode === 'not_fixed'
        ? customerNotFixed(ticket.id, reopenReason, currentUser)
        : reopenTicket(ticket.id, reopenReason, currentUser)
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
        <div className="track-ticket-track-ticket-progress-card">
          <div>
            <h1 className="page-title-small">Track Ticket Progress</h1>
            <p className="text-small-muted-spaced">
              Enter your ticket ID (e.g., #ASK-101) to view status and messages.
            </p>
          </div>
          <form onSubmit={handleLookup} className="track-ticket-track-form">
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
          icon={<AlertCircle className="track-ticket-alert-circle-icon" />}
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
                <div className="track-ticket-auto-closed-card">
                  <div className="wrap-row">
                    <span className="track-ticket-id-label">
                      {ticket.id}
                    </span>
                    {ticket.autoClosed && <Badge tone="emerald">Auto-completed</Badge>}
                  </div>
                  <h2 className="page-title-small">{ticket.title}</h2>
                  <p className="text-small-muted">
                    Created {formatDateTime(ticket.createdAt)}
                  </p>
                </div>

                {/* Current Status Card (Image 1 style stepper + left-side actions) */}
                <div className="card-square">
                  <div className="wrap-bar">
                    <div>
                      <div className="row">
                        <h3 className="section-title">
                          Current Ticket Status
                        </h3>
                        <Badge tone={customerStatus.tone} dot>
                          {customerStatus.label}
                        </Badge>
                      </div>
                      <p className="text-small-muted-spaced">{customerStatus.summary}</p>
                    </div>
                  </div>

                  <div className="track-ticket-scroll">
                    <div className="track-ticket-bar">
                      {progressSteps.map((st, idx) => {
                        const Icon = st.icon
                        const isDone = idx < customerStatus.activeIndex
                        const isCurrent = idx === customerStatus.activeIndex
                        return (
                          <div key={st.key} className="track-ticket-step-row">
                            <div className="track-ticket-step-column">
                              <div className="track-ticket-row">
                                <div
                                  className={cn(
                                    'track-ticket-icon-box',
                                    isCurrent
                                      ? 'track-ticket-icon-box-current'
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
                                  'track-ticket-step-label',
                                  isCurrent || isDone ? 'text-primary-dark' : 'text-faint'
                                )}
                              >
                                {st.step}
                              </span>
                              <span
                                className={cn(
                                  'track-ticket-label',
                                  isCurrent ? 'text-ink' : isDone ? 'text-body' : 'text-faint'
                                )}
                              >
                                {st.label}
                              </span>
                            </div>

                            {idx < progressSteps.length - 1 && (
                              <div className="track-ticket-row-2">
                                <div
                                  className={cn(
                                    'track-ticket-block',
                                    idx < customerStatus.activeIndex
                                      ? 'track-ticket-block-active'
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
                    <div className="track-ticket-reminder-panel">
                      <BellRing className="track-ticket-bell-ring-icon" />
                      <span>
                        24h Reminder ({formatRelativeTime(ticket.reminderSentAt)}): Please verify whether this fix resolved your issue.
                      </span>
                    </div>
                  )}

                  {/* Left-side actions inside Current Status */}
                  <div className="track-ticket-back-my-tickets-row">
                    {ticket.status === 'resolved' && (
                      <>
                        <Button
                          leftIcon={<CheckCircle2 className="icon-md" />}
                          onClick={() => customerApproveReview(ticket.id, currentUser)}
                        >
                          Approve Fix
                        </Button>
                        <Button
                          variant="secondary"
                          leftIcon={<RotateCcw className="icon-md-danger" />}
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
            <div className="track-ticket-conversation-updates-bar">
              <h3 className="card-title-soft">Conversation & Updates</h3>
              <span className="text-small-muted">{publicMessages.length} messages</span>
            </div>

            <div className="track-ticket-stack">
              {publicMessages.length === 0 ? (
                <p className="track-ticket-updates-posted-yet-text">
                  No updates posted yet. Send a message below to reach our support team.
                </p>
              ) : (
                publicMessages.map((msg) => {
                  const isMe = msg.senderId === currentUser?.id
                  const isSystem = msg.type === 'system'
                  if (isSystem) {
                    return (
                      <div key={msg.id} className="track-ticket-body-row">
                        <span className="track-ticket-body-label">
                          {msg.body} · {formatRelativeTime(msg.createdAt)}
                        </span>
                      </div>
                    )
                  }
                  const senderName = getSenderName(msg.senderId)
                  return (
                    <div
                      key={msg.id}
                      className={cn('row-top', isMe && 'track-ticket-you-block-me')}
                    >
                      <Avatar name={senderName} size="sm" />
                      <div
                        className={cn(
                          'track-ticket-you-panel',
                          isMe
                            ? 'fill-primary-outlined'
                            : 'track-ticket-you-panel-not-me'
                        )}
                      >
                        <div className="track-ticket-you-bar">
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
                              'track-ticket-label-2',
                              isMe ? 'track-ticket-label-2-me' : 'text-faint'
                            )}
                          >
                            {formatRelativeTime(msg.createdAt)}
                          </span>
                        </div>
                        <p className="track-ticket-body-text">{msg.body}</p>
                      </div>
                    </div>
                  )
                })
              )}
            </div>

            {ticket.status !== 'closed' && (
              <form
                onSubmit={handleSendReply}
                className="track-ticket-send-form"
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
