import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import {
  Activity,
  ArrowLeft,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  Copy,
  Eye,
  FileText,
  Globe,
  History,
  Hourglass,
  Inbox,
  Mail,
  MessageCircle,
  MessageSquare,
  MoreVertical,
  Paperclip,
  Phone,
  Plus,
  RotateCcw,
  Send,
  Star,
  Ticket,
  Trash2,
  Upload,
} from 'lucide-react'
import {
  Avatar,
  Badge,
  Button,
  ConfirmDialog,
  Dropdown,
  EmptyState,
  Modal,
  SearchInput,
  Skeleton,
  Textarea,
} from '@/components/ui'
import { SOURCE_LABELS } from '@/services/ticketService'
import { useAuthStore } from '@/store/authStore'
import { useTicketStore } from '@/store/ticketStore'
import { useToastStore } from '@/store/toastStore'
import { useUserStore } from '@/store/userStore'
import { cn } from '@/utils/helpers/cn'
import { formatDate, formatDateTime, formatRelativeTime } from '@/utils/helpers/formatters'

const CHANNEL_ICON = {
  web: Globe,
  phone: Phone,
  whatsapp: MessageCircle,
  email: Mail,
}

const WORKSPACE_TABS = [
  { key: 'conversation', label: 'CONVERSATION', icon: MessageSquare },
  { key: 'resolution', label: 'RESOLUTION', icon: CheckCircle2 },
  { key: 'attachment', label: 'ATTACHMENT', icon: Paperclip },
  { key: 'activity', label: 'ACTIVITY', icon: Activity },
  { key: 'history', label: 'HISTORY', icon: History },
]

function getCustomerStatusMeta(status) {
  if (status === 'resolved') return { label: 'Review', tone: 'indigo' }
  if (status === 'closed') return { label: 'Complete', tone: 'emerald' }
  return { label: 'Open', tone: 'blue' }
}

