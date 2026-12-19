import { useEffect, useMemo, useState } from 'react'
import { Eye, Plus, ShieldAlert, Sparkles, Star } from 'lucide-react'
import { TicketDrawer } from '@/components/tickets/TicketDrawer'
import { TicketForm } from '@/components/tickets/TicketForm'
import {
  Avatar,
  Button,
  DataTable,
  Drawer,
  PriorityBadge,
  RequirePermission,
  Select,
  SLARing,
  StarRating,
  StatusBadge,
  Tabs,
} from '@/components/ui'
import { ticketService } from '@/services/ticketService'
import { useAuthStore } from '@/store/authStore'
import { useTicketStore } from '@/store/ticketStore'
import { useUserStore } from '@/store/userStore'
import { cn } from '@/utils/cn'
import { formatDate, formatDateTime } from '@/utils/formatters'
import { getSlaStatus } from '@/utils/sla'

export default function TicketQueuePage() {
  const currentUser = useAuthStore((s) => s.currentUser)
  const tickets = useTicketStore((s) => s.tickets)
  const starredIds = useTicketStore((s) => s.starredIds)
  const spamIds = useTicketStore((s) => s.spamIds)
  const assignTicket = useTicketStore((s) => s.assignTicket)
  const autoAssignSelected = useTicketStore((s) => s.autoAssignSelected)
  const toggleStar = useTicketStore((s) => s.toggleStar)
  const toggleSpam = useTicketStore((s) => s.toggleSpam)
  const setBulkSpam = useTicketStore((s) => s.setBulkSpam)
  const users = useUserStore((s) => s.users)

  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState('open')
  const [selectedIds, setSelectedIds] = useState([])
  const [drawerTicketId, setDrawerTicketId] = useState(null)
  const [createOpen, setCreateOpen] = useState(false)

  useEffect(() => {
    const timer = setTimeout(() => setLoading(false), 400)
    return () => clearTimeout(timer)
  }, [])

  const companyTickets = useMemo(
    () => tickets.filter((t) => t.companyId === currentUser?.companyId),
    [tickets, currentUser?.companyId]
  )

  const openTickets = useMemo(
    () =>
      companyTickets.filter(
        (t) =>
          !spamIds.includes(t.id) &&
          !['resolved', 'closed'].includes(t.status)
      ),
    [companyTickets, spamIds]
  )

  const allNonSpamTickets = useMemo(
    () => companyTickets.filter((t) => !spamIds.includes(t.id)),
    [companyTickets, spamIds]
  )

  const starredTickets = useMemo(
    () => companyTickets.filter((t) => starredIds.includes(t.id) && !spamIds.includes(t.id)),
    [companyTickets, starredIds, spamIds]
  )

  const spamTickets = useMemo(
    () => companyTickets.filter((t) => spamIds.includes(t.id)),
    [companyTickets, spamIds]
  )

  const feedbackTickets = useMemo(
    () => companyTickets.filter((t) => Boolean(t.rating)),
    [companyTickets]
  )

  const displayedTickets = useMemo(() => {
    const list =
      activeTab === 'open'
        ? openTickets
        : activeTab === 'all'
        ? allNonSpamTickets
        : activeTab === 'starred'
        ? starredTickets
        : activeTab === 'spam'
        ? spamTickets
        : feedbackTickets
    return list.map((t, index) => ({ ...t, sno: index + 1 }))
  }, [activeTab, openTickets, allNonSpamTickets, starredTickets, spamTickets, feedbackTickets])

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
    <div className="space-y-5">
      {/* Header matching AskEva Tickets Management */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-xl font-semibold text-ink-900">Tickets Management</h1>
          <span className="text-slate-300 hidden sm:inline">|</span>
          <div className="text-xs text-slate-500 flex items-center gap-1.5">
            <span className="text-brand-600 font-medium">Home</span>
            <span>&gt;</span>
            <span className="text-brand-700 font-semibold">Tickets Management</span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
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
                  leftIcon={<Sparkles className="w-4 h-4 text-brand-600" />}
                  onClick={handleBulkAutoAssign}
                >
                  Auto-assign ({selectedIds.length})
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  className="text-rose-600 hover:bg-rose-50"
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
            <Button leftIcon={<Plus className="w-4 h-4" />} onClick={() => setCreateOpen(true)}>
              Create Ticket
            </Button>
          </RequirePermission>
        </div>
      </div>

      {/* Tabs matching Open Tickets / All Tickets / Starred / Spam / Feedbacks */}
      <Tabs
        activeTab={activeTab}
        onChange={(key) => {
          setActiveTab(key)
          setSelectedIds([])
        }}
        tabs={[
          { key: 'open', label: `Open Tickets (${openTickets.length})` },
          { key: 'all', label: `All Tickets (${allNonSpamTickets.length})` },
          { key: 'starred', label: `Starred (${starredTickets.length})` },
          { key: 'spam', label: `Spam (${spamTickets.length})` },
          { key: 'feedbacks', label: 'Feedbacks' },
        ]}
      />

      {activeTab === 'feedbacks' ? (
        <DataTable
          loading={loading}
          data={displayedTickets}
          searchKeys={['id', 'title', 'feedbackComment']}
          searchPlaceholder="Search rated tickets or comments..."
          onRowClick={(t) => setDrawerTicketId(t.id)}
          emptyTitle="No customer feedbacks yet"
          emptyDescription="Ratings submitted by customers after ticket resolution will appear here."
          columns={[
            { key: 'sno', label: 'S.No', className: 'w-14 text-xs text-slate-500' },
            {
              key: 'id',
              label: 'Ticket ID',
              sortable: true,
              render: (t) => (
                <span className="font-mono text-xs font-semibold text-brand-700">{t.id}</span>
              ),
            },
            {
              key: 'customerId',
              label: 'Customer Name',
              render: (t) => {
                const c = getCustomer(t.customerId)
                return <span className="text-sm font-medium text-ink-900">{c?.name || 'Customer'}</span>
              },
            },
            {
              key: 'title',
              label: 'Subject',
              className: 'max-w-[240px] truncate text-slate-700',
            },
            {
              key: 'rating',
              label: 'Rating',
              sortable: true,
              render: (t) => (
                <div className="flex items-center gap-2">
                  <StarRating value={t.rating} readOnly size="sm" />
                  <span className="text-xs font-semibold text-slate-700">{t.rating}/5</span>
                </div>
              ),
            },
            {
              key: 'feedbackComment',
              label: 'Feedback',
              className: 'max-w-xs truncate text-xs text-slate-600',
              render: (t) => t.feedbackComment || <span className="text-slate-400">No comment</span>,
            },
            {
              key: 'updatedAt',
              label: 'Date',
              render: (t) => <span className="text-xs text-slate-500">{formatDate(t.updatedAt)}</span>,
            },
          ]}
        />
      ) : (
        <DataTable
          loading={loading}
          data={displayedTickets}
          selectable
          selectedIds={selectedIds}
          onSelectionChange={setSelectedIds}
          searchKeys={['id', 'title', 'category']}
          searchPlaceholder="Search tickets by #ASK-ID or title..."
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
              className: 'w-14 text-xs font-medium text-slate-500 tabular-nums',
            },
            {
              key: 'id',
              label: 'Ticket ID',
              sortable: true,
              render: (t) => (
                <div className="space-y-0.5">
                  <div className="flex items-center gap-1.5">
                    <span className="font-mono text-xs font-semibold text-brand-700">{t.id}</span>
                    <PriorityBadge priority={t.priority} />
                  </div>
                  <div className="text-xs text-slate-600 max-w-[210px] truncate">{t.title}</div>
                </div>
              ),
            },
            {
              key: 'assigneeId',
              label: 'Assigned To',
              render: (t) => (
                <div onClick={(e) => e.stopPropagation()} className="w-44">
                  <Select
                    className="h-8 text-xs"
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
            {
              key: 'customerId',
              label: 'Customer Name',
              render: (t) => {
                const c = getCustomer(t.customerId)
                return (
                  <div className="flex items-center gap-2">
                    <Avatar name={c?.name || '?'} size="xs" />
                    <span className="text-xs font-medium text-ink-900 whitespace-nowrap">
                      {c?.name || 'Customer'}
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
                  <span className="text-xs text-slate-600 whitespace-nowrap tabular-nums">
                    {c?.phone || '—'}
                  </span>
                )
              },
            },
            {
              key: 'status',
              label: 'Status',
              sortable: true,
              render: (t) => <StatusBadge status={t.status} />,
            },
            {
              key: 'slaDeadline',
              label: 'Due Date',
              sortable: true,
              render: (t) => (
                <div className="flex items-center gap-2 whitespace-nowrap">
                  <SLARing ticket={t} size="sm" />
                  <span className="text-xs text-slate-600">{formatDateTime(t.slaDeadline)}</span>
                </div>
              ),
            },
            {
              key: 'actions',
              label: 'Actions',
              render: (t) => {
                const isStarred = starredIds.includes(t.id)
                const isSpam = spamIds.includes(t.id)
                return (
                  <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                    <button
                      type="button"
                      onClick={() => toggleStar(t.id)}
                      title={isStarred ? 'Unstar ticket' : 'Star ticket'}
                      aria-label={isStarred ? 'Unstar ticket' : 'Star ticket'}
                      className="p-1.5 rounded-lg hover:bg-amber-50 transition-colors cursor-pointer"
                    >
                      <Star
                        className={cn(
                          'w-4 h-4',
                          isStarred ? 'fill-amber-400 text-amber-500' : 'text-slate-400'
                        )}
                      />
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleSpam(t.id)}
                      title={isSpam ? 'Restore from spam' : 'Mark as spam'}
                      aria-label={isSpam ? 'Restore from spam' : 'Mark as spam'}
                      className={cn(
                        'p-1.5 rounded-lg transition-colors cursor-pointer',
                        isSpam
                          ? 'text-rose-600 bg-rose-50'
                          : 'text-slate-400 hover:text-rose-600 hover:bg-rose-50'
                      )}
                    >
                      <ShieldAlert className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDrawerTicketId(t.id)}
                      title="Open Ticket"
                      aria-label="Open Ticket"
                      className="p-1.5 rounded-lg text-slate-500 hover:text-brand-700 hover:bg-brand-50 transition-colors cursor-pointer"
                    >
                      <Eye className="w-4 h-4" />
                    </button>
                  </div>
                )
              },
            },
          ]}
        />
      )}

      <Drawer
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Create Ticket (Staff)"
        size="lg"
      >
        <TicketForm
          mode="staff"
          onSuccess={(created) => {
            setCreateOpen(false)
            setDrawerTicketId(created.id)
          }}
          onCancel={() => setCreateOpen(false)}
        />
      </Drawer>

      <TicketDrawer
        ticketId={drawerTicketId}
        open={Boolean(drawerTicketId)}
        onClose={() => setDrawerTicketId(null)}
      />
    </div>
  )
}
