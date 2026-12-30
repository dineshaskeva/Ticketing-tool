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
    <div className="space-y-6">
      {/* Only show lookup box when user navigates to /track with no ticket selected, without showing other ticket IDs */}
      {!paramId && (
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="text-xl font-semibold text-slate-900">Track Ticket Progress</h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Enter your ticket ID (e.g., #ASK-101) to view status and messages.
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
      )}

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
          {/* Ticket Title Card (clean header, actions live inside Current Status below) */}
          {(() => {
            const customerStatus = getCustomerStatus(ticket.status)
            return (
              <>
                <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-sm font-semibold text-brand-600 bg-brand-50 px-2.5 py-0.5 rounded">
                      {ticket.id}
                    </span>
                    {ticket.autoClosed && <Badge tone="emerald">Auto-completed</Badge>}
                  </div>
                  <h2 className="text-xl font-semibold text-slate-900">{ticket.title}</h2>
                  <p className="text-xs text-slate-500">
                    Created {formatDateTime(ticket.createdAt)}
                  </p>
                </div>

                {/* Current Status Card (Image 1 style stepper + left-side actions) */}
                <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="text-base font-bold text-slate-900">
                          Current Ticket Status
                        </h3>
                        <Badge tone={customerStatus.tone} dot>
                          {customerStatus.label}
                        </Badge>
                      </div>
                      <p className="text-xs text-slate-500 mt-0.5">{customerStatus.summary}</p>
                    </div>
                  </div>

                  <div className="overflow-x-auto pb-1">
                    <div className="flex items-start justify-between min-w-[460px] px-2 pt-2">
                      {progressSteps.map((st, idx) => {
                        const Icon = st.icon
                        const isDone = idx < customerStatus.activeIndex
                        const isCurrent = idx === customerStatus.activeIndex
                        return (
                          <div key={st.key} className="flex-1 flex items-start">
                            <div className="flex flex-col items-center text-center w-full">
                              <div className="relative flex items-center justify-center">
                                <div
                                  className={cn(
                                    'w-12 h-12 rounded-full flex items-center justify-center transition-all border',
                                    isCurrent
                                      ? 'bg-brand-600 text-white border-brand-600 ring-4 ring-brand-100 shadow-md'
                                      : isDone
                                      ? 'bg-brand-600 text-white border-brand-600'
                                      : 'bg-white text-slate-400 border-slate-200'
                                  )}
                                >
                                  {isDone ? <Check className="w-5 h-5" /> : <Icon className="w-5 h-5" />}
                                </div>
                              </div>
                              <span
                                className={cn(
                                  'mt-2.5 text-[10px] font-bold uppercase tracking-wider',
                                  isCurrent || isDone ? 'text-brand-700' : 'text-slate-400'
                                )}
                              >
                                {st.step}
                              </span>
                              <span
                                className={cn(
                                  'mt-0.5 text-xs font-semibold',
                                  isCurrent ? 'text-ink-900' : isDone ? 'text-slate-700' : 'text-slate-400'
                                )}
                              >
                                {st.label}
                              </span>
                            </div>

                            {idx < progressSteps.length - 1 && (
                              <div className="flex-1 flex items-center pt-6 -mx-3">
                                <div
                                  className={cn(
                                    'w-full border-t-2 border-dashed',
                                    idx < customerStatus.activeIndex
                                      ? 'border-brand-500'
                                      : 'border-slate-200'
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
                    <div className="flex items-center gap-2 px-3.5 py-2 rounded-lg bg-amber-50 border border-amber-200 text-xs font-medium text-amber-900">
                      <BellRing className="w-4 h-4 text-amber-600 shrink-0" />
                      <span>
                        24h Reminder ({formatRelativeTime(ticket.reminderSentAt)}): Please verify whether this fix resolved your issue.
                      </span>
                    </div>
                  )}

                  {/* Left-side actions inside Current Status */}
                  <div className="flex flex-wrap items-center justify-start gap-2.5 pt-4 border-t border-slate-100">
                    {ticket.status === 'resolved' && (
                      <>
                        <Button
                          leftIcon={<CheckCircle2 className="w-4 h-4" />}
                          onClick={() => customerApproveReview(ticket.id, currentUser)}
                        >
                          Approve Fix
                        </Button>
                        <Button
                          variant="secondary"
                          leftIcon={<RotateCcw className="w-4 h-4 text-rose-600" />}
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
                        leftIcon={<RotateCcw className="w-4 h-4" />}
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
