import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import {
  Calendar,
  CheckCircle2,
  Clock,
  Download,
  Eye,
  FileText,
  Filter,
  Layers,
  MoreVertical,
  Paperclip,
  Plus,
  Trash2,
  User,
} from 'lucide-react'
import { CreateTicketModal } from '@/components/tickets/CreateTicketModal'
import { TicketDrawer } from '@/components/tickets/TicketDrawer'
import { TicketKanbanBoard } from '@/components/tickets/TicketKanbanBoard'
import {
  Button,
  ConfirmDialog,
  Drawer,
  Dropdown,
  Modal,
  PriorityBadge,
  RequirePermission,
  StatusBadge,
} from '@/components/ui'
import {
  PRIORITIES,
  PRIORITY_LABELS,
  STATUS_LABELS,
  TICKET_STATUSES,
} from '@/services/ticketService'
import { hasFeatureEntitlement } from '@/services/entitlementService'
import { isAgentRole, normalizeRole } from '@/services/permissions'
import { useAuthStore } from '@/store/authStore'
import { useFinanceStore } from '@/store/financeStore'
import { useTicketStore } from '@/store/ticketStore'
import { useToastStore } from '@/store/toastStore'
import { useUserStore } from '@/store/userStore'
import { formatDate } from '@/utils/formatters'

const isReopenedTicket = (t) =>
  Boolean(t.reopenedAt) ||
  Number(t.reopenCount) > 0 ||
  t.status === 'reopened' ||
  (Array.isArray(t.history) &&
    t.history.some((h) => String(h.action || h.label || '').toLowerCase().includes('reopen')))

