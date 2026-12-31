import { useEffect, useMemo, useState } from 'react'
import {
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Copy,
  ExternalLink,
  FileText,
  Flame,
  GitPullRequest,
  Globe,
  Lock,
  Mail,
  MessageCircle,
  Paperclip,
  PauseCircle,
  Phone,
  Play,
  Plus,
  Send,
  Sparkles,
  Tag,
  Terminal,
  Timer,
  Users,
  X,
  Zap,
} from 'lucide-react'
import {
  Avatar,
  Badge,
  Button,
  ConfettiCheck,
  ConfirmDialog,
  Drawer,
  Dropdown,
  Input,
  Modal,
  PriorityBadge,
  PriorityDropdown,
  RequirePermission,
  Select,
  Tabs,
  Textarea,
} from '@/components/elements'
import { usePermission } from '@/hooks/usePermission'
import { normalizeRole } from '@/utils/domain/permissions'
import { computeSlaDeadline } from '@/utils/domain/sla'
import {
  canTransition,
  getAllowedNextStatuses,
  SOURCE_LABELS,
  STATUS_LABELS,
  ticketService,
} from '@/services/ticketService'
import { useDispatch, useSelector, useStore } from 'react-redux'
import { selectTicketSettings } from '@/redux/slices/financeSlice'
import {
  addMessage,
  addTimeEntry,
  assignTicket,
  changePriority,
  clearViewingTicket,
  devComplete,
  escalateTicket,
  moveTicket,
  pushToJira,
  requestApproval,
  requestEscalation,
  requestPriorityChangeNote,
  setViewingTicket,
  simulateReviewElapsed,
  updateTags,
} from '@/redux/slices/ticketsSlice'
import { addToast } from '@/redux/slices/toastsSlice'
import { cn } from '@/utils/helpers/cn'
import { formatDateTime, formatRelativeTime } from '@/utils/helpers/formatters'

const SOURCE_ICON = {
  web: Globe,
  phone: Phone,
  whatsapp: MessageCircle,
  email: Mail,
}

