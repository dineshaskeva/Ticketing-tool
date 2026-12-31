import { useEffect, useMemo, useState } from 'react'
import { Eye, Flame, Kanban, List, MoreVertical, Plus, ShieldAlert, Sparkles, Ticket, Trash2 } from 'lucide-react'
import { CreateTicketModal } from '@/components/modals/CreateTicketModal'
import { TicketDrawer } from '@/components/modals/TicketDrawer'
import { TicketKanbanBoard } from '@/components/tickets/TicketKanbanBoard'
import {
  Avatar,
  Badge,
  Button,
  ConfirmDialog,
  DataTable,
  Dropdown,
  Modal,
  PriorityBadge,
  RequirePermission,
  Select,
  SLARing,
  StarRating,
  StatusBadge,
  Tabs,
} from '@/components/ui'
import { hasFeatureEntitlement } from '@/services/entitlementService'
import { getAllowedNextStatuses, STATUS_LABELS, ticketService } from '@/services/ticketService'
import { useAuthStore } from '@/store/authStore'
import { useTicketStore } from '@/store/ticketStore'
import { useUserStore } from '@/store/userStore'
import { cn } from '@/utils/helpers/cn'
import { formatDate, formatDateTime } from '@/utils/helpers/formatters'
import { getSlaStatus } from '@/utils/domain/sla'

