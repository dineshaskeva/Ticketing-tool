import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Download, Eye, Globe, Kanban, List, Mail, MessageCircle, MoreVertical, Phone, Plus, Trash2 } from 'lucide-react'
import { CreateTicketModal } from '@/components/tickets/CreateTicketModal'
import { TicketDrawer } from '@/components/tickets/TicketDrawer'
import { TicketKanbanBoard } from '@/components/tickets/TicketKanbanBoard'
import {
  Avatar,
  Button,
  ConfirmDialog,
  DataTable,
  Dropdown,
  PriorityBadge,
  RequirePermission,
  Select,
  SLARing,
  StatusBadge,
} from '@/components/ui'
import {
  PRIORITIES,
  PRIORITY_LABELS,
  SOURCES,
  SOURCE_LABELS,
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
import { formatRelativeTime } from '@/utils/formatters'
import { getSlaStatus } from '@/utils/sla'

const SOURCE_ICON = {
  web: Globe,
  phone: Phone,
  whatsapp: MessageCircle,
  email: Mail,
}

export default function AdminTicketsPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const currentUser = useAuthStore((s) => s.currentUser)
  const tickets = useTicketStore((s) => s.tickets)
  const deleteTicket = useTicketStore((s) => s.deleteTicket)
  const users = useUserStore((s) => s.users)
  const getCompanySettings = useFinanceStore((s) => s.getCompanySettings)
  const addToast = useToastStore((s) => s.addToast)

  const [loading, setLoading] = useState(true)
  const [statusFilter, setStatusFilter] = useState('')
  const [departmentFilter, setDepartmentFilter] = useState('')
  const [priorityFilter, setPriorityFilter] = useState('')
  const [assigneeFilter, setAssigneeFilter] = useState('')
  const [sourceFilter, setSourceFilter] = useState('')
  const [dateRange, setDateRange] = useState('all')
  const [viewMode, setViewMode] = useState('list')
  const [createOpen, setCreateOpen] = useState(false)
  const [confirmDeleteTicket, setConfirmDeleteTicket] = useState(null)
  const [activeTicketId, setActiveTicketId] = useState(() => searchParams.get('ticket'))

  const departments = useMemo(() => {
    const s = getCompanySettings?.(currentUser?.companyId)
    return Array.isArray(s?.departments) && s.departments.length > 0
      ? s.departments
      : ['OH', 'OP', 'Bug', 'Query', 'Feature Request', 'Billing']
  }, [getCompanySettings, currentUser?.companyId])

  const allCompanyTickets = useMemo(
    () => tickets.filter((t) => t.companyId === currentUser?.companyId),
    [tickets, currentUser?.companyId]
  )

  useEffect(() => {
    const timer = setTimeout(() => setLoading(false), 400)
    return () => clearTimeout(timer)
  }, [])

  useEffect(() => {
    const qTicket = searchParams.get('ticket')
    if (qTicket) setActiveTicketId(qTicket)
  }, [searchParams])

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

  const formatWorkingHours = (t) => {
    const loggedMins = Array.isArray(t.timeEntries)
      ? t.timeEntries.reduce((sum, entry) => sum + (Number(entry.minutes) || 0), 0)
      : 0
    let activeMins = 0
    if (t.status === 'in_progress') {
      const refIso = t.startedAt || t.updatedAt || t.createdAt
      if (refIso) {
        const diffMs = Math.max(0, Date.now() - new Date(refIso).getTime())
        activeMins = Math.floor(diffMs / 60000)
      }
    }
    const totalMins = loggedMins + activeMins
    const hrs = Math.floor(totalMins / 60)
    const mins = totalMins % 60
    return `${hrs}h ${String(mins).padStart(2, '0')}m`
  }

  const getUser = (id) => companyUsers.find((u) => u.id === id) || null

  const companyTickets = useMemo(() => {
    const now = Date.now()
    const cutoffMap = {
      '24h': now - 24 * 3600 * 1000,
      '7d': now - 7 * 24 * 3600 * 1000,
      '30d': now - 30 * 24 * 3600 * 1000,
    }
    const cutoff = cutoffMap[dateRange] || 0

    return tickets.filter((t) => {
      if (t.companyId !== currentUser?.companyId) return false
      if (statusFilter === 'pending') {
        if (!['new', 'assigned', 'in_progress', 'on_hold'].includes(t.status)) return false
      } else if (statusFilter && t.status !== statusFilter) {
        return false
      }
      if (departmentFilter && (t.department || t.category) !== departmentFilter) return false
      if (priorityFilter && t.priority !== priorityFilter) return false
      if (assigneeFilter === 'unassigned' && t.assigneeId) return false
      if (assigneeFilter && assigneeFilter !== 'unassigned' && t.assigneeId !== assigneeFilter)
        return false
      if (sourceFilter && t.source !== sourceFilter) return false
      if (cutoff && new Date(t.createdAt).getTime() < cutoff) return false
      return true
    })
  }, [
    tickets,
    currentUser?.companyId,
    statusFilter,
    departmentFilter,
    priorityFilter,
    assigneeFilter,
    sourceFilter,
    dateRange,
  ])

  const handleExportCsv = () => {
    const header = ['ID', 'Subject', 'Department', 'Priority', 'Status', 'Source', 'Created']
    const rows = companyTickets.map((t) => [
      t.id,
      `"${(t.title || '').replace(/"/g, '""')}"`,
      t.department || t.category || '',
      t.priority,
      t.status,
      t.source,
      t.createdAt,
    ])
    const csv = [header.join(','), ...rows.map((r) => r.join(','))].join('\n')
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'askeva-tickets.csv'
    a.click()
    URL.revokeObjectURL(url)
    addToast({ title: 'Exported CSV', message: `${companyTickets.length} tickets downloaded.`, type: 'success' })
  }

  const closeDrawer = () => {
    setActiveTicketId(null)
    if (searchParams.has('ticket')) {
      searchParams.delete('ticket')
      setSearchParams(searchParams, { replace: true })
    }
  }

  return (
    <div className="space-y-5">
      {/* Header (Business Owner Tickets reference) */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <div className="text-xs text-slate-500 mb-1">
            Business <span className="mx-1.5 text-slate-300">/</span>{' '}
            <span className="text-slate-800 font-medium">Tickets</span>
          </div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Tickets</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Support tickets, SLA tracking, and resolutions
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="inline-flex items-center rounded-xl bg-white border border-slate-200 p-1">
            <button
              type="button"
              onClick={() => setViewMode('list')}
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                viewMode === 'list'
                  ? 'bg-brand-600 text-white'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <List className="w-3.5 h-3.5" /> List
            </button>
            {hasFeatureEntitlement(currentUser?.companyId, 'Kanban Board') && (
              <button
                type="button"
                onClick={() => setViewMode('kanban')}
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                  viewMode === 'kanban'
                    ? 'bg-brand-600 text-white'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Kanban className="w-3.5 h-3.5" /> Kanban
              </button>
            )}
          </div>

          <Button
            variant="secondary"
            leftIcon={<Download className="w-4 h-4" />}
            onClick={handleExportCsv}
          >
            Export CSV
          </Button>

          <RequirePermission permission="ticket.create">
            <Button leftIcon={<Plus className="w-4 h-4" />} onClick={() => setCreateOpen(true)}>
              Create Ticket
            </Button>
          </RequirePermission>
        </div>
      </div>

      {/* Horizontal Ticket Lifecycle Tabs */}
      <div className="flex items-center gap-5 overflow-x-auto border-b border-slate-200">
        {[
          { key: '', label: `All Tickets (${allCompanyTickets.length})` },
          {
            key: 'pending',
            label: `Pending Tickets (${
              allCompanyTickets.filter((t) =>
                ['new', 'assigned', 'in_progress', 'on_hold'].includes(t.status)
              ).length
            })`,
          },
          {
            key: 'resolved',
            label: `Review (${allCompanyTickets.filter((t) => t.status === 'resolved').length})`,
          },
          {
            key: 'closed',
            label: `Complete (${allCompanyTickets.filter((t) => t.status === 'closed').length})`,
          },
        ].map((tab) => {
          const active = statusFilter === tab.key
          return (
            <button
              key={tab.key || 'all'}
              type="button"
              onClick={() => setStatusFilter(tab.key)}
              className={`pb-2.5 text-sm font-semibold whitespace-nowrap border-b-2 transition-colors cursor-pointer ${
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

      {viewMode === 'kanban' && hasFeatureEntitlement(currentUser?.companyId, 'Kanban Board') ? (
        <TicketKanbanBoard
          onSelectTicket={setActiveTicketId}
          onCreateTicket={() => setCreateOpen(true)}
        />
      ) : (
        <DataTable
        loading={loading}
        data={companyTickets}
        searchKeys={['id', 'title', 'category']}
        searchPlaceholder="Search #ASK-ID or title..."
        onRowClick={(t) => setActiveTicketId(t.id)}
        getRowTone={(t) => {
          if (['resolved', 'closed'].includes(t.status)) return 'done'
          const { riskLevel } = getSlaStatus(t)
          if (riskLevel === 'breached' || riskLevel === 'critical') return 'danger'
          return null
        }}
        columns={[
          {
            key: 'id',
            label: 'TICKET ID',
            sortable: true,
            render: (t) => (
              <div>
                <div className="font-mono text-xs font-bold text-brand-700">{t.id}</div>
                <div className="text-[11px] text-slate-500">
                  {t.department || t.category || 'General'} · {SOURCE_LABELS[t.source] || t.source}
                </div>
              </div>
            ),
          },
          {
            key: 'title',
            label: 'TICKET',
            sortable: true,
            render: (t) => (
              <div className="max-w-[240px]">
                <div className="text-xs font-semibold text-slate-900 truncate">{t.title}</div>
                <div className="text-[11px] text-slate-500">{formatRelativeTime(t.createdAt)}</div>
              </div>
            ),
          },
          {
            key: 'customerId',
            label: 'CUSTOMER',
            render: (t) => {
              const cust = getUser(t.customerId)
              const displayName = cust?.name || t.customerName || 'Customer'
              const contactSub = cust?.phone || cust?.email || ''
              return (
                <div>
                  <div className="text-xs font-medium text-slate-900 truncate max-w-[150px]">
                    {displayName}
                  </div>
                  {contactSub && (
                    <div className="text-[11px] text-slate-500 truncate max-w-[150px]">
                      {contactSub}
                    </div>
                  )}
                </div>
              )
            },
          },
          {
            key: 'assigneeId',
            label: 'ASSIGNED (L1 / L2)',
            render: (t) => {
              const ag = getUser(t.assigneeId)
              if (!ag) {
                return <span className="text-xs text-slate-400 italic">Unassigned</span>
              }
              const role = normalizeRole(ag.role, ag.tier)
              const tierLabel =
                role === 'L1_AGENT' || ag.tier === 'L1'
                  ? 'L1'
                  : role === 'L2_AGENT' || ag.tier === 'L2'
                  ? 'L2'
                  : role === 'MANAGER'
                  ? 'Manager'
                  : ''
              return (
                <div className="flex items-center gap-1.5">
                  <span className="text-xs font-medium text-slate-800">{ag.name}</span>
                  {tierLabel && (
                    <span className="px-1.5 py-0.5 rounded bg-brand-50 text-brand-700 border border-brand-200/70 text-[10px] font-bold">
                      {tierLabel}
                    </span>
                  )}
                </div>
              )
            },
          },
          {
            key: 'status',
            label: 'STATUS',
            sortable: true,
            render: (t) => <StatusBadge status={t.status} />,
          },
          {
            key: 'workingHours',
            label: 'WORKING HOURS',
            render: (t) => (
              <span className="font-mono text-xs font-medium text-slate-700">
                {formatWorkingHours(t)}
              </span>
            ),
          },
          {
            key: 'priority',
            label: 'PRIORITY',
            sortable: true,
            render: (t) => <PriorityBadge priority={t.priority} />,
          },
          {
            key: 'actions',
            label: 'ACTION',
            render: (t) => (
              <div className="flex items-center justify-end" onClick={(e) => e.stopPropagation()}>
                <Dropdown
                  align="right"
                  trigger={
                    <button
                      type="button"
                      aria-label={`Actions for ${t.id}`}
                      title="Actions"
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
              </div>
            ),
          },
        ]}
        />
      )}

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
