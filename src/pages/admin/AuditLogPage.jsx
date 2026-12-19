import { useEffect, useMemo, useState } from 'react'
import { TicketDrawer } from '@/components/tickets/TicketDrawer'
import { Avatar, Badge, DataTable, Select } from '@/components/ui'
import { useAuthStore } from '@/store/authStore'
import { useTicketStore } from '@/store/ticketStore'
import { useUserStore } from '@/store/userStore'
import { formatDateTime } from '@/utils/formatters'

const ACTION_TONE = {
  created: 'blue',
  assigned: 'sky',
  status_change: 'amber',
  priority_change: 'rose',
  priority_request: 'amber',
  approval_requested: 'purple',
  approval_approved: 'emerald',
  approval_rejected: 'rose',
  jira_push: 'purple',
  sla_risk: 'rose',
  resolved: 'emerald',
  reopened: 'amber',
  feedback: 'indigo',
}

export default function AuditLogPage() {
  const currentUser = useAuthStore((s) => s.currentUser)
  const activityLog = useTicketStore((s) => s.activityLog)
  const users = useUserStore((s) => s.users)

  const [loading, setLoading] = useState(true)
  const [actorFilter, setActorFilter] = useState('')
  const [actionFilter, setActionFilter] = useState('')
  const [dateFilter, setDateFilter] = useState('all')
  const [drawerTicketId, setDrawerTicketId] = useState(null)

  useEffect(() => {
    const timer = setTimeout(() => setLoading(false), 400)
    return () => clearTimeout(timer)
  }, [])

  const companyUsers = useMemo(
    () => users.filter((u) => u.companyId === currentUser?.companyId),
    [users, currentUser?.companyId]
  )

  const getActorName = (id) => {
    if (id === 'system') return 'AskEva System'
    return users.find((u) => u.id === id)?.name || 'Unknown'
  }

  const companyLogs = useMemo(() => {
    const now = Date.now()
    const cutoffMap = {
      today: now - 24 * 3600 * 1000,
      '7d': now - 7 * 24 * 3600 * 1000,
      '30d': now - 30 * 24 * 3600 * 1000,
    }
    const cutoff = cutoffMap[dateFilter] || 0

    return activityLog.filter((a) => {
      if (a.companyId !== currentUser?.companyId) return false
      if (actorFilter && a.actorId !== actorFilter) return false
      if (actionFilter && a.action !== actionFilter) return false
      if (cutoff && new Date(a.createdAt).getTime() < cutoff) return false
      return true
    })
  }, [activityLog, currentUser?.companyId, actorFilter, actionFilter, dateFilter])

  const uniqueActions = useMemo(
    () => Array.from(new Set(activityLog.map((a) => a.action))),
    [activityLog]
  )

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold text-slate-900">Audit Log</h1>
        <p className="text-sm text-slate-600 mt-0.5">
          Immutable trail of ticket creations, assignments, priority changes, approvals, and SLA events.
        </p>
      </div>

      <DataTable
        loading={loading}
        data={companyLogs}
        searchKeys={['ticketId', 'action', 'reason']}
        searchPlaceholder="Search #ASK-ID or reason..."
        onRowClick={(row) => row.ticketId && setDrawerTicketId(row.ticketId)}
        filtersSlot={
          <div className="flex flex-wrap items-center gap-2">
            <Select
              className="w-44 h-9 text-xs"
              value={actorFilter}
              onChange={(e) => setActorFilter(e.target.value)}
              placeholder="All Actors"
              options={[
                { value: 'system', label: 'AskEva System' },
                ...companyUsers.map((u) => ({ value: u.id, label: u.name })),
              ]}
            />
            <Select
              className="w-44 h-9 text-xs"
              value={actionFilter}
              onChange={(e) => setActionFilter(e.target.value)}
              placeholder="All Actions"
              options={uniqueActions.map((act) => ({
                value: act,
                label: act.replace(/_/g, ' '),
              }))}
            />
            <Select
              className="w-36 h-9 text-xs"
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
              options={[
                { value: 'all', label: 'All Time' },
                { value: 'today', label: 'Last 24h' },
                { value: '7d', label: 'Last 7 days' },
                { value: '30d', label: 'Last 30 days' },
              ]}
            />
          </div>
        }
        columns={[
          {
            key: 'createdAt',
            label: 'Timestamp',
            sortable: true,
            render: (a) => (
              <span className="text-xs text-slate-500 whitespace-nowrap">
                {formatDateTime(a.createdAt)}
              </span>
            ),
          },
          {
            key: 'actorId',
            label: 'Actor',
            render: (a) => {
              const name = getActorName(a.actorId)
              return (
                <div className="flex items-center gap-2">
                  <Avatar name={name} size="xs" />
                  <span className="text-xs font-medium text-slate-900">{name}</span>
                </div>
              )
            },
          },
          {
            key: 'action',
            label: 'Action',
            sortable: true,
            render: (a) => (
              <Badge tone={ACTION_TONE[a.action] || 'slate'}>
                {a.action.replace(/_/g, ' ')}
              </Badge>
            ),
          },
          {
            key: 'ticketId',
            label: 'Ticket',
            sortable: true,
            render: (a) => (
              <span className="font-mono text-xs font-semibold text-brand-600">
                {a.ticketId}
              </span>
            ),
          },
          {
            key: 'transition',
            label: 'Change',
            render: (a) =>
              a.from && a.to && a.from !== a.to ? (
                <span className="text-xs font-medium text-slate-700">
                  {a.from} → {a.to}
                </span>
              ) : (
                <span className="text-xs text-slate-400">—</span>
              ),
          },
          {
            key: 'reason',
            label: 'Details / Reason',
            className: 'max-w-xs truncate text-xs text-slate-600',
          },
        ]}
      />

      <TicketDrawer
        ticketId={drawerTicketId}
        open={Boolean(drawerTicketId)}
        onClose={() => setDrawerTicketId(null)}
      />
    </div>
  )
}
