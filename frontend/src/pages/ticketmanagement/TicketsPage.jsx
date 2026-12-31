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
import { TicketKanbanBoard } from '@/components/elements/TicketKanbanBoard'
import {
  Button,
  ConfirmDialog,
  Drawer,
  Dropdown,
  Modal,
  PriorityBadge,
  RequirePermission,
  StatusBadge,
} from '@/components/elements'
import {
  PRIORITIES,
  PRIORITY_LABELS,
  STATUS_LABELS,
  TICKET_STATUSES,
} from '@/services/ticketService'
import { hasFeatureEntitlement } from '@/services/entitlementService'
import { isAgentRole, normalizeRole } from '@/utils/domain/permissions'
import { useDispatch, useSelector } from 'react-redux'
import { bulkAssignTickets, bulkUpdateStatus, deleteTicket } from '@/redux/slices/ticketsSlice'
import { addToast } from '@/redux/slices/toastsSlice'
import { formatDate } from '@/utils/helpers/formatters'

const isReopenedTicket = (t) =>
  Boolean(t.reopenedAt) ||
  Number(t.reopenCount) > 0 ||
  t.status === 'reopened' ||
  (Array.isArray(t.history) &&
    t.history.some((h) => String(h.action || h.label || '').toLowerCase().includes('reopen')))