export default function AllTicketsPage() {
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const currentUser = useAuthStore((s) => s.currentUser)
  const tickets = useTicketStore((s) => s.tickets)
  const messages = useTicketStore((s) => s.messages)
  const activityLog = useTicketStore((s) => s.activityLog)
  const addMessage = useTicketStore((s) => s.addMessage)
  const addAttachment = useTicketStore((s) => s.addAttachment)
  const customerApproveReview = useTicketStore((s) => s.customerApproveReview)
  const customerNotFixed = useTicketStore((s) => s.customerNotFixed)
  const reopenTicket = useTicketStore((s) => s.reopenTicket)
  const deleteTicket = useTicketStore((s) => s.deleteTicket)
  const users = useUserStore((s) => s.users)
  const addToast = useToastStore((s) => s.addToast)

  const fileInputRef = useRef(null)
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState('all')
  const [sortBy, setSortBy] = useState('newest')
  const [search, setSearch] = useState('')
  const [selectedId, setSelectedId] = useState(() => searchParams.get('ticket') || null)
  const [activeTab, setActiveTab] = useState('conversation')
  const [replyText, setReplyText] = useState('')
  const [historyPage, setHistoryPage] = useState(1)

  // Reopen / Not Fixed Modal
  const [reopenOpen, setReopenOpen] = useState(false)
  const [reopenMode, setReopenMode] = useState('reopen')
  const [reopenReason, setReopenReason] = useState('')
  const [reopenError, setReopenError] = useState('')
  const [confirmDeleteTicket, setConfirmDeleteTicket] = useState(null)

  useEffect(() => {
    const timer = setTimeout(() => setLoading(false), 300)
    return () => clearTimeout(timer)
  }, [])

  useEffect(() => {
    const qTicket = searchParams.get('ticket')
    if (qTicket) {
      setSelectedId(qTicket)
      setHistoryPage(1)
    }
  }, [searchParams])

  const myTickets = useMemo(
    () =>
      tickets.filter(
        (t) =>
          t.companyId === currentUser?.companyId &&
          t.customerId === currentUser?.id
      ),
    [tickets, currentUser]
  )

  const filteredTickets = useMemo(() => {
    const q = search.trim().toLowerCase()
    const list = myTickets.filter((t) => {
      if (filter === 'open' && ['resolved', 'closed'].includes(t.status)) return false
      if (filter === 'review' && t.status !== 'resolved') return false
      if (filter === 'complete' && t.status !== 'closed') return false
      if (!q) return true
      return (
        t.id.toLowerCase().includes(q) ||
        t.title.toLowerCase().includes(q) ||
        (t.department || '').toLowerCase().includes(q) ||
        (t.category || '').toLowerCase().includes(q)
      )
    })
    return [...list].sort((a, b) => {
      if (sortBy === 'due') {
        const da = new Date(a.dueDate || a.slaDeadline || a.createdAt).getTime()
        const db = new Date(b.dueDate || b.slaDeadline || b.createdAt).getTime()
        return da - db
      }
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    })
  }, [myTickets, filter, sortBy, search])

  const activeTicket = useMemo(
    () => myTickets.find((t) => t.id === selectedId) || null,
    [myTickets, selectedId]
  )

  const activeMessages = useMemo(() => {
    if (!activeTicket) return []
    return messages.filter((m) => m.ticketId === activeTicket.id && m.type !== 'internal')
  }, [messages, activeTicket])

  const activeLogs = useMemo(() => {
    if (!activeTicket) return []
    return activityLog
      .filter((a) => a.ticketId === activeTicket.id)
      .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime())
  }, [activityLog, activeTicket])

  const getSenderName = (senderId) => {
    if (senderId === 'system') return 'AskEva System'
    return users.find((u) => u.id === senderId)?.name || 'Support Specialist'
  }

  const getActorBadge = (actorId) => {
    if (!actorId || actorId === 'system') {
      return { name: 'AskEva System', roleLabel: 'Ticket', isStaff: false }
    }
    const u = users.find((x) => x.id === actorId)
    if (!u) return { name: 'Support', roleLabel: 'Ticket', isStaff: false }
    if (u.role === 'customer') return { name: u.name, roleLabel: 'Ticket', isStaff: false }
    if (u.role === 'agent') return { name: u.name, roleLabel: 'Agent', isStaff: true }
    if (u.role === 'tl' || u.role === 'manager') return { name: u.name, roleLabel: 'Team Lead', isStaff: true }
    return { name: u.name, roleLabel: 'Support Admin', isStaff: true }
  }

  const getMessageCount = (ticketId) =>
    messages.filter((m) => m.ticketId === ticketId && m.type !== 'internal').length

  const handleOpenTicket = (ticketId) => {
    setSelectedId(ticketId)
    setActiveTab('conversation')
    setHistoryPage(1)
    setSearchParams({ ticket: ticketId }, { replace: true })
  }

  const handleBackToList = () => {
    setSelectedId(null)
    if (searchParams.has('ticket')) {
      searchParams.delete('ticket')
      setSearchParams(searchParams, { replace: true })
    }
  }

  const handleSendReply = (e) => {
    e.preventDefault()
    if (!activeTicket || !replyText.trim()) return
    addMessage(activeTicket.id, {
      body: replyText,
      type: 'public',
      senderId: currentUser.id,
    })
    setReplyText('')
  }

  const handleAttachBrowse = (fileList) => {
    if (!activeTicket) return
    const parsed = Array.from(fileList || []).map((f, idx) => ({
      id: `att-${Date.now()}-${idx}`,
      name: f.name,
      size: f.size,
      type: f.type || 'application/octet-stream',
      previewUrl: f.type?.startsWith('image/') ? URL.createObjectURL(f) : null,
    }))
    if (parsed.length > 0) addAttachment(activeTicket.id, parsed)
  }

  const handleConfirmReopen = () => {
    if (!reopenReason.trim()) {
      setReopenError('Please enter a reason.')
      return
    }
    const res =
      reopenMode === 'not_fixed'
        ? customerNotFixed(activeTicket.id, reopenReason, currentUser)
        : reopenTicket(activeTicket.id, reopenReason, currentUser)
    if (res.ok) {
      setReopenOpen(false)
      setReopenReason('')
      setReopenError('')
    } else {
      setReopenError(res.error)
    }
  }

  if (loading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-14 w-full rounded-xl" />
        <Skeleton className="h-80 w-full rounded-xl" />
      </div>
    )
  }

  // IMAGE 5: Split-Pane Ticket Workspace View when a ticket is clicked
  if (activeTicket) {
    const ChannelIcon = CHANNEL_ICON[activeTicket.source] || Globe
    const statusMeta = getCustomerStatusMeta(activeTicket.status)
    return (
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden flex flex-col lg:flex-row min-h-[620px]">
        {/* Left Ticket Selector Rail (Image 5 left column) */}
        <div className="w-full lg:w-80 border-b lg:border-b-0 lg:border-r border-slate-200 flex flex-col bg-slate-50/40 shrink-0">
          <div className="px-4 py-3 border-b border-slate-200 bg-white flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleBackToList}
                aria-label="Back to All Tickets"
                className="w-8 h-8 rounded-lg border border-slate-200 hover:bg-slate-100 flex items-center justify-center text-slate-600 cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
              <Star className="w-4 h-4 text-amber-400 fill-amber-400" />
              <select
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
                aria-label="Filter ticket list"
                className="text-sm font-semibold text-slate-900 bg-transparent focus:outline-none cursor-pointer"
              >
                <option value="all">All Tickets ({myTickets.length})</option>
                <option value="open">Open</option>
                <option value="review">Review</option>
                <option value="complete">Complete</option>
              </select>
            </div>
            <Button size="sm" leftIcon={<Plus className="w-3.5 h-3.5" />} onClick={() => navigate('/customer/raise')}>
              New
            </Button>
          </div>

          <div className="p-3 space-y-2.5 overflow-y-auto max-h-[580px]">
            {filteredTickets.map((t) => {
              const isSelected = t.id === activeTicket.id
              const tMeta = getCustomerStatusMeta(t.status)
              const TIcon = CHANNEL_ICON[t.source] || Globe
              const msgCount = getMessageCount(t.id)
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => handleOpenTicket(t.id)}
                  className={cn(
                    'w-full text-left p-3.5 rounded-xl border transition-all cursor-pointer space-y-2',
                    isSelected
                      ? 'bg-brand-50/80 border-brand-500 shadow-sm'
                      : 'bg-white border-slate-200 hover:border-brand-300'
                  )}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="font-semibold text-sm text-slate-900 line-clamp-1">
                      {t.title}
                    </div>
                    <Avatar name={t.customerName || currentUser?.name} size="xs" />
                  </div>
                  <div className="text-[11px] text-slate-500 flex flex-wrap items-center gap-1.5">
                    <span className="font-mono font-semibold text-brand-700">{t.id}</span>
                    <span>•</span>
                    <span>{t.department || t.category}</span>
                    <span>•</span>
                    <span>{formatDate(t.createdAt)}</span>
                  </div>
                  {(t.dueDate || t.slaDeadline) && (
                    <div className="flex items-center gap-1 text-[11px] text-rose-600">
                      <Hourglass className="w-3 h-3" />
                      <span>Due {formatDateTime(t.dueDate || t.slaDeadline)}</span>
                    </div>
                  )}
                  <div className="flex items-center justify-between pt-1">
                    <Badge tone={tMeta.tone} dot>
                      {tMeta.label}
                    </Badge>
                    <div className="flex items-center gap-2 text-slate-400 text-xs">
                      <TIcon className="w-3.5 h-3.5" />
                      <span className="inline-flex items-center gap-0.5 tabular-nums">
                        <MessageSquare className="w-3 h-3" />
                        {msgCount}
                      </span>
                    </div>
                  </div>
                </button>
              )
            })}
          </div>
        </div>

        {/* Right Tabbed Detail Area (Image 5 right pane) */}
        <div className="flex-1 flex flex-col min-w-0">
          {/* Ticket Top Header + Live Timer */}
          <div className="px-6 py-4 border-b border-slate-200 flex flex-wrap items-start justify-between gap-3">
            <div className="space-y-1 min-w-0">
              <div className="flex items-center gap-2.5">
                <ChannelIcon className="w-5 h-5 text-slate-600 shrink-0" />
                <h1 className="text-lg font-bold text-slate-900 truncate">
                  {activeTicket.title}
                </h1>
              </div>
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                <span className="font-mono font-semibold text-slate-700 bg-slate-100 px-2 py-0.5 rounded">
                  {activeTicket.id}
                </span>
                <span>•</span>
                <span>{activeTicket.department || activeTicket.category}</span>
                <span>•</span>
                <span>{formatDateTime(activeTicket.createdAt)}</span>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <Badge tone={statusMeta.tone} dot>
                {statusMeta.label}
              </Badge>
              <Dropdown
                align="right"
                trigger={
                  <button
                    type="button"
                    aria-label="Ticket options"
                    className="w-8 h-8 rounded-lg border border-slate-200 hover:bg-slate-100 text-slate-600 inline-flex items-center justify-center cursor-pointer"
                  >
                    <MoreVertical className="w-4 h-4" />
                  </button>
                }
                items={[
                  {
                    key: 'copy',
                    label: 'Copy Ticket ID',
                    icon: <Copy className="w-3.5 h-3.5" />,
                    onClick: () => {
                      navigator.clipboard?.writeText(activeTicket.id)
                      addToast({ title: 'Ticket ID copied', message: activeTicket.id, type: 'info' })
                    },
                  },
                  { divider: true },
                  {
                    key: 'delete',
                    label: 'Delete Ticket',
                    icon: <Trash2 className="w-3.5 h-3.5" />,
                    danger: true,
                    onClick: () => setConfirmDeleteTicket(activeTicket),
                  },
                ]}
              />
            </div>
          </div>

          {/* Horizontal Sub-Navigation Tabs (Image 5) */}
          <div className="px-6 border-b border-slate-200 flex items-center gap-1 overflow-x-auto bg-white">
            {WORKSPACE_TABS.map((tab) => {
              const active = activeTab === tab.key
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setActiveTab(tab.key)}
                  className={cn(
                    'px-3.5 py-3 text-xs font-bold tracking-wider whitespace-nowrap border-b-2 transition-colors cursor-pointer',
                    active
                      ? 'border-brand-600 text-brand-700 bg-brand-50/50'
                      : 'border-transparent text-slate-500 hover:text-slate-800'
                  )}
                >
                  {tab.label}
                </button>
              )
            })}
          </div>

          {/* Active Tab Content */}
          <div className="flex-1 p-6 overflow-y-auto bg-slate-50/30">
            {activeTab === 'conversation' && (
              <div className="space-y-4">
                <div className="space-y-3 max-h-[360px] overflow-y-auto pr-1">
                  {activeMessages.length === 0 ? (
                    <div className="text-center py-10 text-sm text-slate-500">
                      No messages yet. Send a message below to chat with our support team.
                    </div>
                  ) : (
                    activeMessages.map((msg) => {
                      const isMe = msg.senderId === currentUser?.id
                      if (msg.type === 'system') {
                        return (
                          <div key={msg.id} className="flex justify-center">
                            <span className="px-3 py-1 rounded-full bg-slate-100 border border-slate-200 text-xs text-slate-600">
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
                              'max-w-lg rounded-xl px-4 py-3 text-sm border shadow-sm',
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
                            <p className="whitespace-pre-line">{msg.body}</p>
                          </div>
                        </div>
                      )
                    })
                  )}
                </div>

                {activeTicket.status !== 'closed' && (
                  <form
                    onSubmit={handleSendReply}
                    className="pt-3 border-t border-slate-200 flex items-end gap-3"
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
            )}

            {activeTab === 'resolution' && (
              <div className="space-y-5 max-w-2xl">
                <div className="bg-white rounded-xl border border-slate-200 p-5 grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                  <div>
                    <div className="text-xs text-slate-400">Classification</div>
                    <div className="font-semibold text-slate-900 mt-0.5">
                      {activeTicket.classification || 'Questions'}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-slate-400">Due Date</div>
                    <div className="font-semibold text-slate-900 mt-0.5">
                      {formatDateTime(activeTicket.dueDate || activeTicket.slaDeadline)}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-slate-400">Department / Category</div>
                    <div className="font-semibold text-slate-900 mt-0.5">
                      {activeTicket.department || '—'} / {activeTicket.category || '—'}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-slate-400">Channel</div>
                    <div className="font-semibold text-slate-900 mt-0.5">
                      {SOURCE_LABELS[activeTicket.source] || activeTicket.source}
                    </div>
                  </div>
                </div>

                {activeTicket.status === 'resolved' && (
                  <div className="bg-brand-50/70 rounded-xl border border-brand-200 p-5 space-y-3">
                    <h3 className="text-sm font-bold text-slate-900">Verify Resolution</h3>
                    <p className="text-xs text-slate-600">
                      Approve this fix to complete the ticket, or click Not Fixed to reopen.
                    </p>
                    <div className="flex flex-wrap gap-2.5">
                      <Button
                        leftIcon={<CheckCircle2 className="w-4 h-4" />}
                        onClick={() => customerApproveReview(activeTicket.id, currentUser)}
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
                    </div>
                  </div>
                )}

                {activeTicket.status === 'closed' && (
                  <div className="bg-white rounded-xl border border-slate-200 p-5 flex items-center justify-between gap-4">
                    <div>
                      <h3 className="text-sm font-semibold text-slate-900">Ticket Completed</h3>
                      <p className="text-xs text-slate-500">Need further assistance? You can reopen it anytime.</p>
                    </div>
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
                  </div>
                )}
              </div>
            )}

            {activeTab === 'time_entry' && (
              <div className="space-y-4 max-w-2xl">
                {(activeTicket.timeEntries || []).length === 0 ? (
                  <EmptyState
                    icon={<Clock className="w-6 h-6" />}
                    title="No Time Entries recorded"
                    description="Use the live timer in the ticket header to track and save session time."
                  />
                ) : (
                  <div className="space-y-2.5">
                    {(activeTicket.timeEntries || []).map((entry) => (
                      <div
                        key={entry.id}
                        className="bg-white rounded-xl border border-slate-200 p-4 flex items-center justify-between gap-3 text-sm"
                      >
                        <div>
                          <div className="font-semibold text-slate-900">{entry.userName}</div>
                          <div className="text-xs text-slate-500">{entry.note || 'Work session'}</div>
                        </div>
                        <Badge tone="indigo">{entry.minutes} min</Badge>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {activeTab === 'attachment' && (
              <div className="space-y-4">
                <input
                  ref={fileInputRef}
                  type="file"
                  multiple
                  accept="image/*,.pdf"
                  className="hidden"
                  onChange={(e) => {
                    handleAttachBrowse(e.target.files)
                    e.target.value = ''
                  }}
                />
                {!activeTicket.attachments?.length ? (
                  <div className="py-12 text-center space-y-3">
                    <div className="w-16 h-16 rounded-2xl bg-brand-50 text-brand-600 flex items-center justify-center mx-auto border border-brand-100">
                      <Paperclip className="w-7 h-7" />
                    </div>
                    <h3 className="text-base font-semibold text-slate-900">
                      No Attachments available
                    </h3>
                    <p className="text-xs text-slate-500">
                      Upload attachments to add more context to this Ticket.
                    </p>
                    <div className="pt-1">
                      <Button
                        leftIcon={<Upload className="w-4 h-4" />}
                        onClick={() => fileInputRef.current?.click()}
                      >
                        Browse Files
                      </Button>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <div className="flex justify-end">
                      <Button
                        size="sm"
                        leftIcon={<Upload className="w-3.5 h-3.5" />}
                        onClick={() => fileInputRef.current?.click()}
                      >
                        Browse Files
                      </Button>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                      {activeTicket.attachments.map((att, idx) => (
                        <div
                          key={att.id || idx}
                          className="bg-white rounded-xl border border-slate-200 p-4 flex items-center gap-3"
                        >
                          <FileText className="w-5 h-5 text-brand-600 shrink-0" />
                          <div className="min-w-0">
                            <div className="text-sm font-medium text-slate-900 truncate">
                              {att.name}
                            </div>
                            <div className="text-xs text-slate-400">
                              {att.size ? `${Math.round(att.size / 1024)} KB` : 'Document'}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {activeTab === 'activity' && (() => {
              const activeStepIndex =
                activeTicket.status === 'resolved'
                  ? 2
                  : activeTicket.status === 'closed'
                  ? 3
                  : 1
              const activitySteps = [
                { key: 'submitted', step: 'STEP 1', label: 'Submitted', icon: FileText },
                { key: 'open', step: 'STEP 2', label: 'Open', icon: Inbox },
                { key: 'review', step: 'STEP 3', label: 'Review', icon: Eye },
                { key: 'complete', step: 'STEP 4', label: 'Complete', icon: CheckCircle2 },
              ]
              return (
                <div className="space-y-6">
                  {/* Top Horizontal Progress Bar (Image 1 reference) */}
                  <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-3">
                    <p className="text-xs text-slate-500">
                      Your ticket status progression from submission to completion.
                    </p>
                    <div className="overflow-x-auto pb-1">
                      <div className="flex items-start justify-between min-w-[460px] px-2 pt-2">
                        {activitySteps.map((st, idx) => {
                          const Icon = st.icon
                          const isDone = idx < activeStepIndex
                          const isCurrent = idx === activeStepIndex
                          return (
                            <div key={st.key} className="flex-1 flex items-start">
                              <div className="flex flex-col items-center text-center w-full">
                                <div
                                  className={cn(
                                    'w-12 h-12 rounded-full flex items-center justify-center border transition-all',
                                    isCurrent
                                      ? 'bg-brand-600 text-white border-brand-600 ring-4 ring-brand-100 shadow-md'
                                      : isDone
                                      ? 'bg-brand-600 text-white border-brand-600'
                                      : 'bg-white text-slate-400 border-slate-200'
                                  )}
                                >
                                  {isDone ? <Check className="w-5 h-5" /> : <Icon className="w-5 h-5" />}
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
                              {idx < activitySteps.length - 1 && (
                                <div className="flex-1 flex items-center pt-6 -mx-3">
                                  <div
                                    className={cn(
                                      'w-full border-t-2 border-dashed',
                                      idx < activeStepIndex ? 'border-brand-500' : 'border-slate-200'
                                    )}
                                  />
                                </div>
                              )}
                            </div>
                          )
                        })}
                      </div>
                    </div>
                  </div>

                  {/* Top-to-Bottom Activity Feed */}
                  <div className="space-y-3 max-w-2xl">
                    {activeLogs.length === 0 ? (
                      <EmptyState
                        icon={<Activity className="w-6 h-6" />}
                        title="No activity recorded yet"
                        description="Ticket actions appear here from creation to resolution."
                      />
                    ) : (
                      activeLogs.map((log) => (
                        <div
                          key={log.id}
                          className="bg-white rounded-xl border border-slate-200 p-4 flex items-start justify-between gap-3 text-xs"
                        >
                          <div className="space-y-1">
                            <div className="font-semibold text-slate-900">{log.action}</div>
                            {log.reason && <div className="text-slate-600">{log.reason}</div>}
                          </div>
                          <span className="text-slate-400 whitespace-nowrap">
                            {formatDateTime(log.createdAt)}
                          </span>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )
            })()}

            {activeTab === 'history' && (() => {
              const pageSize = 6
              const totalPages = Math.max(1, Math.ceil(activeLogs.length / pageSize))
              const safePage = Math.min(historyPage, totalPages)
              const pagedLogs = activeLogs.slice((safePage - 1) * pageSize, safePage * pageSize)

              return (
                <div className="bg-white rounded-xl border border-slate-200 p-6 max-w-3xl space-y-6">
                  {pagedLogs.length === 0 ? (
                    <EmptyState
                      icon={<History className="w-6 h-6" />}
                      title="No history recorded yet"
                      description="Status changes and assignments will appear in this timeline."
                    />
                  ) : (
                    <div className="relative border-l-2 border-slate-100 ml-2 pl-6 space-y-6">
                      {pagedLogs.map((log) => {
                        const actor = getActorBadge(log.actorId)
                        return (
                          <div key={log.id} className="relative">
                            <span
                              className={cn(
                                'absolute -left-[31px] top-1 w-3.5 h-3.5 rounded-full bg-white border-2',
                                actor.isStaff ? 'border-amber-500' : 'border-slate-300'
                              )}
                            />
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="text-sm font-semibold text-slate-900">
                                {log.action}
                              </span>
                              <span
                                className={cn(
                                  'px-2.5 py-0.5 rounded-full text-[11px] font-medium',
                                  actor.isStaff
                                    ? 'bg-amber-50 text-amber-700'
                                    : 'bg-slate-100 text-slate-600'
                                )}
                              >
                                {actor.roleLabel}
                              </span>
                            </div>
                            <div className="text-xs text-slate-500 mt-0.5">
                              {formatDateTime(log.createdAt)} · by {actor.name}
                            </div>
                            {(log.reason || (log.from && log.to)) && (
                              <div className="text-xs font-medium text-slate-700 mt-1">
                                {log.from && log.to ? `${log.from} → ${log.to}` : ''}
                                {log.from && log.to && log.reason ? ' · ' : ''}
                                {log.reason || ''}
                              </div>
                            )}
                          </div>
                        )
                      })}
                    </div>
                  )}

                  {totalPages > 1 && (
                    <div className="flex items-center justify-end gap-1.5 pt-2 border-t border-slate-100">
                      <button
                        type="button"
                        disabled={safePage === 1}
                        onClick={() => setHistoryPage((p) => Math.max(1, p - 1))}
                        aria-label="Previous history page"
                        className="w-8 h-8 rounded-lg border border-transparent hover:border-slate-200 disabled:opacity-40 inline-flex items-center justify-center text-slate-600 cursor-pointer"
                      >
                        <ChevronLeft className="w-4 h-4" />
                      </button>
                      {Array.from({ length: totalPages }, (_, i) => i + 1).map((pageNum) => (
                        <button
                          key={pageNum}
                          type="button"
                          onClick={() => setHistoryPage(pageNum)}
                          className={cn(
                            'w-8 h-8 rounded-lg text-xs font-semibold transition-colors cursor-pointer',
                            pageNum === safePage
                              ? 'border border-sky-500 text-sky-600 bg-sky-50/50'
                              : 'text-slate-600 hover:bg-slate-100'
                          )}
                        >
                          {pageNum}
                        </button>
                      ))}
                      <button
                        type="button"
                        disabled={safePage === totalPages}
                        onClick={() => setHistoryPage((p) => Math.min(totalPages, p + 1))}
                        aria-label="Next history page"
                        className="w-8 h-8 rounded-lg border border-transparent hover:border-slate-200 disabled:opacity-40 inline-flex items-center justify-center text-slate-600 cursor-pointer"
                      >
                        <ChevronRight className="w-4 h-4" />
                      </button>
                    </div>
                  )}
                </div>
              )
            })()}
          </div>
        </div>

        {/* Reopen / Not Fixed Modal */}
        <Modal
          open={reopenOpen}
          onClose={() => setReopenOpen(false)}
          title={reopenMode === 'not_fixed' ? 'Report Not Fixed' : 'Reopen Ticket'}
          footer={
            <>
              <Button variant="secondary" onClick={() => setReopenOpen(false)}>
                Cancel
              </Button>
              <Button onClick={handleConfirmReopen}>Confirm</Button>
            </>
          }
        >
          <Textarea
            label="Reason"
            placeholder="Describe what still needs attention..."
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

        <ConfirmDialog
          open={Boolean(confirmDeleteTicket)}
          onClose={() => setConfirmDeleteTicket(null)}
          onConfirm={() => {
            if (confirmDeleteTicket) {
              deleteTicket(confirmDeleteTicket.id)
              setSelectedId(null)
              setConfirmDeleteTicket(null)
            }
          }}
          title="Delete Support Ticket"
          description={
            confirmDeleteTicket
              ? `Permanently delete ${confirmDeleteTicket.id}? This cannot be undone.`
              : ''
          }
          confirmText="Delete Ticket"
          danger
        />
      </div>
    )
  }

  // IMAGE 4: All Tickets Classic List View
  return (
    <div className="space-y-4">
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        {/* Top Toolbar matching Image 4 */}
        <div className="px-5 py-3.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <Star className="w-4 h-4 text-amber-400 fill-amber-400" />
            <div className="relative inline-flex items-center">
              <select
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
                aria-label="Filter tickets view"
                className="appearance-none pr-6 text-base font-bold text-slate-900 bg-transparent focus:outline-none cursor-pointer"
              >
                <option value="all">
                  All Tickets ({String(myTickets.length).padStart(2, '0')})
                </option>
                <option value="open">Open</option>
                <option value="review">Review</option>
                <option value="complete">Complete</option>
              </select>
              <ChevronDown className="w-4 h-4 text-slate-500 -ml-5 pointer-events-none" />
            </div>

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              aria-label="Sort tickets"
              className="h-9 px-3 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-brand-500 cursor-pointer"
            >
              <option value="newest">Newest Created</option>
              <option value="due">Due Date</option>
            </select>

            <SearchInput
              value={search}
              onChange={setSearch}
              placeholder="Search tickets..."
              className="w-56 sm:w-64"
            />
          </div>

          <div className="flex items-center gap-2.5">
            <span className="text-xs font-semibold text-brand-600">
              Total Count: {filteredTickets.length}
            </span>
            <span className="px-3 py-1.5 rounded-lg border border-slate-200 bg-slate-50 text-xs font-medium text-slate-700">
              Classic View
            </span>
            <Button size="sm" leftIcon={<Plus className="w-3.5 h-3.5" />} onClick={() => navigate('/customer/raise')}>
              Create Ticket
            </Button>
          </div>
        </div>

        {/* Classic List Rows (Image 4) */}
        {filteredTickets.length === 0 ? (
          <div className="p-10">
            <EmptyState
              icon={<Ticket className="w-6 h-6" />}
              title={myTickets.length === 0 ? 'No tickets yet' : 'No matching tickets'}
              description="Click Create Ticket to log a new support ticket."
              action={
                <Button leftIcon={<Plus className="w-4 h-4" />} onClick={() => navigate('/customer/raise')}>
                  Create Ticket
                </Button>
              }
            />
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {filteredTickets.map((ticket) => {
              const Icon = CHANNEL_ICON[ticket.source] || Globe
              const meta = getCustomerStatusMeta(ticket.status)
              const msgCount = getMessageCount(ticket.id)
              return (
                <div
                  key={ticket.id}
                  onClick={() => handleOpenTicket(ticket.id)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault()
                      handleOpenTicket(ticket.id)
                    }
                  }}
                  className="px-6 py-4 hover:bg-brand-50/40 transition-colors cursor-pointer flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="flex items-start gap-4 min-w-0">
                    <div className="w-11 h-11 rounded-full border border-slate-200 bg-white text-slate-600 flex items-center justify-center shrink-0">
                      <Icon className="w-5 h-5" />
                    </div>
                    <div className="min-w-0 space-y-1">
                      <h2 className="text-base font-medium text-slate-900 truncate">
                        {ticket.title}
                      </h2>
                      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                        <span className="font-mono underline decoration-dotted font-semibold text-slate-700">
                          {ticket.id}
                        </span>
                        <span>·</span>
                        <span>{ticket.department || ticket.category}</span>
                        {ticket.classification && (
                          <>
                            <span>·</span>
                            <span>{ticket.classification}</span>
                          </>
                        )}
                        <span>·</span>
                        <span className="inline-flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5 text-slate-400" />
                          {formatDate(ticket.createdAt)}
                        </span>
                        {(ticket.dueDate || ticket.slaDeadline) && (
                          <>
                            <span>·</span>
                            <span className="inline-flex items-center gap-1 text-rose-600">
                              <Hourglass className="w-3.5 h-3.5" />
                              {formatDateTime(ticket.dueDate || ticket.slaDeadline)}
                            </span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>

                  <div
                    className="flex items-center gap-4 shrink-0"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <button
                      type="button"
                      onClick={() => handleOpenTicket(ticket.id)}
                      className="cursor-pointer"
                    >
                      <Badge tone={meta.tone}>{meta.label}</Badge>
                    </button>
                    <span className="inline-flex items-center gap-1 text-xs text-slate-500 tabular-nums">
                      <Eye className="w-3.5 h-3.5 text-slate-400" />
                      {msgCount}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleOpenTicket(ticket.id)}
                      aria-label={`Open ${ticket.id} conversation`}
                      className="text-slate-400 hover:text-brand-600 cursor-pointer"
                    >
                      <MessageSquare className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