export function TicketDrawer({ ticketId, open, onClose }) {
  const dispatch = useDispatch()
  const store = useStore()
  const { can } = usePermission()
  const currentUser = useSelector((s) => s.auth.currentUser)
  const tickets = useSelector((s) => s.tickets.tickets)
  const messages = useSelector((s) => s.tickets.messages)
  const activityLog = useSelector((s) => s.tickets.activityLog)
  const cannedReplies = useSelector((s) => s.tickets.cannedReplies)
  const activeViewers = useSelector((s) => s.tickets.activeViewers)


  const users = useSelector((s) => s.users.users)
  const accounts = useSelector((s) => s.users.accounts)
  const developers = useSelector((s) => s.users.developers)

  const [replyMode, setReplyMode] = useState('public')
  const [replyBody, setReplyBody] = useState('')
  const [copied, setCopied] = useState(false)
  const [newTag, setNewTag] = useState('')
  const [lightboxIdx, setLightboxIdx] = useState(null)
  const [elapsedSec, setElapsedSec] = useState(0)

  // Modals
  const [jiraModalOpen, setJiraModalOpen] = useState(false)
  const [jiraSummary, setJiraSummary] = useState('')
  const [resolveConfirmOpen, setResolveConfirmOpen] = useState(false)
  const [justResolvedId, setJustResolvedId] = useState(null)
  const [escalateOpen, setEscalateOpen] = useState(false)
  const [escalateReason, setEscalateReason] = useState('')
  const [timeModalOpen, setTimeModalOpen] = useState(false)
  const [timeMins, setTimeMins] = useState('15')
  const [timeNote, setTimeNote] = useState('')

  // Agent modals
  const [reqPriorityOpen, setReqPriorityOpen] = useState(false)
  const [reqPriorityVal, setReqPriorityVal] = useState('high')
  const [reqPriorityReason, setReqPriorityReason] = useState('')

  const [reqApprovalOpen, setReqApprovalOpen] = useState(false)
  const [approvalModule, setApprovalModule] = useState('')
  const [approvalDesc, setApprovalDesc] = useState('')
  const [approvalLogs, setApprovalLogs] = useState('')
  const [approvalSteps, setApprovalSteps] = useState('')
  const [approvalRisk, setApprovalRisk] = useState('medium')

  const ticket = useMemo(
    () => tickets.find((t) => t.id === ticketId) || null,
    [tickets, ticketId]
  )

  // Collision detection & live timer while open
  useEffect(() => {
    if (!open || !ticketId || !currentUser?.id) return
    dispatch(setViewingTicket(ticketId, currentUser))
    setElapsedSec(0)
    const interval = setInterval(() => setElapsedSec((s) => s + 1), 1000)
    return () => {
      clearInterval(interval)
      dispatch(clearViewingTicket(ticketId, currentUser.id))
    }
  }, [open, ticketId, currentUser, dispatch])

  const customer = useMemo(
    () => (ticket ? users.find((u) => u.id === ticket.customerId) : null),
    [users, ticket]
  )

  const customerAccount = useMemo(() => {
    if (!ticket) return null
    const id = ticket.accountId || customer?.accountId
    return accounts.find((a) => a.id === id) || null
  }, [accounts, ticket, customer])

  const customerPrevTickets = useMemo(() => {
    if (!ticket) return []
    return tickets
      .filter((t) => t.customerId === ticket.customerId && t.id !== ticket.id)
      .slice(0, 4)
  }, [tickets, ticket])

  const companyDevs = useMemo(
    () => (ticket ? developers.filter((d) => d.companyId === ticket.companyId) : []),
    [developers, ticket]
  )

  const companyMacros = useMemo(() => {
    if (!ticket) return []
    return selectTicketSettings(store.getState(), ticket.companyId)?.macros || []
  }, [ticket, store])

  const otherViewers = useMemo(() => {
    if (!ticket) return []
    const real = (activeViewers[ticket.id] || []).filter((v) => v.userId !== currentUser?.id)
    if (real.length > 0) return real
    if (['#ASK-102', '#ASK-103'].includes(ticket.id)) {
      return [
        currentUser?.id === 'usr-tl-1'
          ? { userId: 'usr-agt-1', name: 'Karthik Subramanian' }
          : { userId: 'usr-tl-1', name: 'Ravi Deshmukh' },
      ]
    }
    return []
  }, [activeViewers, ticket, currentUser?.id])

  const totalLoggedMinutes = useMemo(() => {
    if (!ticket?.timeEntries?.length) return 0
    return ticket.timeEntries.reduce((sum, e) => sum + (Number(e.minutes) || 0), 0)
  }, [ticket])

  const companyUsers = useMemo(
    () => (ticket ? users.filter((u) => u.companyId === ticket.companyId) : []),
    [users, ticket]
  )

  const agentLoads = useMemo(() => {
    if (!ticket) return []
    return ticketService.getAgentLoads(users, tickets, ticket.companyId)
  }, [users, tickets, ticket])

  const assignableStaff = useMemo(() => {
    const leadsAndMgrs = companyUsers.filter(
      (u) => normalizeRole(u.role, u.tier) === 'MANAGER' && u.status === 'active'
    )
    return {
      agents: agentLoads,
      leads: leadsAndMgrs,
    }
  }, [companyUsers, agentLoads])

  const ticketMessages = useMemo(
    () => (ticket ? messages.filter((m) => m.ticketId === ticket.id) : []),
    [messages, ticket]
  )

  const isTopAdmin = ['SUPER_ADMIN', 'BUSINESS_OWNER'].includes(
    normalizeRole(currentUser?.role, currentUser?.tier)
  )

  const mentionCandidates = useMemo(() => {
    if (replyMode !== 'internal') return []
    const match = replyBody.match(/@([a-zA-Z0-9_\s]*)$/)
    if (!match) return []
    const q = match[1].trim().toLowerCase()
    const cid = ticket?.companyId || currentUser?.companyId
    return users
      .filter(
        (u) =>
          u.companyId === cid &&
          u.id !== currentUser?.id &&
          normalizeRole(u.role, u.tier) !== 'CUSTOMER' &&
          u.status === 'active' &&
          (!q || u.name.toLowerCase().includes(q))
      )
      .slice(0, 5)
  }, [replyMode, replyBody, users, ticket?.companyId, currentUser?.companyId, currentUser?.id])

  const insertMention = (member) => {
    setReplyBody((prev) => prev.replace(/@([a-zA-Z0-9_\s]*)$/, `@${member.name} `))
  }

  const companyCanned = useMemo(
    () =>
      cannedReplies.filter(
        (c) => c.companyId === (ticket?.companyId || currentUser?.companyId)
      ),
    [cannedReplies, ticket?.companyId, currentUser?.companyId]
  )

  const allowedNextStatuses = useMemo(() => {
    if (!ticket || !currentUser) return []
    return getAllowedNextStatuses(currentUser.role, ticket.status)
  }, [ticket, currentUser])

  const getUserName = (id) => {
    if (id === 'system') return 'Askeva Automation'
    const dev = companyDevs.find((d) => d.id === id)
    if (dev) return dev.name
    return users.find((u) => u.id === id)?.name || 'Unknown'
  }

  const handleCopyId = () => {
    if (!ticket) return
    navigator.clipboard?.writeText(ticket.id)
    setCopied(true)
    dispatch(addToast({ title: `Copied ${ticket.id}`, type: 'info' }))
    setTimeout(() => setCopied(false), 1600)
  }

  const handleSend = (e) => {
    e.preventDefault()
    if (!ticket || !replyBody.trim() || !currentUser) return
    dispatch(addMessage(ticket.id, {
      body: replyBody,
      type: replyMode,
      senderId: currentUser.id,
    }))
    setReplyBody('')
    dispatch(addToast({
      title: replyMode === 'internal' ? 'Internal note logged' : 'Public reply sent',
      type: 'success',
    }))
  }

  const handleInsertCanned = (item) => {
    const filled = item.body
      .replace(/\{\{customerName\}\}/g, customer?.name?.split(' ')[0] || 'there')
      .replace(/\{\{ticketId\}\}/g, ticket?.id || '')
    setReplyBody((prev) => (prev.trim() ? `${prev}\n\n${filled}` : filled))
  }

  const handleAddTag = (e) => {
    e.preventDefault()
    const clean = newTag.trim().toLowerCase()
    if (!clean || !ticket) return
    const existing = ticket.tags || []
    if (!existing.includes(clean)) {
      dispatch(updateTags(ticket.id, [...existing, clean]))
    }
    setNewTag('')
  }

  const handleRemoveTag = (tag) => {
    if (!ticket) return
    dispatch(updateTags(
      ticket.id,
      (ticket.tags || []).filter((t) => t !== tag)
    ))
  }

  const handleConfirmResolve = () => {
    if (!ticket || !currentUser) return
    const res = dispatch(moveTicket(ticket.id, 'resolved', currentUser, 'Marked resolved from Ticket Drawer'))
    setResolveConfirmOpen(false)
    if (res.ok) {
      setJustResolvedId(ticket.id)
      setTimeout(() => setJustResolvedId(null), 2600)
    }
  }

  const handlePushJira = (e) => {
    e.preventDefault()
    if (!ticket || !currentUser) return
    dispatch(pushToJira(ticket.id, { summary: jiraSummary || ticket.title }, currentUser))
    setJiraModalOpen(false)
    setJiraSummary('')
  }

  const handleRequestPriorityChange = (e) => {
    e.preventDefault()
    if (!ticket || !currentUser || !reqPriorityReason.trim()) return
    dispatch(requestPriorityChangeNote(ticket.id, reqPriorityVal, reqPriorityReason, currentUser))
    setReqPriorityOpen(false)
    setReqPriorityReason('')
  }

  const handleRequestApproval = (e) => {
    e.preventDefault()
    if (!ticket || !currentUser || !approvalModule.trim() || !approvalDesc.trim()) return
    dispatch(requestApproval(
      ticket.id,
      {
        module: approvalModule,
        description: approvalDesc,
        logs: approvalLogs,
        stepsToReproduce: approvalSteps,
        riskLevel: approvalRisk,
      },
      currentUser
    ))
    setReqApprovalOpen(false)
    setApprovalModule('')
    setApprovalDesc('')
    setApprovalLogs('')
    setApprovalSteps('')
  }

  const handleLogManualTime = (e) => {
    e.preventDefault()
    if (!ticket || !currentUser) return
    dispatch(addTimeEntry(ticket.id, { minutes: Number(timeMins) || 15, note: timeNote }, currentUser))
    setTimeModalOpen(false)
    setTimeNote('')
  }

  const handleEscalateSubmit = (e) => {
    e.preventDefault()
    if (!ticket || !currentUser) return
    if (can('ticket.handoff.request') || can('ticket.escalate.request')) {
      const res = dispatch(requestEscalation(
        {
          ticketId: ticket.id,
          reason: escalateReason,
          diagnostics: 'Submitted from Ticket Drawer',
        },
        currentUser
      ))
      if (!res?.ok && res?.error) {
        dispatch(addToast({ title: 'Escalation Request', description: res.error, tone: 'warning' }))
      } else {
        dispatch(addToast({
          title: 'Escalation Submitted',
          description: `Manager approval requested for ${ticket.id}.`,
          tone: 'success',
        }))
      }
    } else {
      dispatch(escalateTicket(ticket.id, escalateReason || 'SLA or urgency escalation', currentUser))
    }
    setEscalateOpen(false)
    setEscalateReason('')
  }

  const formatTimer = (sec) => {
    const m = Math.floor(sec / 60)
    const s = sec % 60
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
  }

  const SourceIcon = ticket ? SOURCE_ICON[ticket.source] || Globe : Globe
  const canResolve =
    ticket &&
    currentUser &&
    !['resolved', 'closed'].includes(ticket.status) &&
    canTransition(currentUser.role, ticket.status, 'resolved')

  return (
    <>
      <Drawer
        open={open && Boolean(ticket)}
        onClose={onClose}
        size="xl"
        title={
          ticket ? (
            <div className="row wrap-gap-2">
              <span className="text-body text-primary mono-bold bg-primary-50 p-0-5x2-5 ticket-drawer-id-label">
                {ticket.id}
              </span>
              <button
                type="button"
                onClick={handleCopyId}
                className="hover-body text-faint p-1 hover-bg-surface-subtle rounded-1"
                aria-label="Copy ticket ID"
              >
                {copied ? (
                  <Check className="icon-sm text-success-600" />
                ) : (
                  <Copy className="icon-sm" />
                )}
              </button>
              {ticket.escalated && (
                <Badge tone="rose">
                  <Flame className="icon-xs mr-1 inline" />
                  Escalated
                </Badge>
              )}
              <PriorityDropdown
                currentPriority={ticket.priority}
                onConfirmChange={(next, reason) =>
                  dispatch(changePriority(ticket.id, next, reason, currentUser))
                }
              />
              <RequirePermission permission="ticket.requestPriorityChange">
                <button
                  type="button"
                  onClick={() => {
                    setReqPriorityVal(ticket.priority === 'high' ? 'medium' : 'high')
                    setReqPriorityReason('')
                    setReqPriorityOpen(true)
                  }}
                  className="text-small text-primary hover-primary-dark medium underline ticket-drawer-request-change-button"
                >
                  Request change
                </button>
              </RequirePermission>
              {ticket.jiraKey && <Badge tone="purple">{ticket.jiraKey}</Badge>}
              {canTransition(currentUser?.role, ticket.status, 'on_hold') &&
                ticket.status !== 'on_hold' && (
                  <Button
                    size="sm"
                    variant="secondary"
                    className="ticket-drawer-move-ticket-button"
                    leftIcon={<PauseCircle className="icon-sm" />}
                    onClick={() =>
                      dispatch(moveTicket(ticket.id, 'on_hold', currentUser, 'Waiting on external confirmation'))
                    }
                  >
                    On Hold
                  </Button>
                )}
            </div>
          ) : (
            'Ticket'
          )
        }
        subtitle={ticket?.title}
        footer={
          ticket && (
            <div className="row between gap-3 full-width">
              <div className="row gap-2">
                {justResolvedId === ticket.id && (
                  <div className="row text-small medium text-success-700 gap-2">
                    <ConfettiCheck />
                    <span>Resolved & customer notified</span>
                  </div>
                )}
                <RequirePermission permission="approval.request">
                  {ticket.status === 'in_progress' && (
                    <Button
                      variant="secondary"
                      leftIcon={<GitPullRequest className="icon-md" />}
                      onClick={() => {
                        setApprovalModule('')
                        setApprovalDesc('')
                        setApprovalLogs('')
                        setApprovalSteps(ticket.stepsToReproduce || '')
                        setApprovalRisk('medium')
                        setReqApprovalOpen(true)
                      }}
                    >
                      Request Developer
                    </Button>
                  )}
                </RequirePermission>
              </div>
              <div className="row gap-2-5 push-right">
                <Button variant="secondary" onClick={onClose}>
                  Close
                </Button>
                {canResolve && (
                  <Button
                    leftIcon={<CheckCircle2 className="icon-md" />}
                    onClick={() => setResolveConfirmOpen(true)}
                  >
                    Move to Review
                  </Button>
                )}
              </div>
            </div>
          )
        }
      >
        {ticket && (
          <div className="stack-md">
            {/* Top Action Bar (only for non-top-admin roles when actions exist) */}
            {!isTopAdmin && (
              <div className="row rounded-3-border between wrap-gap-2-5 p-3-bg-surface-muted">
                <div className="row wrap-gap-2">
                  {canTransition(currentUser?.role, ticket.status, 'in_progress') &&
                    ticket.status !== 'in_progress' && (
                      <Button
                        size="sm"
                        leftIcon={<Play className="icon-sm" />}
                        onClick={() => dispatch(moveTicket(ticket.id, 'in_progress', currentUser))}
                      >
                        Start Work
                      </Button>
                    )}
                  {can('ticket.devComplete') && ticket.status === 'jira_dev' && (
                    <Button
                      size="sm"
                      variant="secondary"
                      leftIcon={<Terminal className="icon-sm ticket-drawer-terminal-icon" />}
                      onClick={() => dispatch(devComplete(ticket.id, {}, currentUser))}
                    >
                      Dev Complete
                    </Button>
                  )}
                  {(can('ticket.handoff.request') || can('ticket.escalate.request') || can('ticket.escalate')) &&
                    !ticket.escalated &&
                    !['resolved', 'closed'].includes(ticket.status) && (
                      <Button
                        size="sm"
                        variant="ghost"
                        className="danger-action"
                        leftIcon={<Flame className="icon-sm" />}
                        onClick={() => setEscalateOpen(true)}
                      >
                        {can('ticket.handoff.request')
                          ? 'Escalate to L2'
                          : can('ticket.escalate.request')
                          ? 'Handoff to L1'
                          : 'Escalate'}
                      </Button>
                    )}
                  {ticket.status === 'resolved' && (
                    <Button
                      size="sm"
                      variant="secondary"
                      leftIcon={<Clock className="icon-sm text-warning-600" />}
                      onClick={() => dispatch(simulateReviewElapsed(ticket.id, 48))}
                    >
                      Simulate 48h
                    </Button>
                  )}
                </div>
              </div>
            )}

            <div className="grid-1 gap-6 dashboard-grid">
            {/* LEFT COLUMN: Description, Customer, Attachments, Tags */}
            <div className="stack-md ticket-drawer-description-stack">
              <div className="stack-xs rounded-3-border p-4-bg-surface-muted">
                <div className="text-small text-muted text-semibold caps">
                  Description
                </div>
                <p className="leading-1-625 text-body-2 pre-line text-body-3">
                  {ticket.description}
                </p>
              </div>

              <div className="stack-sm rounded-3-border p-4">
                <div className="text-small text-muted text-semibold caps">
                  Customer Data
                </div>
                {(customer || ticket.customerName) && (
                  <div className="row gap-2-5">
                    <Avatar name={customer?.name || ticket.customerName} size="sm" />
                    <div className="can-shrink">
                      <div className="clip-medium-strong text-body">
                        {customer?.name || ticket.customerName}
                      </div>
                      <div className="clip-muted text-small">
                        {customer?.organization ||
                          customer?.email ||
                          ticket.customerCompany ||
                          ticket.customerPhone ||
                          'Customer'}
                      </div>
                    </div>
                  </div>
                )}
                <div className="half-grid text-small pt-2-border-top-light">
                  <div>
                    <span className="text-faint block">Category</span>
                    <span className="medium text-title">{ticket.category}</span>
                  </div>
                  <div>
                    <span className="text-faint block">Source</span>
                    <span className="inline-row medium text-title gap-1">
                      <SourceIcon className="icon-sm-faint" />
                      {SOURCE_LABELS[ticket.source] || ticket.source}
                    </span>
                  </div>
                  <div>
                    <span className="text-faint block">Requested Priority</span>
                    <PriorityBadge priority={ticket.requestedPriority} className="ticket-drawer-priority-badge" />
                  </div>
                  <div>
                    <span className="text-faint block">Created</span>
                    <span className="medium text-title">
                      {formatDateTime(ticket.createdAt)}
                    </span>
                  </div>
                  <div className="span-two">
                    <span className="text-faint block">Due Date</span>
                    <span className="medium text-title">
                      {formatDateTime(
                        ticket.slaDeadline || computeSlaDeadline(ticket.priority, ticket.createdAt)
                      )}
                    </span>
                  </div>
                </div>
              </div>

              {/* Attachments with lightbox */}
              <div className="rounded-3-border stack-sm-tight p-4">
                <div className="text-small text-muted text-semibold caps">
                  Attachments ({ticket.attachments?.length || 0})
                </div>
                {!ticket.attachments?.length ? (
                  <p className="text-small text-faint">No files attached.</p>
                ) : (
                  <div className="grid-1 gap-2">
                    {ticket.attachments.map((att, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => setLightboxIdx(idx)}
                        className="row rounded-2-border between p-2-5 clickable ticket-drawer-lightbox-idx-button"
                      >
                        <span className="row gap-2 can-shrink">
                          {att.type?.startsWith('image/') ? (
                            <Paperclip className="icon-sm text-primary keep-size" />
                          ) : (
                            <FileText className="icon-sm text-muted keep-size" />
                          )}
                          <span className="text-small ellipsis medium text-title">
                            {att.name}
                          </span>
                        </span>
                        <span className="text-tiny-faint keep-size">{att.size}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* CENTER COLUMN: Public / Internal Conversation + Canned Replies */}
            <div className={cn('overflow-hidden border-border stack-column rounded-3 bg-surface ticket-drawer-post-internal-note-box', isTopAdmin ? 'ticket-drawer-post-internal-note-box-top-admin' : 'layout-side')}>
              <div className="row border-bottom between pt-2 gap-2 ticket-drawer-bar">
                <Tabs
                  activeTab={replyMode}
                  onChange={setReplyMode}
                  className="ticket-drawer-reply-mode-tabs"
                  tabs={[
                    { key: 'public', label: 'Public Reply' },
                    {
                      key: 'internal',
                      label: 'Internal Note',
                      icon: <Lock className="icon-sm text-warning-600" />,
                    },
                  ]}
                />
              </div>

              <div className="stack-sm overflow-y-auto grow-p-4 ticket-drawer-stack">
                {ticketMessages.length === 0 ? (
                  <p className="text-center-muted text-small pt-8-pb-8">
                    No conversation history yet.
                  </p>
                ) : (
                  ticketMessages.map((m) => (
                    <div
                      key={m.id}
                      className={cn(
                        'field-stack text-small rounded-3 p-3-5 outlined',
                        m.type === 'internal'
                          ? 'notice-warning'
                          : m.type === 'system'
                          ? 'border-border text-secondary ticket-drawer-body-panel-system'
                          : 'border-border bg-surface-shadow'
                      )}
                    >
                      <div className="row between gap-2">
                        <span className="row gap-1-5 text-semibold text-strong-2">
                          {getUserName(m.senderId)}
                          {m.type === 'internal' && (
                            <span className="inline-row text-10px medium p-0-5x1-5 gap-1 ticket-drawer-team-only-label">
                              <Lock className="size-2-5" /> Team only
                            </span>
                          )}
                        </span>
                        <span className="text-faint">{formatRelativeTime(m.createdAt)}</span>
                      </div>
                      <p className="leading-1-625 text-body-2 pre-line">{m.body}</p>
                    </div>
                  ))
                )}
              </div>

              <form
                onSubmit={handleSend}
                className={cn(
                  'stack-sm-tight border-border p-3-5 smooth ticket-drawer-post-internal-note-form',
                  replyMode === 'internal' ? 'bg-warning-50' : 'bg-surface'
                )}
              >
                {replyMode === 'internal' && (
                  <div className="row text-11px between medium gap-2 ticket-drawer-visible-team-only-bar">
                    <span className="row gap-1-5">
                      <Lock className="icon-sm" />
                      Visible to team only — type @ to mention a teammate
                    </span>
                  </div>
                )}

                {replyMode === 'public' && companyCanned.length > 0 && (
                  <div className="row gap-2">
                    <select
                      aria-label="Insert reply template"
                      value=""
                      onChange={(e) => {
                        const found = companyCanned.find((c) => c.id === e.target.value)
                        if (found) handleInsertCanned(found)
                      }}
                      className="input input-sm clickable"
                    >
                      <option value="">Insert Reply Template...</option>
                      {companyCanned.map((tpl) => (
                        <option key={tpl.id} value={tpl.id}>
                          {tpl.title}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <div className="anchor">
                  <Textarea
                    placeholder={
                      replyMode === 'internal'
                        ? 'Add an internal note for your team (use @name to mention)...'
                        : 'Write a public reply to the customer...'
                    }
                    value={replyBody}
                    onChange={(e) => setReplyBody(e.target.value)}
                    rows={3}
                    className={replyMode === 'internal' ? 'ticket-drawer-reply-body-textarea-internal' : ''}
                  />
                  {mentionCandidates.length > 0 && (
                    <div className="divided-list overflow-hidden rounded-3 mb-1 bg-surface ticket-drawer-box">
                      {mentionCandidates.map((m) => (
                        <button
                          key={m.id}
                          type="button"
                          onMouseDown={(e) => {
                            e.preventDefault()
                            insertMention(m)
                          }}
                          className="row text-small between full-width clickable ticket-drawer-name-button"
                        >
                          <span className="text-semibold text-strong-2">@{m.name}</span>
                          <span className="text-11px text-muted">
                            {m.tier || normalizeRole(m.role, m.tier)}
                          </span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
                <div className="justify-end flex">
                  <Button
                    type="submit"
                    size="sm"
                    disabled={!replyBody.trim()}
                    rightIcon={<Send className="icon-sm" />}
                  >
                    {replyMode === 'internal' ? 'Post Internal Note' : 'Send Public Reply'}
                  </Button>
                </div>
              </form>
            </div>

            {/* RIGHT COLUMN: Controls (non-top-admin only) */}
            {!isTopAdmin && (
              <div className="stack-md ticket-drawer-stack-2">
                <div className="stack-sm rounded-3-border p-4 bg-surface">
                  <Select
                    label="Status"
                    value={ticket.status}
                    disabled={allowedNextStatuses.length === 0}
                    onChange={(e) => {
                      const next = e.target.value
                      if (next && next !== ticket.status) {
                        dispatch(moveTicket(ticket.id, next, currentUser))
                      }
                    }}
                    options={[
                      { value: ticket.status, label: `${STATUS_LABELS[ticket.status]} (Current)` },
                      ...allowedNextStatuses.map((s) => ({
                        value: s,
                        label: `Move to ${STATUS_LABELS[s]}`,
                      })),
                    ]}
                    hint={
                      allowedNextStatuses.length === 0
                        ? 'No further transitions available for your role'
                        : 'Validated by role transition rules'
                    }
                  />

                  <RequirePermission permission="ticket.assign">
                    <Select
                      label="Assignee"
                      value={ticket.assigneeId || ''}
                      placeholder="Unassigned"
                      onChange={(e) => {
                        if (e.target.value) dispatch(assignTicket(ticket.id, e.target.value, currentUser))
                      }}
                      options={[
                        ...assignableStaff.agents.map(({ agent, openCount }) => ({
                          value: agent.id,
                          label: `${agent.name} (${openCount} open)`,
                        })),
                        ...assignableStaff.leads.map((u) => ({
                          value: u.id,
                          label: `${u.name} (${u.role.toUpperCase()})`,
                        })),
                      ]}
                    />
                  </RequirePermission>
                </div>
              </div>
            )}
          </div>
          </div>
        )}
      </Drawer>

      {/* Attachment Lightbox with Prev / Next Carousel */}
      <Modal
        open={lightboxIdx !== null && Boolean(ticket?.attachments?.[lightboxIdx])}
        onClose={() => setLightboxIdx(null)}
        title={ticket?.attachments?.[lightboxIdx]?.name || 'Attachment Preview'}
        description={
          ticket?.attachments?.length
            ? `File ${lightboxIdx + 1} of ${ticket.attachments.length}`
            : ''
        }
        size="md"
        footer={
          <div className="row between full-width">
            <div className="row gap-1-5">
              <Button
                size="sm"
                variant="secondary"
                disabled={!lightboxIdx}
                onClick={() => setLightboxIdx((i) => Math.max(0, i - 1))}
                leftIcon={<ChevronLeft className="icon-sm" />}
              >
                Prev
              </Button>
              <Button
                size="sm"
                variant="secondary"
                disabled={
                  !ticket?.attachments || lightboxIdx >= ticket.attachments.length - 1
                }
                onClick={() =>
                  setLightboxIdx((i) =>
                    Math.min((ticket?.attachments?.length || 1) - 1, i + 1)
                  )
                }
                rightIcon={<ChevronRight className="icon-sm" />}
              >
                Next
              </Button>
            </div>
            <Button variant="secondary" onClick={() => setLightboxIdx(null)}>
              Close Preview
            </Button>
          </div>
        }
      >
        {ticket?.attachments?.[lightboxIdx] && (
          <div className="stack-sm-tight p-6 rounded-3 text-center ticket-drawer-name-panel">
            <div className="ticket-drawer-icon-box">
              <FileText className="icon-xl" />
            </div>
            <p className="text-body semibold-ink">
              {ticket.attachments[lightboxIdx].name}
            </p>
            <p className="text-small text-secondary">
              Size: {ticket.attachments[lightboxIdx].size} • Type:{' '}
              {ticket.attachments[lightboxIdx].type}
            </p>
          </div>
        )}
      </Modal>

      {/* Mock Push to Jira Modal */}
      <Modal
        open={jiraModalOpen}
        onClose={() => setJiraModalOpen(false)}
        title="Push Ticket to Jira"
        description="Creates an engineering issue in your connected Jira project and moves ticket to In Jira Dev."
        size="md"
        footer={
          <>
            <Button variant="secondary" onClick={() => setJiraModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" form="jira-push-form">
              Push to Jira
            </Button>
          </>
        }
      >
        <form id="jira-push-form" onSubmit={handlePushJira} className="stack-md">
          <Input
            label="Jira Issue Summary"
            value={jiraSummary}
            onChange={(e) => setJiraSummary(e.target.value)}
            required
          />
          <p className="text-small text-muted">
            A sequential Jira key (e.g., ASK-JRA-45) will be assigned automatically.
          </p>
        </form>
      </Modal>

      {/* Agent: Request Priority Change Modal */}
      <Modal
        open={reqPriorityOpen}
        onClose={() => setReqPriorityOpen(false)}
        title="Request Priority Change"
        description="Agents cannot modify priority directly. Send a justification note to your Team Lead."
        size="sm"
        footer={
          <>
            <Button variant="secondary" onClick={() => setReqPriorityOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" form="req-priority-form">
              Send Request to TL
            </Button>
          </>
        }
      >
        <form id="req-priority-form" onSubmit={handleRequestPriorityChange} className="stack-md">
          <Select
            label="Suggested Priority"
            value={reqPriorityVal}
            onChange={(e) => setReqPriorityVal(e.target.value)}
            options={[
              { value: 'high', label: 'High' },
              { value: 'medium', label: 'Medium' },
              { value: 'low', label: 'Low' },
            ]}
          />
          <Textarea
            label="Reason"
            placeholder="Explain customer urgency or scope impact..."
            value={reqPriorityReason}
            onChange={(e) => setReqPriorityReason(e.target.value)}
            rows={3}
            required
          />
        </form>
      </Modal>

      {/* Agent: Request Developer Approval Modal (Blueprint) */}
      <Modal
        open={reqApprovalOpen}
        onClose={() => setReqApprovalOpen(false)}
        title="Request Developer Handoff"
        description="Blueprint gate: include troubleshooting notes, logs, and steps to reproduce before Team Lead sign-off."
        size="md"
        footer={
          <>
            <Button variant="secondary" onClick={() => setReqApprovalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" form="req-approval-form">
              Submit for Approval
            </Button>
          </>
        }
      >
        <form id="req-approval-form" onSubmit={handleRequestApproval} className="stack-form">
          <Input
            label="Target Module / Service"
            placeholder="e.g., billing-pdf-renderer"
            value={approvalModule}
            onChange={(e) => setApprovalModule(e.target.value)}
            required
          />
          <Select
            label="Risk Level"
            value={approvalRisk}
            onChange={(e) => setApprovalRisk(e.target.value)}
            options={[
              { value: 'low', label: 'Low Risk' },
              { value: 'medium', label: 'Medium Risk' },
              { value: 'high', label: 'High Risk' },
            ]}
          />
          <Textarea
            label="Troubleshooting Notes"
            placeholder="Summarize findings and why engineering intervention is needed..."
            value={approvalDesc}
            onChange={(e) => setApprovalDesc(e.target.value)}
            rows={2}
            required
          />
          <Textarea
            label="Steps to Reproduce"
            placeholder="1. Navigate to... 2. Trigger... 3. Observe..."
            value={approvalSteps}
            onChange={(e) => setApprovalSteps(e.target.value)}
            rows={2}
            required
          />
          <Textarea
            label="Logs / Error Payload"
            placeholder="Paste relevant server logs, status codes, or request IDs..."
            value={approvalLogs}
            onChange={(e) => setApprovalLogs(e.target.value)}
            rows={2}
            required
          />
        </form>
      </Modal>

      {/* Manual Time Entry Modal */}
      <Modal
        open={timeModalOpen}
        onClose={() => setTimeModalOpen(false)}
        title="Log Work Time"
        size="sm"
        footer={
          <>
            <Button variant="secondary" onClick={() => setTimeModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" form="manual-time-form" leftIcon={<Clock className="icon-sm" />}>
              Log Time
            </Button>
          </>
        }
      >
        <form id="manual-time-form" onSubmit={handleLogManualTime} className="stack-form">
          <Input
            label="Duration (minutes)"
            type="number"
            min="1"
            value={timeMins}
            onChange={(e) => setTimeMins(e.target.value)}
            required
          />
          <Textarea
            label="Work Note"
            placeholder="e.g., Reproduced webhook retry loop & inspected logs"
            value={timeNote}
            onChange={(e) => setTimeNote(e.target.value)}
            rows={2}
          />
        </form>
      </Modal>

      {/* Escalate / Handoff Modal */}
      <Modal
        open={escalateOpen}
        onClose={() => setEscalateOpen(false)}
        title={
          can('ticket.handoff.request')
            ? `Request L2 Escalation — ${ticket?.id || ''}`
            : can('ticket.escalate.request')
            ? `Request L1 Handoff — ${ticket?.id || ''}`
            : `Escalate ${ticket?.id || ''}`
        }
        description={
          can('ticket.handoff.request') || can('ticket.escalate.request')
            ? 'Requires Manager review and approval before reassignment.'
            : 'Alerts High-Permission Agents and Administrators immediately.'
        }
        size="sm"
        footer={
          <>
            <Button variant="secondary" onClick={() => setEscalateOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" form="escalate-ticket-form" variant="danger">
              {can('ticket.handoff.request') || can('ticket.escalate.request')
                ? 'Submit for Manager Approval'
                : 'Confirm Escalation'}
            </Button>
          </>
        }
      >
        <form id="escalate-ticket-form" onSubmit={handleEscalateSubmit} className="stack-sm">
          <Textarea
            label="Escalation Reason"
            placeholder="Customer SLA impact or blocker details..."
            value={escalateReason}
            onChange={(e) => setEscalateReason(e.target.value)}
            rows={3}
            required
          />
        </form>
      </Modal>

      {/* Move to Review Confirmation */}
      <ConfirmDialog
        open={resolveConfirmOpen}
        onClose={() => setResolveConfirmOpen(false)}
        onConfirm={handleConfirmResolve}
        variant="primary"
        title={`Move ${ticket?.id} to Review?`}
        description="Customer will receive a verification prompt to Approve or mark Not Fixed (auto-completes after deadline)."
        confirmLabel="Move to Review"
      />
    </>
  )
}
