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
import { CreateTicketModal } from '@/components/modals/CreateTicketModal'
import { TicketDrawer } from '@/components/modals/TicketDrawer'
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
import { isAgentRole, normalizeRole } from '@/utils/domain/permissions'
import { useAuthStore } from '@/store/authStore'
import { useFinanceStore } from '@/store/financeStore'
import { useTicketStore } from '@/store/ticketStore'
import { useToastStore } from '@/store/toastStore'
import { useUserStore } from '@/store/userStore'
import { formatDate } from '@/utils/helpers/formatters'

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
    <div className="stack-md">
      {/* Header */}
      <div className="wrap-bar-lg">
        <div className="row-lg">
          <h1 className="page-title">Tickets Lifecycle</h1>
         
        </div>
      </div>

      {/* Clickable Overview Cards */}
      <div className="admin-tickets-grid">
        {[
          {
            key: 'all',
            label: 'All Tickets',
            count: allCompanyTickets.length,
            icon: Layers,
            tone: 'admin-tickets-tone',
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
            tone: 'admin-tickets-pending-tone',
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
            tone: 'admin-tickets-progress-tone',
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
            tone: 'admin-tickets-completed-tone',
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
              className={`admin-tickets-label-button ${
                card.isActive
                  ? 'admin-tickets-label-button-active'
                  : 'admin-tickets-label-button-inactive'
              }`}
            >
              <div>
                <div className="admin-tickets-label-text">{card.label}</div>
                <div className="admin-tickets-count-text">
                  {card.count}
                </div>
              </div>
              <div className={`admin-tickets-icon-box ${card.tone}`}>
                <Icon className="icon-lg" />
              </div>
            </button>
          )
        })}
      </div>

      {/* Tabs + Controls Toolbar (all in one line, no horizontal scrollbar) */}
      <div className="admin-tickets-table-view-card">
        <div className="admin-tickets-row">
          {lifecycleTabs.map((tab) => {
            const active = activeTab === tab.key
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setActiveTab(tab.key)}
                className={`admin-tickets-active-tab-button ${
                  active
                    ? 'tab-current'
                    : 'admin-tickets-active-tab-button-inactive'
                }`}
              >
                {tab.label}
              </button>
            )
          })}
        </div>

        <div className="row-fixed">
          <select
            aria-label="Ticket View Mode"
            value={viewMode}
            onChange={(e) => setViewMode(e.target.value)}
            className="admin-tickets-ticket-view-mode-select"
          >
            <option value="table">Table View</option>
            <option value="card">Card View</option>
            {kanbanAllowed && <option value="kanban">Kanban View</option>}
          </select>

          <button
            type="button"
            onClick={openFilterDrawer}
            title="Filter Tickets"
            className="admin-tickets-open-filter-drawer-button"
          >
            <Filter className="icon-md" />
            {activeFilterCount > 0 && (
              <span className="admin-tickets-active-filter-count-label">
                {activeFilterCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setExportModalOpen(true)}
            className="admin-tickets-export-modal-open-button"
          >
            <Download className="icon-sm" />
            Export
          </button>

          <RequirePermission permission="ticket.create">
            <button
              type="button"
              onClick={() => setCreateOpen(true)}
              className="admin-tickets-export-modal-open-button"
            >
              <Plus className="icon-sm" />
              New Ticket
            </button>
          </RequirePermission>
        </div>
      </div>

      {/* Bulk Action Bar */}
      {selectedIds.length > 0 && (
        <div className="admin-tickets-ticket-selected-panel">
          <div className="admin-tickets-ticket-selected-row">
            <span>{selectedIds.length} ticket(s) selected</span>
            <button
              type="button"
              onClick={() => setSelectedIds([])}
              className="admin-tickets-selected-ids-button"
            >
              Clear
            </button>
          </div>
          <div className="wrap-row">
            <select
              aria-label="Bulk status"
              value={bulkStatus}
              onChange={(e) => setBulkStatus(e.target.value)}
              className="admin-tickets-bulk-status-select"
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

            <span className="text-pale">|</span>

            <select
              aria-label="Bulk assignee"
              value={bulkAssignee}
              onChange={(e) => setBulkAssignee(e.target.value)}
              className="admin-tickets-bulk-status-select"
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
          <div className="admin-tickets-data-card">
            <FileText className="admin-tickets-file-text-icon" />
            <div className="admin-tickets-data-text">No data</div>
          </div>
        ) : (
          <div className="admin-tickets-grid-2">
            {filteredTickets.map((t) => {
              const cust = getUser(t.customerId)
              const ag = getUser(t.assigneeId)
              const docCount = Array.isArray(t.attachments) ? t.attachments.length : 0
              return (
                <div
                  key={t.id}
                  onClick={() => setActiveTicketId(t.id)}
                  className="admin-tickets-active-ticket-id-card"
                >
                  <div className="bar-top">
                    <div>
                      <span className="text-code-small-bold-primary-dark">{t.id}</span>
                      <span className="admin-tickets-label">
                        {t.department || t.category || 'General'}
                      </span>
                    </div>
                    <div className="row-sm" onClick={(e) => e.stopPropagation()}>
                      <PriorityBadge priority={t.priority} />
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteTicket(t)}
                        aria-label={`Delete ${t.id}`}
                        className="admin-tickets-confirm-delete-ticket-button"
                      >
                        <Trash2 className="icon-sm" />
                      </button>
                    </div>
                  </div>
                  <div className="admin-tickets-title-text">{t.title}</div>
                  <div className="bar-secondary">
                    <span className="admin-tickets-label-2">
                      <User className="icon-sm-faint" />
                      {cust?.name || t.customerName || 'Customer'}
                      {(cust?.phone || t.customerPhone) && (
                        <span className="text-faint">· {cust?.phone || t.customerPhone}</span>
                      )}
                    </span>
                    <StatusBadge status={t.status} />
                  </div>
                  <div className="admin-tickets-assigned-bar">
                    <span>Assigned: {ag?.name || 'Unassigned'}</span>
                    <span className="row">
                      {docCount > 0 && (
                        <span className="admin-tickets-doc-count-label">
                          <Paperclip className="icon-xs" /> {docCount}
                        </span>
                      )}
                      <span className="inline-row-tight">
                        <Calendar className="icon-xs" /> {formatDate(t.createdAt)}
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
        <div className="table-card">
          <div className="table-scroll">
            <table className="admin-tickets-ticket-id-table">
              <thead>
                <tr className="text-small-semibold-white askeva-table-head">
                  <th className="admin-tickets-table-heading">
                    <input
                      type="checkbox"
                      checked={allSelected}
                      onChange={toggleSelectAll}
                      aria-label="Select all tickets"
                      className="admin-tickets-select-tickets-input"
                    />
                  </th>
                  <th className="admin-tickets-table-heading-2">S.No</th>
                  <th className="admin-tickets-table-heading-2">Ticket ID</th>
                  <th className="admin-tickets-table-heading-2">Assigned To</th>
                  <th className="admin-tickets-table-heading-2">Customer Name</th>
                  <th className="admin-tickets-table-heading-2">Mobile Number</th>
                  <th className="admin-tickets-table-heading-2">Status</th>
                  <th className="admin-tickets-table-heading-2">Due Date</th>
                  <th className="admin-tickets-table-heading-2">Subject</th>
                  <th className="admin-tickets-table-heading-2">Department</th>
                  <th className="admin-tickets-table-heading-2">Document</th>
                  <th className="admin-tickets-table-heading-2">Created Date</th>
                  <th className="data-cell-right-nowrap">Actions</th>
                </tr>
              </thead>
              <tbody className="table-body">
                {filteredTickets.length === 0 ? (
                  <tr>
                    <td colSpan={13} className="admin-tickets-data-table-cell">
                      <FileText className="admin-tickets-file-text-icon" />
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
                        className="admin-tickets-active-ticket-id-table-row"
                      >
                        <td className="data-cell-compact" onClick={(e) => e.stopPropagation()}>
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleSelectOne(t.id)}
                            aria-label={`Select ${t.id}`}
                            className="admin-tickets-select-tickets-input"
                          />
                        </td>
                        <td className="admin-tickets-table-cell">{index + 1}</td>
                        <td className="admin-tickets-id-table-cell">
                          {t.id}
                        </td>
                        <td className="admin-tickets-table-cell-2">
                          {ag ? (
                            <span className="text-medium-weight-title">{ag.name}</span>
                          ) : (
                            <span className="admin-tickets-unassigned-label">Unassigned</span>
                          )}
                        </td>
                        <td className="admin-tickets-table-cell-3">
                          {cust?.name || t.customerName || 'Customer'}
                        </td>
                        <td className="admin-tickets-table-cell-4">
                          {cust?.phone || t.customerPhone || '—'}
                        </td>
                        <td className="admin-tickets-table-cell-2">
                          <StatusBadge status={t.status} />
                        </td>
                        <td className="admin-tickets-table-cell-4">
                          {t.slaDueAt ? formatDate(t.slaDueAt) : '—'}
                        </td>
                        <td className="admin-tickets-title-table-cell">
                          <div className="admin-tickets-title-text-2">{t.title}</div>
                        </td>
                        <td className="admin-tickets-table-cell-5">
                          {t.department || t.category || 'General'}
                        </td>
                        <td className="admin-tickets-table-cell-4">
                          {docCount > 0 ? (
                            <span className="admin-tickets-doc-count-label-2">
                              <Paperclip className="icon-sm" /> {docCount} file{docCount > 1 ? 's' : ''}
                            </span>
                          ) : (
                            '—'
                          )}
                        </td>
                        <td className="admin-tickets-table-cell-6">
                          {formatDate(t.createdAt)}
                        </td>
                        <td
                          className="admin-tickets-table-cell-7"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <Dropdown
                            align="right"
                            trigger={
                              <button
                                type="button"
                                aria-label={`Actions for ${t.id}`}
                                className="admin-tickets-button"
                              >
                                <MoreVertical className="icon-md" />
                              </button>
                            }
                            items={[
                              {
                                key: 'open',
                                label: 'Open Ticket',
                                icon: <Eye className="icon-sm" />,
                                onClick: () => setActiveTicketId(t.id),
                              },
                              { divider: true },
                              {
                                key: 'delete',
                                label: 'Delete Ticket',
                                icon: <Trash2 className="icon-sm" />,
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
          <div className="admin-tickets-select-bar">
            <div className="row-small-text">
              <button
                type="button"
                onClick={() => setExportColumns(EXPORT_COLUMN_DEFS.map((c) => c.key))}
                className="admin-tickets-export-columns-button"
              >
                Select All
              </button>
              <span className="text-pale">|</span>
              <button
                type="button"
                onClick={() => setExportColumns([])}
                className="admin-tickets-export-columns-button-2"
              >
                Clear
              </button>
            </div>
            <div className="row">
              <Button variant="secondary" onClick={() => setExportModalOpen(false)}>
                Cancel
              </Button>
              <Button leftIcon={<Download className="icon-sm" />} onClick={handleExportCsv}>
                Download CSV
              </Button>
            </div>
          </div>
        }
      >
        <div className="half-grid-medium">
          {EXPORT_COLUMN_DEFS.map((col) => {
            const checked = exportColumns.includes(col.key)
            return (
              <label
                key={col.key}
                className="admin-tickets-label-field-label"
              >
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={() =>
                    setExportColumns((prev) =>
                      checked ? prev.filter((k) => k !== col.key) : [...prev, col.key]
                    )
                  }
                  className="admin-tickets-export-columns-input"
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
        <div className="stack-md">
          <div>
            <label className="field-label">Department</label>
            <select
              value={draftDepartment}
              onChange={(e) => setDraftDepartment(e.target.value)}
              className="admin-tickets-draft-department-select"
            >
              <option value="">Select department</option>
              {ticketDepartments.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
            {ticketDepartments.length === 0 && (
              <p className="admin-tickets-department-data-available-text">
                No department data available in tickets
              </p>
            )}
          </div>

          <div>
            <label className="field-label">Agent</label>
            <select
              value={draftAgent}
              onChange={(e) => setDraftAgent(e.target.value)}
              className="admin-tickets-draft-department-select"
            >
              <option value="">Select agent</option>
              {staffAssignees.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name}
                </option>
              ))}
            </select>
            {staffAssignees.length === 0 && (
              <p className="admin-tickets-department-data-available-text">
                No agent data available in tickets
              </p>
            )}
          </div>

          <div>
            <label className="field-label">Status</label>
            <select
              value={draftStatus}
              onChange={(e) => setDraftStatus(e.target.value)}
              className="admin-tickets-draft-department-select"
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
            <label className="field-label">Priority</label>
            <select
              value={draftPriority}
              onChange={(e) => setDraftPriority(e.target.value)}
              className="admin-tickets-draft-department-select"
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
            <label className="field-label">Date Range</label>
            <div className="half-grid-tight">
              <input
                type="date"
                value={draftStartDate}
                onChange={(e) => setDraftStartDate(e.target.value)}
                aria-label="Start Date"
                className="admin-tickets-start-date-input"
              />
              <input
                type="date"
                value={draftEndDate}
                onChange={(e) => setDraftEndDate(e.target.value)}
                aria-label="End Date"
                className="admin-tickets-start-date-input"
              />
            </div>
          </div>

          <div className="admin-tickets-reset-actions">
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