export default function TicketsPage() {
  const dispatch = useDispatch()
  const [searchParams, setSearchParams] = useSearchParams()
  const currentUser = useSelector((s) => s.auth.currentUser)
  const tickets = useSelector((s) => s.tickets.tickets)
  const users = useSelector((s) => s.users.users)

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

  const platform = useSelector((s) => s.platform)
  const kanbanAllowed = hasFeatureEntitlement(platform, currentUser?.companyId, 'Kanban Board')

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
    allCompanyTickets.forEach((t) => {
      const dept = t.department || t.category
      if (dept) set.add(dept)
    })
    return Array.from(set)
  }, [allCompanyTickets])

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
      dispatch(addToast({ title: 'Select columns', message: 'Choose at least one column to export.', type: 'warning' }))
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
    dispatch(addToast({
      title: 'Exported CSV',
      message: `${filteredTickets.length} tickets downloaded (${activeDefs.length} columns).`,
      type: 'success',
    }))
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
      <div className="row between gap-3 wrap">
        <div className="row gap-3">
          <h1 className="page-title">Tickets Lifecycle</h1>
         
        </div>
      </div>

      {/* Clickable Overview Cards */}
      <div className="gap-3-5 grid admin-tickets-grid">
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
                <div className="text-small text-muted medium">{card.label}</div>
                <div className="bold-tabular-strong text-3xl mt-0-5">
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
      <div className="rounded-4-border-80 between gap-3 stack-column bg-surface-shadow admin-tickets-table-view-card">
        <div className="row gap-3 wrap can-shrink">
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

        <div className="row no-shrink-gap-2">
          <select
            aria-label="Ticket View Mode"
            value={viewMode}
            onChange={(e) => setViewMode(e.target.value)}
            className="input input-sm clickable"
          >
            <option value="table">Table View</option>
            <option value="card">Card View</option>
            {kanbanAllowed && <option value="kanban">Kanban View</option>}
          </select>

          <button
            type="button"
            onClick={openFilterDrawer}
            title="Filter Tickets"
            className="inline-row size-9-justify-center clickable rounded-3 hover-bg-primary-dark admin-tickets-open-filter-drawer-button"
          >
            <Filter className="icon-md" />
            {activeFilterCount > 0 && (
              <span className="row icon-md rounded-full text-10px bold admin-tickets-active-filter-count-label">
                {activeFilterCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setExportModalOpen(true)}
            className="btn btn-primary btn-sm"
          >
            <Download className="icon-sm" />
            Export
          </button>

          <RequirePermission permission="ticket.create">
            <button
              type="button"
              onClick={() => setCreateOpen(true)}
              className="btn btn-primary btn-sm"
            >
              <Plus className="icon-sm" />
              New Ticket
            </button>
          </RequirePermission>
        </div>
      </div>

      {/* Bulk Action Bar */}
      {selectedIds.length > 0 && (
        <div className="row between gap-3 wrap bg-primary-50 admin-tickets-ticket-selected-panel">
          <div className="row text-small text-semibold gap-2 admin-tickets-ticket-selected-row">
            <span>{selectedIds.length} ticket(s) selected</span>
            <button
              type="button"
              onClick={() => setSelectedIds([])}
              className="option-idle clickable underline"
            >
              Clear
            </button>
          </div>
          <div className="row wrap-gap-2">
            <select
              aria-label="Bulk status"
              value={bulkStatus}
              onChange={(e) => setBulkStatus(e.target.value)}
              className="text-small bg-surface-title rounded-2 admin-tickets-bulk-status-select"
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
                dispatch(bulkUpdateStatus(selectedIds, bulkStatus, currentUser))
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
              className="text-small bg-surface-title rounded-2 admin-tickets-bulk-status-select"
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
                dispatch(bulkAssignTickets(selectedIds, bulkAssignee, currentUser))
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
          <div className="rounded-4-border-80 bg-surface-shadow text-center admin-tickets-data-card">
            <FileText className="size-8 text-pale mb-2 push-right-mr-auto" />
            <div className="text-body medium text-secondary">No data</div>
          </div>
        ) : (
          <div className="grid-1 gap-4 admin-tickets-grid-2">
            {filteredTickets.map((t) => {
              const cust = getUser(t.customerId)
              const ag = getUser(t.assigneeId)
              const docCount = Array.isArray(t.attachments) ? t.attachments.length : 0
              return (
                <div
                  key={t.id}
                  onClick={() => setActiveTicketId(t.id)}
                  className="stack-sm rounded-4-border-80 p-4 clickable hover-border-primary-300 admin-tickets-active-ticket-id-card"
                >
                  <div className="row-top between gap-2">
                    <div>
                      <span className="text-small text-bold-primary-dark code-text">{t.id}</span>
                      <span className="text-11px text-muted ml-2">
                        {t.department || t.category || 'General'}
                      </span>
                    </div>
                    <div className="row gap-1-5" onClick={(e) => e.stopPropagation()}>
                      <PriorityBadge priority={t.priority} />
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteTicket(t)}
                        aria-label={`Delete ${t.id}`}
                        className="delete-button hover-bg-danger-50 p-1 rounded-2"
                      >
                        <Trash2 className="icon-sm" />
                      </button>
                    </div>
                  </div>
                  <div className="card-title-soft overflow-hidden admin-tickets-title-text">{t.title}</div>
                  <div className="row text-small between text-secondary">
                    <span className="row ellipsis gap-1-5">
                      <User className="icon-sm-faint" />
                      {cust?.name || t.customerName || 'Customer'}
                      {(cust?.phone || t.customerPhone) && (
                        <span className="text-faint">· {cust?.phone || t.customerPhone}</span>
                      )}
                    </span>
                    <StatusBadge status={t.status} />
                  </div>
                  <div className="row text-11px text-muted between pt-2-border-top-light">
                    <span>Assigned: {ag?.name || 'Unassigned'}</span>
                    <span className="row gap-2">
                      {docCount > 0 && (
                        <span className="inline-row text-secondary gap-0-5">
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
            <table className="data-table admin-tickets-ticket-id-table">
              <thead>
                <tr className="text-small-semibold-white askeva-table-head">
                  <th className="data-cell w-10">
                    <input
                      type="checkbox"
                      checked={allSelected}
                      onChange={toggleSelectAll}
                      aria-label="Select all tickets"
                      className="text-primary clickable border-gray-300 rounded-1"
                    />
                  </th>
                  <th className="nowrap admin-tickets-table-heading-2">S.No</th>
                  <th className="nowrap admin-tickets-table-heading-2">Ticket ID</th>
                  <th className="nowrap admin-tickets-table-heading-2">Assigned To</th>
                  <th className="nowrap admin-tickets-table-heading-2">Customer Name</th>
                  <th className="nowrap admin-tickets-table-heading-2">Mobile Number</th>
                  <th className="nowrap admin-tickets-table-heading-2">Status</th>
                  <th className="nowrap admin-tickets-table-heading-2">Due Date</th>
                  <th className="nowrap admin-tickets-table-heading-2">Subject</th>
                  <th className="nowrap admin-tickets-table-heading-2">Department</th>
                  <th className="nowrap admin-tickets-table-heading-2">Document</th>
                  <th className="nowrap admin-tickets-table-heading-2">Created Date</th>
                  <th className="text-right nowrap data-cell">Actions</th>
                </tr>
              </thead>
              <tbody className="divided-list text-small">
                {filteredTickets.length === 0 ? (
                  <tr>
                    <td colSpan={13} className="text-faint text-center pt-12-pb-12">
                      <FileText className="size-8 text-pale mb-2 push-right-mr-auto" />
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
                        className="clickable smooth admin-tickets-active-ticket-id-table-row"
                      >
                        <td className="data-cell-compact" onClick={(e) => e.stopPropagation()}>
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleSelectOne(t.id)}
                            aria-label={`Select ${t.id}`}
                            className="text-primary clickable border-gray-300 rounded-1"
                          />
                        </td>
                        <td className="text-muted medium p-3">{index + 1}</td>
                        <td className="text-bold-primary-dark nowrap code-text p-3">
                          {t.id}
                        </td>
                        <td className="nowrap p-3">
                          {ag ? (
                            <span className="medium text-title">{ag.name}</span>
                          ) : (
                            <span className="text-faint italic">Unassigned</span>
                          )}
                        </td>
                        <td className="nowrap medium text-strong-2 p-3">
                          {cust?.name || t.customerName || 'Customer'}
                        </td>
                        <td className="nowrap text-secondary p-3">
                          {cust?.phone || t.customerPhone || '—'}
                        </td>
                        <td className="nowrap p-3">
                          <StatusBadge status={t.status} />
                        </td>
                        <td className="nowrap text-secondary p-3">
                          {t.slaDueAt ? formatDate(t.slaDueAt) : '—'}
                        </td>
                        <td className="max-w-220px p-3">
                          <div className="clip-medium-strong">{t.title}</div>
                        </td>
                        <td className="nowrap text-body-2 p-3">
                          {t.department || t.category || 'General'}
                        </td>
                        <td className="nowrap text-secondary p-3">
                          {docCount > 0 ? (
                            <span className="inline-row medium gap-1-primary-dark">
                              <Paperclip className="icon-sm" /> {docCount} file{docCount > 1 ? 's' : ''}
                            </span>
                          ) : (
                            '—'
                          )}
                        </td>
                        <td className="text-muted nowrap p-3">
                          {formatDate(t.createdAt)}
                        </td>
                        <td
                          className="text-right nowrap data-cell-compact"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <Dropdown
                            align="right"
                            trigger={
                              <button
                                type="button"
                                aria-label={`Actions for ${t.id}`}
                                className="p-1-5-rounded-2 hover-bg-primary-100 clickable text-primary-dark smooth admin-tickets-button"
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
          <div className="row between full-width gap-2">
            <div className="row text-small gap-2">
              <button
                type="button"
                onClick={() => setExportColumns(EXPORT_COLUMN_DEFS.map((c) => c.key))}
                className="text-primary text-semibold hover-underline clickable"
              >
                Select All
              </button>
              <span className="text-pale">|</span>
              <button
                type="button"
                onClick={() => setExportColumns([])}
                className="text-muted text-semibold hover-underline clickable"
              >
                Clear
              </button>
            </div>
            <div className="row gap-2">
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
        <div className="gap-2-5 grid half-grid-medium">
          {EXPORT_COLUMN_DEFS.map((col) => {
            const checked = exportColumns.includes(col.key)
            return (
              <label
                key={col.key}
                className="row text-small rounded-3-border medium clickable admin-tickets-label-field-label"
              >
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={() =>
                    setExportColumns((prev) =>
                      checked ? prev.filter((k) => k !== col.key) : [...prev, col.key]
                    )
                  }
                  className="text-primary border-gray-300 rounded-1"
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
            <label className="text-small block text-semibold mb-1-5-body">Department</label>
            <select
              value={draftDepartment}
              onChange={(e) => setDraftDepartment(e.target.value)}
              className="input full-width"
            >
              <option value="">Select department</option>
              {ticketDepartments.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
            {ticketDepartments.length === 0 && (
              <p className="text-11px required-mark mt-1">
                No department data available in tickets
              </p>
            )}
          </div>

          <div>
            <label className="text-small block text-semibold mb-1-5-body">Agent</label>
            <select
              value={draftAgent}
              onChange={(e) => setDraftAgent(e.target.value)}
              className="input full-width"
            >
              <option value="">Select agent</option>
              {staffAssignees.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name}
                </option>
              ))}
            </select>
            {staffAssignees.length === 0 && (
              <p className="text-11px required-mark mt-1">
                No agent data available in tickets
              </p>
            )}
          </div>

          <div>
            <label className="text-small block text-semibold mb-1-5-body">Status</label>
            <select
              value={draftStatus}
              onChange={(e) => setDraftStatus(e.target.value)}
              className="input full-width"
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
            <label className="text-small block text-semibold mb-1-5-body">Priority</label>
            <select
              value={draftPriority}
              onChange={(e) => setDraftPriority(e.target.value)}
              className="input full-width"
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
            <label className="text-small block text-semibold mb-1-5-body">Date Range</label>
            <div className="half-grid-tight">
              <input
                type="date"
                value={draftStartDate}
                onChange={(e) => setDraftStartDate(e.target.value)}
                aria-label="Start Date"
                className="input"
              />
              <input
                type="date"
                value={draftEndDate}
                onChange={(e) => setDraftEndDate(e.target.value)}
                aria-label="End Date"
                className="input"
              />
            </div>
          </div>

          <div className="row justify-end pt-4 gap-2 border-top-light">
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
            dispatch(deleteTicket(confirmDeleteTicket.id))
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