export default function TicketQueuePage() {
  const currentUser = useAuthStore((s) => s.currentUser)
  const tickets = useTicketStore((s) => s.tickets)
  const spamIds = useTicketStore((s) => s.spamIds)
  const assignTicket = useTicketStore((s) => s.assignTicket)
  const moveTicket = useTicketStore((s) => s.moveTicket)
  const autoAssignSelected = useTicketStore((s) => s.autoAssignSelected)
  const toggleSpam = useTicketStore((s) => s.toggleSpam)
  const setBulkSpam = useTicketStore((s) => s.setBulkSpam)
  const deleteTicket = useTicketStore((s) => s.deleteTicket)
  const users = useUserStore((s) => s.users)

  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState('all')
  const [workMode, setWorkMode] = useState('list') // list | kanban | priority
  const [selectedIds, setSelectedIds] = useState([])
  const [drawerTicketId, setDrawerTicketId] = useState(null)
  const [peekTicket, setPeekTicket] = useState(null)
  const [confirmDeleteTicket, setConfirmDeleteTicket] = useState(null)
  const [createOpen, setCreateOpen] = useState(false)

  useEffect(() => {
    const timer = setTimeout(() => setLoading(false), 400)
    return () => clearTimeout(timer)
  }, [])

  const companyTickets = useMemo(
    () => tickets.filter((t) => t.companyId === currentUser?.companyId),
    [tickets, currentUser?.companyId]
  )

  const allNonSpamTickets = useMemo(
    () => companyTickets.filter((t) => !spamIds.includes(t.id)),
    [companyTickets, spamIds]
  )

  const openTickets = useMemo(
    () =>
      allNonSpamTickets.filter((t) =>
        ['new', 'assigned', 'in_progress', 'on_hold'].includes(t.status)
      ),
    [allNonSpamTickets]
  )

  const pendingTickets = useMemo(
    () => allNonSpamTickets.filter((t) => ['assigned', 'in_progress'].includes(t.status)),
    [allNonSpamTickets]
  )

  const holdTickets = useMemo(
    () => allNonSpamTickets.filter((t) => t.status === 'on_hold'),
    [allNonSpamTickets]
  )

  const spamTickets = useMemo(
    () => companyTickets.filter((t) => spamIds.includes(t.id)),
    [companyTickets, spamIds]
  )

  const reviewTickets = useMemo(
    () => allNonSpamTickets.filter((t) => t.status === 'resolved'),
    [allNonSpamTickets]
  )

  const closedTickets = useMemo(
    () => allNonSpamTickets.filter((t) => t.status === 'closed'),
    [allNonSpamTickets]
  )

  const displayedTickets = useMemo(() => {
    let list =
      activeTab === 'all'
        ? allNonSpamTickets
        : activeTab === 'open'
        ? openTickets
        : activeTab === 'pending'
        ? pendingTickets
        : activeTab === 'hold'
        ? holdTickets
        : activeTab === 'spam'
        ? spamTickets
        : activeTab === 'review'
        ? reviewTickets
        : closedTickets

    if (workMode === 'priority') {
      const rank = { high: 0, medium: 1, low: 2 }
      list = [...list].sort((a, b) => (rank[a.priority] ?? 3) - (rank[b.priority] ?? 3))
    }

    return list.map((t, index) => {
      const cust = users.find((u) => u.id === t.customerId)
      return { ...t, sno: index + 1, customerName: cust?.name || '' }
    })
  }, [
    activeTab,
    workMode,
    allNonSpamTickets,
    openTickets,
    pendingTickets,
    holdTickets,
    spamTickets,
    reviewTickets,
    closedTickets,
    users,
  ])

  const agentLoads = useMemo(
    () =>
      currentUser
        ? ticketService.getAgentLoads(users, tickets, currentUser.companyId)
        : [],
    [users, tickets, currentUser]
  )

  const getCustomer = (id) => users.find((u) => u.id === id) || null

  const handleBulkAutoAssign = () => {
    if (!selectedIds.length || !currentUser) return
    autoAssignSelected(selectedIds, currentUser.companyId, currentUser)
    setSelectedIds([])
  }

  return (
    <div className="stack-lg">
      {/* Header matching AskEva Tickets Management */}
      <div className="page-header-center">
        <div className="wrap-row-lg">
          <h1 className="page-title-ink">Tickets Management</h1>
          <span className="dot-separator-wide">|</span>
          <div className="meta-row">
            <span className="ticket-queue-home-label">Home</span>
            <span>&gt;</span>
            <span className="text-semibold-primary-dark">Tickets Management</span>
          </div>
        </div>

        <div className="wrap-row">
          {activeTab === 'spam' ? (
            <Button
              size="sm"
              variant="secondary"
              disabled={selectedIds.length === 0}
              onClick={() => {
                setBulkSpam(selectedIds, false)
                setSelectedIds([])
              }}
            >
              Unspam Selected ({selectedIds.length})
            </Button>
          ) : (
            selectedIds.length > 0 && (
              <>
                <Button
                  size="sm"
                  variant="secondary"
                  leftIcon={<Sparkles className="icon-md-primary" />}
                  onClick={handleBulkAutoAssign}
                >
                  Auto-assign ({selectedIds.length})
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  className="danger-action"
                  onClick={() => {
                    setBulkSpam(selectedIds, true)
                    setSelectedIds([])
                  }}
                >
                  Mark Spam ({selectedIds.length})
                </Button>
              </>
            )
          )}
          <RequirePermission permission="ticket.create">
            <Button leftIcon={<Plus className="icon-md" />} onClick={() => setCreateOpen(true)}>
              Create Ticket
            </Button>
          </RequirePermission>
        </div>
      </div>

      {/* Tabs + Work Mode Switcher */}
      <div className="ticket-queue-column">
        <Tabs
          activeTab={activeTab}
          onChange={(key) => {
            setActiveTab(key)
            setSelectedIds([])
          }}
          tabs={[
            { key: 'all', label: `All Tickets (${allNonSpamTickets.length})` },
            { key: 'open', label: `Open Tickets (${openTickets.length})` },
            { key: 'pending', label: `Pending Tickets (${pendingTickets.length})` },
            { key: 'hold', label: `Hold Tickets (${holdTickets.length})` },
            { key: 'spam', label: `Spam (${spamTickets.length})` },
            { key: 'review', label: `Review Tickets (${reviewTickets.length})` },
            { key: 'closed', label: `Close Tickets (${closedTickets.length})` },
          ]}
        />

        <div className="ticket-queue-card">
          {[
            { key: 'list', label: 'List', icon: List },
            ...(hasFeatureEntitlement(currentUser?.companyId, 'Kanban Board')
              ? [{ key: 'kanban', label: 'Kanban', icon: Kanban }]
              : []),
            { key: 'priority', label: 'Priority', icon: Flame },
          ].map((m) => {
            const Icon = m.icon
            const active = workMode === m.key
            return (
              <button
                key={m.key}
                type="button"
                onClick={() => setWorkMode(m.key)}
                className={cn(
                  'ticket-queue-work-mode-button',
                  active
                    ? 'ticket-queue-work-mode-button-active'
                    : 'ticket-queue-work-mode-button-inactive'
                )}
              >
                <Icon className="icon-sm" />
                <span>{m.label}</span>
              </button>
            )
          })}
        </div>
      </div>

      {workMode === 'kanban' &&
      hasFeatureEntitlement(currentUser?.companyId, 'Kanban Board') ? (
        <TicketKanbanBoard
          onSelectTicket={(id) => setDrawerTicketId(id)}
          onCreateTicket={() => setCreateOpen(true)}
        />
      ) : (
        <DataTable
          loading={loading}
          data={displayedTickets}
          selectable
          selectedIds={selectedIds}
          onSelectionChange={setSelectedIds}
          searchKeys={['id', 'title', 'category', 'customerName']}
          searchPlaceholder="Search tickets by #ASK-ID, title, or customer..."
          onRowClick={(t) => setDrawerTicketId(t.id)}
          getRowTone={(t) => {
            if (['resolved', 'closed'].includes(t.status)) return 'done'
            const { riskLevel } = getSlaStatus(t)
            if (riskLevel === 'breached' || riskLevel === 'critical') return 'danger'
            return null
          }}
          emptyTitle="No data"
          emptyDescription="No tickets match this tab right now."
          columns={[
            {
              key: 'sno',
              label: 'S.No',
              className: 'ticket-queue-sno-name',
            },
            {
              key: 'id',
              label: 'Ticket ID',
              sortable: true,
              render: (t) => (
                <div className="ticket-queue-id-stack">
                  <div className="row-sm">
                    <span className="ticket-queue-id-label">{t.id}</span>
                    <PriorityBadge priority={t.priority} />
                  </div>
                  <div className="ticket-queue-title-text">{t.title}</div>
                </div>
              ),
            },
            ...(activeTab !== 'open'
              ? [
                  {
                    key: 'assigneeId',
                    label: 'Assigned To',
                    render: (t) => (
                      <div onClick={(e) => e.stopPropagation()} className="ticket-queue-block">
                        <Select
                          className="ticket-queue-unassigned-select"
                          value={t.assigneeId || ''}
                          placeholder="Unassigned"
                          onChange={(e) => {
                            if (e.target.value) {
                              assignTicket(t.id, e.target.value, currentUser)
                              setSelectedIds((prev) => prev.filter((id) => id !== t.id))
                            }
                          }}
                          options={agentLoads.map(({ agent, openCount }) => ({
                            value: agent.id,
                            label: `${agent.name} (${openCount} open)`,
                          }))}
                        />
                      </div>
                    ),
                  },
                ]
              : []),
            {
              key: 'customerId',
              label: 'Customer Name',
              render: (t) => {
                const c = getCustomer(t.customerId)
                const displayName = c?.name || t.customerName || 'Customer'
                return (
                  <div className="row">
                    <Avatar name={displayName} size="xs" />
                    <span className="ticket-queue-display-name-label">
                      {displayName}
                    </span>
                  </div>
                )
              },
            },
            {
              key: 'mobile',
              label: 'Mobile Number',
              render: (t) => {
                const c = getCustomer(t.customerId)
                return (
                  <span className="ticket-queue-label">
                    {c?.phone || t.customerPhone || '—'}
                  </span>
                )
              },
            },
            ...(activeTab !== 'open'
              ? [
                  {
                    key: 'status',
                    label: 'Status',
                    sortable: true,
                    render: (t) => {
                      const allowed = currentUser
                        ? getAllowedNextStatuses(currentUser.role, t.status)
                        : []
                      if (allowed.length === 0) return <StatusBadge status={t.status} />
                      return (
                        <div onClick={(e) => e.stopPropagation()} className="ticket-queue-block-2">
                          <Select
                            className="ticket-queue-unassigned-select"
                            value={t.status}
                            onChange={(e) => {
                              if (e.target.value && e.target.value !== t.status) {
                                moveTicket(t.id, e.target.value, currentUser)
                              }
                            }}
                            options={[
                              { value: t.status, label: STATUS_LABELS[t.status] || t.status },
                              ...allowed.map((s) => ({
                                value: s,
                                label: `→ ${STATUS_LABELS[s] || s}`,
                              })),
                            ]}
                          />
                        </div>
                      )
                    },
                  },
                ]
              : []),
            {
              key: 'slaDeadline',
              label: 'Due Date',
              sortable: true,
              render: (t) => (
                <div className="ticket-queue-row">
                  <SLARing ticket={t} size="sm" />
                  <span className="text-small-secondary">{formatDateTime(t.slaDeadline)}</span>
                </div>
              ),
            },
            {
              key: 'actions',
              label: 'Actions',
              render: (t) => {
                const isSpam = spamIds.includes(t.id)
                return (
                  <div className="align-end-center" onClick={(e) => e.stopPropagation()}>
                    <Dropdown
                      align="right"
                      trigger={
                        <button
                          type="button"
                          aria-label={`Actions for ${t.id}`}
                          title="Actions"
                          className="icon-button-smooth"
                        >
                          <MoreVertical className="icon-md" />
                        </button>
                      }
                      items={[
                        {
                          key: 'open',
                          label: 'Open Ticket',
                          icon: <Ticket className="icon-sm" />,
                          onClick: () => setDrawerTicketId(t.id),
                        },
                        {
                          key: 'peek',
                          label: 'Ticket Peek',
                          icon: <Eye className="icon-sm" />,
                          onClick: () => setPeekTicket(t),
                        },
                        {
                          key: 'spam',
                          label: isSpam ? 'Restore from Spam' : 'Mark as Spam',
                          icon: <ShieldAlert className="icon-sm" />,
                          onClick: () => toggleSpam(t.id),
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
                  </div>
                )
              },
            },
          ]}
        />
      )}

      {/* Ticket Peek Modal */}
      <Modal
        open={Boolean(peekTicket)}
        onClose={() => setPeekTicket(null)}
        title={peekTicket ? `${peekTicket.id} — Ticket Peek` : 'Ticket Peek'}
        size="md"
        footer={
          peekTicket && (
            <>
              <Button variant="secondary" onClick={() => setPeekTicket(null)}>
                Close
              </Button>
              <Button
                onClick={() => {
                  const id = peekTicket.id
                  setPeekTicket(null)
                  setDrawerTicketId(id)
                }}
              >
                Open Full Detail
              </Button>
            </>
          )
        }
      >
        {peekTicket && (
          <div className="stack-sm">
            <div className="wrap-row">
              <StatusBadge status={peekTicket.status} />
              <PriorityBadge priority={peekTicket.priority} />
              {peekTicket.escalated && <Badge tone="rose">Escalated</Badge>}
              <SLARing ticket={peekTicket} size="sm" showLabel />
            </div>
            <h4 className="card-title-ink">{peekTicket.title}</h4>
            <p className="ticket-queue-description-text">
              {peekTicket.description}
            </p>
          </div>
        )}
      </Modal>

      <CreateTicketModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        onSuccess={(created) => {
          setCreateOpen(false)
          setDrawerTicketId(created.id)
        }}
      />

      <TicketDrawer
        ticketId={drawerTicketId}
        open={Boolean(drawerTicketId)}
        onClose={() => setDrawerTicketId(null)}
      />

      <ConfirmDialog
        open={Boolean(confirmDeleteTicket)}
        onClose={() => setConfirmDeleteTicket(null)}
        onConfirm={() => {
          if (confirmDeleteTicket) {
            deleteTicket(confirmDeleteTicket.id)
            if (drawerTicketId === confirmDeleteTicket.id) setDrawerTicketId(null)
          }
          setConfirmDeleteTicket(null)
        }}
        variant="danger"
        title={`Delete ${confirmDeleteTicket?.id}?`}
        description="Permanently deletes this ticket and all associated messages and audit logs."
        confirmLabel="Delete Ticket"
      />
    </div>
  )
}
