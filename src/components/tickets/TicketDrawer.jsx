import { useMemo, useState } from 'react'
import {
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Copy,
  ExternalLink,
  FileText,
  GitPullRequest,
  Globe,
  Lock,
  Mail,
  MessageCircle,
  Paperclip,
  Phone,
  Plus,
  Send,
  Sparkles,
  Tag,
  X,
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
  SLARing,
  StatusBadge,
  Tabs,
  Textarea,
} from '@/components/ui'
import {
  canTransition,
  getAllowedNextStatuses,
  SOURCE_LABELS,
  STATUS_LABELS,
  ticketService,
} from '@/services/ticketService'
import { useAuthStore } from '@/store/authStore'
import { useTicketStore } from '@/store/ticketStore'
import { useToastStore } from '@/store/toastStore'
import { useUserStore } from '@/store/userStore'
import { cn } from '@/utils/cn'
import { formatDateTime, formatRelativeTime } from '@/utils/formatters'

const SOURCE_ICON = {
  web: Globe,
  phone: Phone,
  whatsapp: MessageCircle,
  email: Mail,
}

export function TicketDrawer({ ticketId, open, onClose }) {
  const currentUser = useAuthStore((s) => s.currentUser)
  const tickets = useTicketStore((s) => s.tickets)
  const messages = useTicketStore((s) => s.messages)
  const activityLog = useTicketStore((s) => s.activityLog)
  const cannedReplies = useTicketStore((s) => s.cannedReplies)

  const addMessage = useTicketStore((s) => s.addMessage)
  const assignTicket = useTicketStore((s) => s.assignTicket)
  const moveTicket = useTicketStore((s) => s.moveTicket)
  const changePriority = useTicketStore((s) => s.changePriority)
  const updateTags = useTicketStore((s) => s.updateTags)
  const pushToJira = useTicketStore((s) => s.pushToJira)
  const requestApproval = useTicketStore((s) => s.requestApproval)
  const requestPriorityChangeNote = useTicketStore((s) => s.requestPriorityChangeNote)

  const users = useUserStore((s) => s.users)
  const addToast = useToastStore((s) => s.addToast)

  const [replyMode, setReplyMode] = useState('public')
  const [replyBody, setReplyBody] = useState('')
  const [copied, setCopied] = useState(false)
  const [newTag, setNewTag] = useState('')
  const [lightboxIdx, setLightboxIdx] = useState(null)

  // Modals
  const [jiraModalOpen, setJiraModalOpen] = useState(false)
  const [jiraSummary, setJiraSummary] = useState('')
  const [resolveConfirmOpen, setResolveConfirmOpen] = useState(false)
  const [justResolvedId, setJustResolvedId] = useState(null)

  // Agent modals
  const [reqPriorityOpen, setReqPriorityOpen] = useState(false)
  const [reqPriorityVal, setReqPriorityVal] = useState('high')
  const [reqPriorityReason, setReqPriorityReason] = useState('')

  const [reqApprovalOpen, setReqApprovalOpen] = useState(false)
  const [approvalModule, setApprovalModule] = useState('')
  const [approvalDesc, setApprovalDesc] = useState('')
  const [approvalRisk, setApprovalRisk] = useState('medium')

  const ticket = useMemo(
    () => tickets.find((t) => t.id === ticketId) || null,
    [tickets, ticketId]
  )

  const customer = useMemo(
    () => (ticket ? users.find((u) => u.id === ticket.customerId) : null),
    [users, ticket]
  )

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
      (u) => ['manager', 'tl'].includes(u.role) && u.status === 'active'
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

  const ticketAudit = useMemo(
    () => (ticket ? activityLog.filter((a) => a.ticketId === ticket.id) : []),
    [activityLog, ticket]
  )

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
    if (id === 'system') return 'AskEva System'
    return users.find((u) => u.id === id)?.name || 'Unknown'
  }

  const handleCopyId = () => {
    if (!ticket) return
    navigator.clipboard?.writeText(ticket.id)
    setCopied(true)
    addToast({ title: `Copied ${ticket.id}`, type: 'info' })
    setTimeout(() => setCopied(false), 1600)
  }

  const handleSend = (e) => {
    e.preventDefault()
    if (!ticket || !replyBody.trim() || !currentUser) return
    addMessage(ticket.id, {
      body: replyBody,
      type: replyMode,
      senderId: currentUser.id,
    })
    setReplyBody('')
    addToast({
      title: replyMode === 'internal' ? 'Internal note logged' : 'Public reply sent',
      type: 'success',
    })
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
      updateTags(ticket.id, [...existing, clean])
    }
    setNewTag('')
  }

  const handleRemoveTag = (tag) => {
    if (!ticket) return
    updateTags(
      ticket.id,
      (ticket.tags || []).filter((t) => t !== tag)
    )
  }

  const handleConfirmResolve = () => {
    if (!ticket || !currentUser) return
    const res = moveTicket(ticket.id, 'resolved', currentUser, 'Marked resolved from Ticket Drawer')
    setResolveConfirmOpen(false)
    if (res.ok) {
      setJustResolvedId(ticket.id)
      setTimeout(() => setJustResolvedId(null), 2600)
    }
  }

  const handlePushJira = (e) => {
    e.preventDefault()
    if (!ticket || !currentUser) return
    pushToJira(ticket.id, { summary: jiraSummary || ticket.title }, currentUser)
    setJiraModalOpen(false)
    setJiraSummary('')
  }

  const handleRequestPriorityChange = (e) => {
    e.preventDefault()
    if (!ticket || !currentUser || !reqPriorityReason.trim()) return
    requestPriorityChangeNote(ticket.id, reqPriorityVal, reqPriorityReason, currentUser)
    setReqPriorityOpen(false)
    setReqPriorityReason('')
  }

  const handleRequestApproval = (e) => {
    e.preventDefault()
    if (!ticket || !currentUser || !approvalModule.trim() || !approvalDesc.trim()) return
    requestApproval(
      ticket.id,
      { module: approvalModule, description: approvalDesc, riskLevel: approvalRisk },
      currentUser
    )
    setReqApprovalOpen(false)
    setApprovalModule('')
    setApprovalDesc('')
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
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-sm font-bold text-brand-600 bg-brand-50 px-2.5 py-0.5 rounded">
                {ticket.id}
              </span>
              <button
                type="button"
                onClick={handleCopyId}
                className="p-1 rounded hover:bg-slate-100 text-slate-400 hover:text-slate-700"
                aria-label="Copy ticket ID"
              >
                {copied ? (
                  <Check className="w-3.5 h-3.5 text-emerald-600" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
              </button>
              <StatusBadge status={ticket.status} />
              <PriorityDropdown
                currentPriority={ticket.priority}
                onConfirmChange={(next, reason) =>
                  changePriority(ticket.id, next, reason, currentUser)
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
                  className="text-xs font-medium text-brand-600 hover:text-brand-700 underline underline-offset-2 ml-1"
                >
                  Request change
                </button>
              </RequirePermission>
              {ticket.jiraKey && <Badge tone="purple">{ticket.jiraKey}</Badge>}
            </div>
          ) : (
            'Ticket'
          )
        }
        subtitle={ticket?.title}
        footer={
          ticket && (
            <div className="w-full flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                {justResolvedId === ticket.id && (
                  <div className="flex items-center gap-2 text-xs font-medium text-emerald-700">
                    <ConfettiCheck />
                    <span>Resolved & customer notified</span>
                  </div>
                )}
                <RequirePermission permission="approval.request">
                  {ticket.status === 'in_progress' && (
                    <Button
                      variant="secondary"
                      leftIcon={<GitPullRequest className="w-4 h-4" />}
                      onClick={() => {
                        setApprovalModule('')
                        setApprovalDesc('')
                        setApprovalRisk('medium')
                        setReqApprovalOpen(true)
                      }}
                    >
                      Request Code Approval
                    </Button>
                  )}
                </RequirePermission>
              </div>
              <div className="flex items-center gap-2.5 ml-auto">
                <Button variant="secondary" onClick={onClose}>
                  Close
                </Button>
                {canResolve && (
                  <Button
                    leftIcon={<CheckCircle2 className="w-4 h-4" />}
                    onClick={() => setResolveConfirmOpen(true)}
                  >
                    Resolve Ticket
                  </Button>
                )}
              </div>
            </div>
          )
        }
      >
        {ticket && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* LEFT COLUMN: Description, Customer, Attachments, Tags */}
            <div className="lg:col-span-4 space-y-4">
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                  Description
                </div>
                <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-line">
                  {ticket.description}
                </p>
              </div>

              <div className="p-4 rounded-xl border border-slate-200 space-y-3">
                <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                  Customer & Metadata
                </div>
                {customer && (
                  <div className="flex items-center gap-2.5">
                    <Avatar name={customer.name} size="sm" />
                    <div className="min-w-0">
                      <div className="text-sm font-medium text-slate-900 truncate">
                        {customer.name}
                      </div>
                      <div className="text-xs text-slate-500 truncate">
                        {customer.organization || customer.email}
                      </div>
                    </div>
                  </div>
                )}
                <div className="grid grid-cols-2 gap-3 text-xs pt-2 border-t border-slate-100">
                  <div>
                    <span className="text-slate-400 block">Category</span>
                    <span className="font-medium text-slate-800">{ticket.category}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block">Source</span>
                    <span className="inline-flex items-center gap-1 font-medium text-slate-800">
                      <SourceIcon className="w-3.5 h-3.5 text-slate-400" />
                      {SOURCE_LABELS[ticket.source] || ticket.source}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-400 block">Requested Priority</span>
                    <PriorityBadge priority={ticket.requestedPriority} className="mt-0.5" />
                  </div>
                  <div>
                    <span className="text-slate-400 block">Created</span>
                    <span className="font-medium text-slate-800">
                      {formatDateTime(ticket.createdAt)}
                    </span>
                  </div>
                </div>
              </div>

              {/* Attachments with lightbox */}
              <div className="p-4 rounded-xl border border-slate-200 space-y-2.5">
                <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                  Attachments ({ticket.attachments?.length || 0})
                </div>
                {!ticket.attachments?.length ? (
                  <p className="text-xs text-slate-400">No files attached.</p>
                ) : (
                  <div className="grid grid-cols-1 gap-2">
                    {ticket.attachments.map((att, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => setLightboxIdx(idx)}
                        className="flex items-center justify-between gap-2 p-2.5 rounded-lg bg-slate-50 hover:bg-brand-50/60 border border-slate-200 text-left transition-colors cursor-pointer"
                      >
                        <span className="flex items-center gap-2 min-w-0">
                          {att.type?.startsWith('image/') ? (
                            <Paperclip className="w-3.5 h-3.5 text-brand-600 shrink-0" />
                          ) : (
                            <FileText className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                          )}
                          <span className="text-xs font-medium text-slate-800 truncate">
                            {att.name}
                          </span>
                        </span>
                        <span className="text-[11px] text-slate-400 shrink-0">{att.size}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Tags Editor */}
              <div className="p-4 rounded-xl border border-slate-200 space-y-2.5">
                <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
                  <Tag className="w-3.5 h-3.5" /> Tags
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {(ticket.tags || []).map((tag) => (
                    <span
                      key={tag}
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 text-xs font-medium"
                    >
                      #{tag}
                      <button
                        type="button"
                        onClick={() => handleRemoveTag(tag)}
                        aria-label={`Remove tag ${tag}`}
                        className="text-slate-400 hover:text-rose-600"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  ))}
                </div>
                <form onSubmit={handleAddTag} className="flex items-center gap-1.5">
                  <input
                    type="text"
                    value={newTag}
                    onChange={(e) => setNewTag(e.target.value)}
                    placeholder="Add tag..."
                    className="flex-1 h-8 px-2.5 rounded-lg border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-brand-500"
                  />
                  <Button type="submit" size="sm" variant="secondary" leftIcon={<Plus className="w-3 h-3" />}>
                    Add
                  </Button>
                </form>
              </div>
            </div>

            {/* CENTER COLUMN: Public / Internal Conversation + Canned Replies */}
            <div className="lg:col-span-5 flex flex-col border border-slate-200 rounded-xl overflow-hidden bg-white">
              <div className="px-4 pt-2 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-2">
                <Tabs
                  activeTab={replyMode}
                  onChange={setReplyMode}
                  className="border-b-0"
                  tabs={[
                    { key: 'public', label: 'Public Reply' },
                    {
                      key: 'internal',
                      label: 'Internal Note',
                      icon: <Lock className="w-3.5 h-3.5 text-amber-600" />,
                    },
                  ]}
                />
                <Dropdown
                  trigger={
                    <Button size="sm" variant="ghost" leftIcon={<Sparkles className="w-3.5 h-3.5 text-brand-600" />}>
                      Canned
                    </Button>
                  }
                  items={companyCanned.map((c) => ({
                    key: c.id,
                    label: c.title,
                    onClick: () => handleInsertCanned(c),
                  }))}
                />
              </div>

              <div className="flex-1 p-4 space-y-3 max-h-[380px] overflow-y-auto bg-slate-50/30">
                {ticketMessages.length === 0 ? (
                  <p className="text-xs text-slate-500 text-center py-8">
                    No conversation history yet.
                  </p>
                ) : (
                  ticketMessages.map((m) => (
                    <div
                      key={m.id}
                      className={cn(
                        'p-3.5 rounded-xl border text-xs space-y-1.5',
                        m.type === 'internal'
                          ? 'bg-amber-50 border-amber-200'
                          : m.type === 'system'
                          ? 'bg-slate-100/80 border-slate-200 text-slate-600'
                          : 'bg-white border-slate-200 shadow-sm'
                      )}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-slate-900 flex items-center gap-1.5">
                          {getUserName(m.senderId)}
                          {m.type === 'internal' && (
                            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 text-[10px] font-medium">
                              <Lock className="w-2.5 h-2.5" /> Team only
                            </span>
                          )}
                        </span>
                        <span className="text-slate-400">{formatRelativeTime(m.createdAt)}</span>
                      </div>
                      <p className="text-slate-700 leading-relaxed whitespace-pre-line">{m.body}</p>
                    </div>
                  ))
                )}
              </div>

              <form
                onSubmit={handleSend}
                className={cn(
                  'p-3.5 border-t border-slate-200 space-y-2.5 transition-colors',
                  replyMode === 'internal' ? 'bg-amber-50' : 'bg-white'
                )}
              >
                {replyMode === 'internal' && (
                  <div className="flex items-center gap-1.5 text-[11px] font-medium text-amber-800">
                    <Lock className="w-3.5 h-3.5" />
                    <span>Visible to team only — customers cannot see internal notes</span>
                  </div>
                )}
                <Textarea
                  placeholder={
                    replyMode === 'internal'
                      ? 'Add an internal note for your team...'
                      : 'Write a public reply to the customer...'
                  }
                  value={replyBody}
                  onChange={(e) => setReplyBody(e.target.value)}
                  rows={3}
                  className={replyMode === 'internal' ? 'bg-white border-amber-200' : ''}
                />
                <div className="flex justify-end">
                  <Button
                    type="submit"
                    size="sm"
                    disabled={!replyBody.trim()}
                    rightIcon={<Send className="w-3.5 h-3.5" />}
                  >
                    {replyMode === 'internal' ? 'Post Internal Note' : 'Send Public Reply'}
                  </Button>
                </div>
              </form>
            </div>

            {/* RIGHT COLUMN: Controls, SLA, Jira, Audit Timeline */}
            <div className="lg:col-span-3 space-y-4">
              {/* Status & Assign Controls */}
              <div className="p-4 rounded-xl border border-slate-200 space-y-3 bg-white">
                <Select
                  label="Status"
                  value={ticket.status}
                  disabled={allowedNextStatuses.length === 0}
                  onChange={(e) => {
                    const next = e.target.value
                    if (next && next !== ticket.status) {
                      moveTicket(ticket.id, next, currentUser)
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
                      if (e.target.value) assignTicket(ticket.id, e.target.value, currentUser)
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

              {/* Large SLA Ring */}
              <div className="p-4 rounded-xl border border-slate-200 flex flex-col items-center text-center gap-2 bg-white">
                <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                  SLA Timer
                </span>
                <SLARing ticket={ticket} size="lg" showLabel />
                <span className="text-[11px] text-slate-500">
                  Due: {formatDateTime(ticket.slaDeadline)}
                </span>
              </div>

              {/* Push to Jira */}
              <RequirePermission permission="jira.push">
                <div className="p-4 rounded-xl border border-slate-200 space-y-2.5 bg-white">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                      Jira Engineering
                    </span>
                    {ticket.jiraKey && <Badge tone="purple">{ticket.jiraKey}</Badge>}
                  </div>
                  <Button
                    variant="secondary"
                    size="sm"
                    className="w-full"
                    leftIcon={<ExternalLink className="w-3.5 h-3.5" />}
                    onClick={() => {
                      setJiraSummary(ticket.title)
                      setJiraModalOpen(true)
                    }}
                  >
                    {ticket.jiraKey ? 'Update Jira Issue' : 'Push to Jira'}
                  </Button>
                </div>
              </RequirePermission>

              {/* Audit Timeline */}
              <div className="space-y-2.5">
                <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                  Audit Timeline
                </div>
                <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                  {ticketAudit.map((act) => (
                    <div
                      key={act.id}
                      className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-1"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-slate-900">
                          {getUserName(act.actorId)}
                        </span>
                        <span className="text-[11px] text-slate-400">
                          {formatRelativeTime(act.createdAt)}
                        </span>
                      </div>
                      {act.from && act.to && act.from !== act.to && (
                        <div className="text-[11px] font-medium text-brand-700">
                          {act.from} → {act.to}
                        </div>
                      )}
                      <p className="text-slate-600 leading-snug">{act.reason}</p>
                    </div>
                  ))}
                </div>
              </div>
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
          <div className="w-full flex items-center justify-between">
            <div className="flex items-center gap-1.5">
              <Button
                size="sm"
                variant="secondary"
                disabled={!lightboxIdx}
                onClick={() => setLightboxIdx((i) => Math.max(0, i - 1))}
                leftIcon={<ChevronLeft className="w-3.5 h-3.5" />}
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
                rightIcon={<ChevronRight className="w-3.5 h-3.5" />}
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
          <div className="p-6 rounded-xl bg-[#EEF8EC]/60 border border-brand-200/70 text-center space-y-2.5">
            <div className="w-12 h-12 rounded-xl bg-white border border-brand-200 text-brand-600 flex items-center justify-center mx-auto shadow-sm">
              <FileText className="w-6 h-6" />
            </div>
            <p className="text-sm font-semibold text-ink-900">
              {ticket.attachments[lightboxIdx].name}
            </p>
            <p className="text-xs text-slate-600">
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
        <form id="jira-push-form" onSubmit={handlePushJira} className="space-y-4">
          <Input
            label="Jira Issue Summary"
            value={jiraSummary}
            onChange={(e) => setJiraSummary(e.target.value)}
            required
          />
          <p className="text-xs text-slate-500">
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
        <form id="req-priority-form" onSubmit={handleRequestPriorityChange} className="space-y-4">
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

      {/* Agent: Request Code Approval Modal */}
      <Modal
        open={reqApprovalOpen}
        onClose={() => setReqApprovalOpen(false)}
        title="Request Code Change Approval"
        description="Submit code changes for Manager / Team Lead sign-off before pushing to Jira."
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
        <form id="req-approval-form" onSubmit={handleRequestApproval} className="space-y-4">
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
            label="Change Description"
            placeholder="Describe the fix, impacted endpoints, and test coverage..."
            value={approvalDesc}
            onChange={(e) => setApprovalDesc(e.target.value)}
            rows={3}
            required
          />
        </form>
      </Modal>

      {/* Resolve Confirmation */}
      <ConfirmDialog
        open={resolveConfirmOpen}
        onClose={() => setResolveConfirmOpen(false)}
        onConfirm={handleConfirmResolve}
        variant="primary"
        title={`Resolve ${ticket?.id}?`}
        description="The customer will be notified automatically and invited to rate their experience."
        confirmLabel="Resolve Ticket"
      />
    </>
  )
}