export default function AdminTicketsPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const currentUser = useAuthStore((s) => s.currentUser)
  const tickets = useTicketStore((s) => s.tickets)
  const deleteTicket = useTicketStore((s) => s.deleteTicket)
  const bulkUpdateStatus = useTicketStore((s) => s.bulkUpdateStatus)
  const bulkAssignTickets = useTicketStore((s) => s.bulkAssignTickets)
  const users = useUserStore((s) => s.users)
  const getCompanySettings = useFinanceStore((s) => s.getCompanySettings)
  const addToast = useToastStore((s) => s.addToast)

  const [activeTab, setActiveTab] = useState('open')
  const [viewMode, setViewMode] = useState('table') // 'table' | 'card' | 'kanban'

  // Applied filters
  const [departmentFilter, setDepartmentFilter] = useState('')
  const [agentFilter, setAgentFilter] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [priorityFilter, setPriorityFilter] = useState('')
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')

  // Filter Drawer draft state
  const [filterDrawerOpen, setFilterDrawerOpen] = useState(false)
  const [draftDepartment, setDraftDepartment] = useState('')
  const [draftAgent, setDraftAgent] = useState('')
  const [draftStatus, setDraftStatus] = useState('')
  const [draftPriority, setDraftPriority] = useState('')
  const [draftStartDate, setDraftStartDate] = useState('')
  const [draftEndDate, setDraftEndDate] = useState('')

  const [selectedIds, setSelectedIds] = useState([])
  const [bulkStatus, setBulkStatus] = useState('in_progress')
  const [bulkAssignee, setBulkAssignee] = useState('')
  const [exportModalOpen, setExportModalOpen] = useState(false)
  const [exportColumns, setExportColumns] = useState([
    'sno',
    'id',
    'assignee',
    'customerName',
    'mobile',
    'status',
    'dueDate',
    'subject',
    'department',
    'document',
    'createdAt',
  ])
  const [createOpen, setCreateOpen] = useState(false)
  const [confirmDeleteTicket, setConfirmDeleteTicket] = useState(null)
  const [activeTicketId, setActiveTicketId] = useState(() => searchParams.get('ticket'))

  const kanbanAllowed = hasFeatureEntitlement(currentUser?.companyId, 'Kanban Board')

  useEffect(() => {
    const qTicket = searchParams.get('ticket')
    if (qTicket) setActiveTicketId(qTicket)
  }, [searchParams])

  const allCompanyTickets = useMemo(
    () => tickets.filter((t) => t.companyId === currentUser?.companyId),
    [tickets, currentUser?.companyId]
  )

  const companyUsers = useMemo(
    () => users.filter((u) => u.companyId === currentUser?.companyId),
    [users, currentUser?.companyId]
  )

  const staffAssignees = useMemo(
    () =>
      companyUsers.filter((u) => {
        const r = normalizeRole(u.role, u.tier)
        return isAgentRole(r) || r === 'MANAGER'
      }),
    [companyUsers]
  )

  const ticketDepartments = useMemo(() => {
    const set = new Set()
    const s = getCompanySettings?.(currentUser?.companyId)
    if (Array.isArray(s?.departments)) {
      s.departments.forEach((d) => d && set.add(d))
    }
    allCompanyTickets.forEach((t) => {
      const dept = t.department || t.category
      if (dept) set.add(dept)
    })
    return Array.from(set)
  }, [allCompanyTickets, getCompanySettings, currentUser?.companyId])

  const getUser = (id) => companyUsers.find((u) => u.id === id) || null

  const tabCounts = useMemo(() => {
    return {
      open: allCompanyTickets.filter((t) =>
        ['new', 'assigned', 'in_progress', 'on_hold'].includes(t.status)
      ).length,
      all: allCompanyTickets.length,
      starting: allCompanyTickets.filter((t) => t.status === 'new').length,
      pending: allCompanyTickets.filter((t) =>
        ['assigned', 'in_progress'].includes(t.status)
      ).length,
      hold: allCompanyTickets.filter((t) => t.status === 'on_hold').length,
      review: allCompanyTickets.filter((t) => t.status === 'resolved').length,
      complete: allCompanyTickets.filter((t) => t.status === 'closed').length,
      reopen: allCompanyTickets.filter(isReopenedTicket).length,
    }
  }, [allCompanyTickets])

  const filteredTickets = useMemo(() => {
    const startMs = startDate ? new Date(`${startDate}T00:00:00`).getTime() : 0
    const endMs = endDate ? new Date(`${endDate}T23:59:59`).getTime() : 0

    return allCompanyTickets.filter((t) => {
      if (activeTab === 'open' && !['new', 'assigned', 'in_progress', 'on_hold'].includes(t.status))
        return false
      if (activeTab === 'starting' && t.status !== 'new') return false
      if (activeTab === 'pending' && !['assigned', 'in_progress'].includes(t.status))
        return false
      if (activeTab === 'hold' && t.status !== 'on_hold') return false
      if (activeTab === 'review' && t.status !== 'resolved') return false
      if (activeTab === 'complete' && t.status !== 'closed') return false
      if (activeTab === 'reopen' && !isReopenedTicket(t)) return false

      if (departmentFilter && (t.department || t.category) !== departmentFilter) return false
      if (agentFilter && t.assigneeId !== agentFilter) return false
      if (statusFilter && t.status !== statusFilter) return false
      if (priorityFilter && t.priority !== priorityFilter) return false

      if (startMs || endMs) {
        const createdMs = new Date(t.createdAt).getTime()
        if (startMs && createdMs < startMs) return false
        if (endMs && createdMs > endMs) return false
      }

      return true
    })
  }, [
    allCompanyTickets,
    activeTab,
    departmentFilter,
    agentFilter,
    statusFilter,
    priorityFilter,
    startDate,
    endDate,
  ])

  const activeFilterCount = [
    departmentFilter,
    agentFilter,
    statusFilter,
    priorityFilter,
    startDate,
    endDate,
  ].filter(Boolean).length

  const openFilterDrawer = () => {
    setDraftDepartment(departmentFilter)
    setDraftAgent(agentFilter)
    setDraftStatus(statusFilter)
    setDraftPriority(priorityFilter)
    setDraftStartDate(startDate)
    setDraftEndDate(endDate)
    setFilterDrawerOpen(true)
  }

  const handleApplyFilters = () => {
    setDepartmentFilter(draftDepartment)
    setAgentFilter(draftAgent)
    setStatusFilter(draftStatus)
    setPriorityFilter(draftPriority)
    setStartDate(draftStartDate)
    setEndDate(draftEndDate)
    setFilterDrawerOpen(false)
  }

  const handleResetFilters = () => {
    setDraftDepartment('')
    setDraftAgent('')
    setDraftStatus('')
    setDraftPriority('')
    setDraftStartDate('')
    setDraftEndDate('')
    setDepartmentFilter('')
    setAgentFilter('')
    setStatusFilter('')
    setPriorityFilter('')
    setStartDate('')
    setEndDate('')
    setFilterDrawerOpen(false)
  }

  const EXPORT_COLUMN_DEFS = [
    { key: 'sno', label: 'S.No', get: (_, idx) => idx + 1 },
    { key: 'id', label: 'Ticket ID', get: (t) => t.id },
    {
      key: 'assignee',
      label: 'Assigned To',
      get: (t) => `"${(getUser(t.assigneeId)?.name || 'Unassigned').replace(/"/g, '""')}"`,
    },
    {
      key: 'customerName',
      label: 'Customer Name',
      get: (t) =>
        `"${(getUser(t.customerId)?.name || t.customerName || 'Customer').replace(/"/g, '""')}"`,
    },
    {
      key: 'mobile',
      label: 'Mobile Number',
      get: (t) =>
        `"${(getUser(t.customerId)?.phone || t.customerPhone || '-').replace(/"/g, '""')}"`,
    },
    { key: 'status', label: 'Status', get: (t) => STATUS_LABELS[t.status] || t.status },
    { key: 'dueDate', label: 'Due Date', get: (t) => (t.slaDueAt ? formatDate(t.slaDueAt) : '-') },
    { key: 'subject', label: 'Subject', get: (t) => `"${(t.title || '').replace(/"/g, '""')}"` },
    {
      key: 'department',
      label: 'Department',
      get: (t) => `"${(t.department || t.category || 'General').replace(/"/g, '""')}"`,
    },
    {
      key: 'document',
      label: 'Document',
      get: (t) => {
        const docCount = Array.isArray(t.attachments) ? t.attachments.length : 0
        return docCount > 0 ? `${docCount} file(s)` : '-'
      },
    },
    { key: 'createdAt', label: 'Created Date', get: (t) => formatDate(t.createdAt) },
  ]

  const handleExportCsv = () => {
    const activeDefs = EXPORT_COLUMN_DEFS.filter((c) => exportColumns.includes(c.key))
    if (activeDefs.length === 0) {
      addToast({ title: 'Select columns', message: 'Choose at least one column to export.', type: 'warning' })
      return
    }
    const header = activeDefs.map((c) => c.label)
    const rows = filteredTickets.map((t, idx) => activeDefs.map((c) => c.get(t, idx)))
    const csv = [header.join(','), ...rows.map((r) => r.join(','))].join('\n')
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'askeva-tickets.csv'
    a.click()
    URL.revokeObjectURL(url)
    setExportModalOpen(false)
    addToast({
      title: 'Exported CSV',
      message: `${filteredTickets.length} tickets downloaded (${activeDefs.length} columns).`,
      type: 'success',
    })
  }

  const allSelected =
    filteredTickets.length > 0 && filteredTickets.every((t) => selectedIds.includes(t.id))

  const toggleSelectAll = () => {
    if (allSelected) setSelectedIds([])
    else setSelectedIds(filteredTickets.map((t) => t.id))
  }

  const toggleSelectOne = (id) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    )
  }

  const closeDrawer = () => {
    setActiveTicketId(null)
    if (searchParams.has('ticket')) {
      searchParams.delete('ticket')
      setSearchParams(searchParams, { replace: true })
    }
  }

  const lifecycleTabs = [
    { key: 'open', label: `Open Tickets (${tabCounts.open})` },
    { key: 'all', label: `All Tickets (${tabCounts.all})` },
    { key: 'pending', label: `Pending Ticket (${tabCounts.pending})` },
    { key: 'hold', label: `Hold Tickets (${tabCounts.hold})` },
    { key: 'review', label: `Review (${tabCounts.review})` },
    { key: 'complete', label: `Complete Ticket (${tabCounts.complete})` },
    { key: 'reopen', label: `Reopen Tickets (${tabCounts.reopen})` },
  ]

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Tickets Management</h1>
          <span className="text-xs text-slate-400">|</span>
          <div className="text-xs text-slate-500">
            Home <span className="mx-1 text-slate-400">&gt;</span>{' '}
            <span className="text-brand-600 font-medium">Tickets Management</span>
          </div>
        </div>
      </div>

      {/* Clickable Overview Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        {[
          {
            key: 'all',
            label: 'All Tickets',
            count: allCompanyTickets.length,
            icon: Layers,
            tone: 'text-slate-700 bg-slate-50 border-slate-200',
            isActive: activeTab === 'all' && !statusFilter,
            onClick: () => {
              setActiveTab('all')
              setStatusFilter('')
            },
          },
          {
            key: 'pending',
            label: 'Pending Tickets',
            count: tabCounts.pending,
            icon: Clock,
            tone: 'text-amber-700 bg-amber-50 border-amber-200',
            isActive: activeTab === 'pending' && !statusFilter,
            onClick: () => {
              setActiveTab('pending')
              setStatusFilter('')
            },
          },
          {
            key: 'in_progress',
            label: 'In Progress',
            count: allCompanyTickets.filter((t) => t.status === 'in_progress').length,
            icon: FileText,
            tone: 'text-sky-700 bg-sky-50 border-sky-200',
            isActive: statusFilter === 'in_progress',
            onClick: () => {
              setActiveTab('all')
              setStatusFilter('in_progress')
            },
          },
          {
            key: 'completed',
            label: 'Completed',
            count: tabCounts.complete,
            icon: CheckCircle2,
            tone: 'text-emerald-700 bg-emerald-50 border-emerald-200',
            isActive: activeTab === 'complete' && !statusFilter,
            onClick: () => {
              setActiveTab('complete')
              setStatusFilter('')
            },
          },
        ].map((card) => {
          const Icon = card.icon
          return (
            <button
              key={card.key}
              type="button"
              onClick={card.onClick}
              className={`text-left bg-white rounded-2xl border p-4 shadow-sm transition-all cursor-pointer flex items-center justify-between gap-3 ${
                card.isActive
                  ? 'border-brand-600 ring-2 ring-brand-500/20'
                  : 'border-slate-200/80 hover:border-brand-300'
              }`}
            >
              <div>
                <div className="text-xs font-medium text-slate-500">{card.label}</div>
                <div className="text-2xl font-bold text-slate-900 mt-0.5 tabular-nums">
                  {card.count}
                </div>
              </div>
              <div className={`w-10 h-10 rounded-xl border flex items-center justify-center ${card.tone}`}>
                <Icon className="w-5 h-5" />
              </div>
            </button>
          )
        })}
      </div>

      {/* Tabs + Controls Toolbar (all in one line, no horizontal scrollbar) */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm px-4 py-3 flex flex-col xl:flex-row xl:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3 min-w-0">
          {lifecycleTabs.map((tab) => {
            const active = activeTab === tab.key
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setActiveTab(tab.key)}
                className={`pb-1.5 text-xs font-semibold whitespace-nowrap border-b-2 transition-colors cursor-pointer ${
                  active
                    ? 'border-brand-600 text-brand-700'
                    : 'border-transparent text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            )
          })}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <select
            aria-label="Ticket View Mode"
            value={viewMode}
            onChange={(e) => setViewMode(e.target.value)}
            className="h-9 px-3 rounded-xl border border-slate-200 bg-white text-xs font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-brand-500 cursor-pointer"
          >
            <option value="table">Table View</option>
            <option value="card">Card View</option>
            {kanbanAllowed && <option value="kanban">Kanban View</option>}
          </select>

          <button
            type="button"
            onClick={openFilterDrawer}
            title="Filter Tickets"
            className="relative inline-flex items-center justify-center w-9 h-9 rounded-xl bg-brand-600 hover:bg-brand-700 text-white shadow-sm transition-colors cursor-pointer"
          >
            <Filter className="w-4 h-4" />
            {activeFilterCount > 0 && (
              <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-rose-500 text-white text-[10px] font-bold flex items-center justify-center">
                {activeFilterCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setExportModalOpen(true)}
            className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-semibold shadow-sm transition-colors cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Export
          </button>

          <RequirePermission permission="ticket.create">
            <button
              type="button"
              onClick={() => setCreateOpen(true)}
              className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-semibold shadow-sm transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              New Ticket
            </button>
          </RequirePermission>
        </div>
      </div>

      {/* Bulk Action Bar */}
      {selectedIds.length > 0 && (
        <div className="bg-brand-50 border border-brand-200 rounded-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs font-semibold text-brand-900">
            <span>{selectedIds.length} ticket(s) selected</span>
            <button
              type="button"
              onClick={() => setSelectedIds([])}
              className="text-slate-600 hover:text-slate-900 underline cursor-pointer"
            >
              Clear
            </button>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Bulk status"
              value={bulkStatus}
              onChange={(e) => setBulkStatus(e.target.value)}
              className="h-8 px-2.5 rounded-lg border border-brand-200 bg-white text-xs text-slate-800"
            >
              {TICKET_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {STATUS_LABELS[s] || s}
                </option>
              ))}
            </select>
            <Button
              size="sm"
              onClick={() => {
                bulkUpdateStatus(selectedIds, bulkStatus, currentUser)
                setSelectedIds([])
              }}
            >
              Update Status
            </Button>

            <span className="text-slate-300">|</span>

            <select
              aria-label="Bulk assignee"
              value={bulkAssignee}
              onChange={(e) => setBulkAssignee(e.target.value)}
              className="h-8 px-2.5 rounded-lg border border-brand-200 bg-white text-xs text-slate-800"
            >
              <option value="">Select agent...</option>
              {staffAssignees.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name}{a.tier ? ` (${a.tier})` : ''}
                </option>
              ))}
            </select>
            <Button
              size="sm"
              variant="secondary"
              disabled={!bulkAssignee}
              onClick={() => {
                bulkAssignTickets(selectedIds, bulkAssignee, currentUser)
                setSelectedIds([])
              }}
            >
              Reassign
            </Button>
          </div>
        </div>
      )}

      {/* Content by View Mode */}
      {viewMode === 'kanban' && kanbanAllowed ? (
        <TicketKanbanBoard
          onSelectTicket={setActiveTicketId}
          onCreateTicket={() => setCreateOpen(true)}
        />
      ) : viewMode === 'card' ? (
        filteredTickets.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-12 text-center">
            <FileText className="w-8 h-8 text-slate-300 mx-auto mb-2" />
            <div className="text-sm font-medium text-slate-600">No data</div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {filteredTickets.map((t) => {
              const cust = getUser(t.customerId)
              const ag = getUser(t.assigneeId)
              const docCount = Array.isArray(t.attachments) ? t.attachments.length : 0
              return (
                <div
                  key={t.id}
                  onClick={() => setActiveTicketId(t.id)}
                  className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-4 space-y-3 hover:border-brand-300 transition-colors cursor-pointer"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="font-mono text-xs font-bold text-brand-700">{t.id}</span>
                      <span className="ml-2 text-[11px] text-slate-500">
                        {t.department || t.category || 'General'}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
                      <PriorityBadge priority={t.priority} />
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteTicket(t)}
                        aria-label={`Delete ${t.id}`}
                        className="p-1 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                  <div className="text-sm font-semibold text-slate-900 line-clamp-2">{t.title}</div>
                  <div className="flex items-center justify-between text-xs text-slate-600">
                    <span className="flex items-center gap-1.5 truncate">
                      <User className="w-3.5 h-3.5 text-slate-400" />
                      {cust?.name || t.customerName || 'Customer'}
                      {(cust?.phone || t.customerPhone) && (
                        <span className="text-slate-400">· {cust?.phone || t.customerPhone}</span>
                      )}
                    </span>
                    <StatusBadge status={t.status} />
                  </div>
                  <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
                    <span>Assigned: {ag?.name || 'Unassigned'}</span>
                    <span className="flex items-center gap-2">
                      {docCount > 0 && (
                        <span className="inline-flex items-center gap-0.5 text-slate-600">
                          <Paperclip className="w-3 h-3" /> {docCount}
                        </span>
                      )}
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="w-3 h-3" /> {formatDate(t.createdAt)}
                      </span>
                    </span>
                  </div>
                </div>
              )
            })}
          </div>
        )
      ) : (
        /* Table View */
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[1100px]">
              <thead>
                <tr className="askeva-table-head border-b border-brand-700/20 text-xs font-semibold text-white">
                  <th className="py-3.5 px-4 w-10">
                    <input
                      type="checkbox"
                      checked={allSelected}
                      onChange={toggleSelectAll}
                      aria-label="Select all tickets"
                      className="rounded border-slate-300 text-brand-600 focus:ring-brand-500 cursor-pointer"
                    />
                  </th>
                  <th className="py-3.5 px-3 whitespace-nowrap">S.No</th>
                  <th className="py-3.5 px-3 whitespace-nowrap">Ticket ID</th>
                  <th className="py-3.5 px-3 whitespace-nowrap">Assigned To</th>
                  <th className="py-3.5 px-3 whitespace-nowrap">Customer Name</th>
                  <th className="py-3.5 px-3 whitespace-nowrap">Mobile Number</th>
                  <th className="py-3.5 px-3 whitespace-nowrap">Status</th>
                  <th className="py-3.5 px-3 whitespace-nowrap">Due Date</th>
                  <th className="py-3.5 px-3 whitespace-nowrap">Subject</th>
                  <th className="py-3.5 px-3 whitespace-nowrap">Department</th>
                  <th className="py-3.5 px-3 whitespace-nowrap">Document</th>
                  <th className="py-3.5 px-3 whitespace-nowrap">Created Date</th>
                  <th className="py-3.5 px-4 text-right whitespace-nowrap">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {filteredTickets.length === 0 ? (
                  <tr>
                    <td colSpan={13} className="py-12 text-center text-slate-400">
                      <FileText className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                      No data
                    </td>
                  </tr>
                ) : (
                  filteredTickets.map((t, index) => {
                    const cust = getUser(t.customerId)
                    const ag = getUser(t.assigneeId)
                    const docCount = Array.isArray(t.attachments) ? t.attachments.length : 0
                    const checked = selectedIds.includes(t.id)
                    return (
                      <tr
                        key={t.id}
                        onClick={() => setActiveTicketId(t.id)}
                        className="hover:bg-slate-50/80 transition-colors cursor-pointer"
                      >
                        <td className="py-3 px-4" onClick={(e) => e.stopPropagation()}>
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleSelectOne(t.id)}
                            aria-label={`Select ${t.id}`}
                            className="rounded border-slate-300 text-brand-600 focus:ring-brand-500 cursor-pointer"
                          />
                        </td>
                        <td className="py-3 px-3 text-slate-500 font-medium">{index + 1}</td>
                        <td className="py-3 px-3 font-mono font-bold text-brand-700 whitespace-nowrap">
                          {t.id}
                        </td>
                        <td className="py-3 px-3 whitespace-nowrap">
                          {ag ? (
                            <span className="font-medium text-slate-800">{ag.name}</span>
                          ) : (
                            <span className="text-slate-400 italic">Unassigned</span>
                          )}
                        </td>
                        <td className="py-3 px-3 font-medium text-slate-900 whitespace-nowrap">
                          {cust?.name || t.customerName || 'Customer'}
                        </td>
                        <td className="py-3 px-3 text-slate-600 whitespace-nowrap">
                          {cust?.phone || t.customerPhone || '—'}
                        </td>
                        <td className="py-3 px-3 whitespace-nowrap">
                          <StatusBadge status={t.status} />
                        </td>
                        <td className="py-3 px-3 text-slate-600 whitespace-nowrap">
                          {t.slaDueAt ? formatDate(t.slaDueAt) : '—'}
                        </td>
                        <td className="py-3 px-3 max-w-[220px]">
                          <div className="font-medium text-slate-900 truncate">{t.title}</div>
                        </td>
                        <td className="py-3 px-3 text-slate-700 whitespace-nowrap">
                          {t.department || t.category || 'General'}
                        </td>
                        <td className="py-3 px-3 text-slate-600 whitespace-nowrap">
                          {docCount > 0 ? (
                            <span className="inline-flex items-center gap-1 text-brand-700 font-medium">
                              <Paperclip className="w-3.5 h-3.5" /> {docCount} file{docCount > 1 ? 's' : ''}
                            </span>
                          ) : (
                            '—'
                          )}
                        </td>
                        <td className="py-3 px-3 text-slate-500 whitespace-nowrap">
                          {formatDate(t.createdAt)}
                        </td>
                        <td
                          className="py-3 px-4 text-right whitespace-nowrap"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <Dropdown
                            align="right"
                            trigger={
                              <button
                                type="button"
                                aria-label={`Actions for ${t.id}`}
                                className="p-1.5 rounded-lg bg-brand-50/70 border border-brand-200/70 text-brand-700 hover:bg-brand-100 transition-colors cursor-pointer"
                              >
                                <MoreVertical className="w-4 h-4" />
                              </button>
                            }
                            items={[
                              {
                                key: 'open',
                                label: 'Open Ticket',
                                icon: <Eye className="w-3.5 h-3.5" />,
                                onClick: () => setActiveTicketId(t.id),
                              },
                              { divider: true },
                              {
                                key: 'delete',
                                label: 'Delete Ticket',
                                icon: <Trash2 className="w-3.5 h-3.5" />,
                                danger: true,
                                onClick: () => setConfirmDeleteTicket(t),
                              },
                            ]}
                          />
                        </td>
                      </tr>
                    )
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Custom CSV Column Export Modal */}
      <Modal
        open={exportModalOpen}
        onClose={() => setExportModalOpen(false)}
        title="Export Tickets (CSV)"
        description="Choose which ticket fields to include in your CSV export."
        size="sm"
        footer={
          <div className="flex items-center justify-between w-full gap-2">
            <div className="flex items-center gap-2 text-xs">
              <button
                type="button"
                onClick={() => setExportColumns(EXPORT_COLUMN_DEFS.map((c) => c.key))}
                className="text-brand-600 font-semibold hover:underline cursor-pointer"
              >
                Select All
              </button>
              <span className="text-slate-300">|</span>
              <button
                type="button"
                onClick={() => setExportColumns([])}
                className="text-slate-500 font-semibold hover:underline cursor-pointer"
              >
                Clear
              </button>
            </div>
            <div className="flex items-center gap-2">
              <Button variant="secondary" onClick={() => setExportModalOpen(false)}>
                Cancel
              </Button>
              <Button leftIcon={<Download className="w-3.5 h-3.5" />} onClick={handleExportCsv}>
                Download CSV
              </Button>
            </div>
          </div>
        }
      >
        <div className="grid grid-cols-2 gap-2.5">
          {EXPORT_COLUMN_DEFS.map((col) => {
            const checked = exportColumns.includes(col.key)
            return (
              <label
                key={col.key}
                className="flex items-center gap-2 p-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-medium text-slate-800 cursor-pointer"
              >
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={() =>
                    setExportColumns((prev) =>
                      checked ? prev.filter((k) => k !== col.key) : [...prev, col.key]
                    )
                  }
                  className="rounded border-slate-300 text-brand-600 focus:ring-brand-500"
                />
                {col.label}
              </label>
            )
          })}
        </div>
      </Modal>

      {/* Filter Tickets Drawer */}
      <Drawer
        open={filterDrawerOpen}
        onClose={() => setFilterDrawerOpen(false)}
        title="Filter Tickets"
        size="sm"
      >
        <div className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">Department</label>
            <select
              value={draftDepartment}
              onChange={(e) => setDraftDepartment(e.target.value)}
              className="w-full h-10 px-3 rounded-xl border border-slate-200 bg-white text-xs text-slate-700 focus:outline-none focus:ring-2 focus:ring-brand-500"
            >
              <option value="">Select department</option>
              {ticketDepartments.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
            {ticketDepartments.length === 0 && (
              <p className="text-[11px] text-rose-500 mt-1">
                No department data available in tickets
              </p>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">Agent</label>
            <select
              value={draftAgent}
              onChange={(e) => setDraftAgent(e.target.value)}
              className="w-full h-10 px-3 rounded-xl border border-slate-200 bg-white text-xs text-slate-700 focus:outline-none focus:ring-2 focus:ring-brand-500"
            >
              <option value="">Select agent</option>
              {staffAssignees.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name}
                </option>
              ))}
            </select>
            {staffAssignees.length === 0 && (
              <p className="text-[11px] text-rose-500 mt-1">
                No agent data available in tickets
              </p>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">Status</label>
            <select
              value={draftStatus}
              onChange={(e) => setDraftStatus(e.target.value)}
              className="w-full h-10 px-3 rounded-xl border border-slate-200 bg-white text-xs text-slate-700 focus:outline-none focus:ring-2 focus:ring-brand-500"
            >
              <option value="">Select status</option>
              {TICKET_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {STATUS_LABELS[s] || s}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">Priority</label>
            <select
              value={draftPriority}
              onChange={(e) => setDraftPriority(e.target.value)}
              className="w-full h-10 px-3 rounded-xl border border-slate-200 bg-white text-xs text-slate-700 focus:outline-none focus:ring-2 focus:ring-brand-500"
            >
              <option value="">Select priority</option>
              {PRIORITIES.map((p) => (
                <option key={p} value={p}>
                  {PRIORITY_LABELS[p] || p}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">Date Range</label>
            <div className="grid grid-cols-2 gap-2">
              <input
                type="date"
                value={draftStartDate}
                onChange={(e) => setDraftStartDate(e.target.value)}
                aria-label="Start Date"
                className="h-10 px-2.5 rounded-xl border border-slate-200 text-xs text-slate-700 focus:outline-none focus:ring-2 focus:ring-brand-500"
              />
              <input
                type="date"
                value={draftEndDate}
                onChange={(e) => setDraftEndDate(e.target.value)}
                aria-label="End Date"
                className="h-10 px-2.5 rounded-xl border border-slate-200 text-xs text-slate-700 focus:outline-none focus:ring-2 focus:ring-brand-500"
              />
            </div>
          </div>

          <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-2">
            <Button variant="secondary" onClick={handleResetFilters}>
              Reset
            </Button>
            <Button onClick={handleApplyFilters}>Apply Filters</Button>
          </div>
        </div>
      </Drawer>

      {/* Create New Ticket Modal */}
      <CreateTicketModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        onSuccess={(created) => {
          setCreateOpen(false)
          setActiveTicketId(created.id)
        }}
      />

      {/* Ticket Detail Drawer */}
      <TicketDrawer
        ticketId={activeTicketId}
        open={Boolean(activeTicketId)}
        onClose={closeDrawer}
      />

      <ConfirmDialog
        open={Boolean(confirmDeleteTicket)}
        onClose={() => setConfirmDeleteTicket(null)}
        onConfirm={() => {
          if (confirmDeleteTicket) {
            deleteTicket(confirmDeleteTicket.id)
            if (activeTicketId === confirmDeleteTicket.id) closeDrawer()
          }
          setConfirmDeleteTicket(null)
        }}
        variant="danger"
        title={`Delete ${confirmDeleteTicket?.id}?`}
        description="Permanently deletes this ticket and all messages."
        confirmLabel="Delete Ticket"
      />
    </div>
  )
}
