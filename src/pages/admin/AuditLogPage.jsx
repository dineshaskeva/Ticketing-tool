import { useEffect, useMemo, useState } from 'react'
import { TicketDrawer } from '@/components/tickets/TicketDrawer'
import { Avatar, Badge, DataTable } from '@/components/ui'
import { useAuthStore } from '@/store/authStore'
import { usePlatformStore } from '@/store/platformStore'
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
  const auditEntries = useTicketStore((s) => s.auditEntries)
  const platformAuditLogs = usePlatformStore((s) => s.auditLogs)
  const tenants = usePlatformStore((s) => s.tenants)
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

  const currentTenant = useMemo(
    () => tenants.find((t) => t.id === currentUser?.companyId),
    [tenants, currentUser?.companyId]
  )

  const combinedActivity = useMemo(() => {
    const cid = currentUser?.companyId
    const ticketItems = (activityLog || [])
      .filter((a) => !cid || a.companyId === cid)
      .map((a) => ({
        ...a,
        sourceType: 'ticket',
      }))

    const auditItems = (auditEntries || [])
      .filter((a) => !cid || a.companyId === cid)
      .map((a) => ({
        id: a.id,
        ticketId: a.ticketId || null,
        companyId: a.companyId,
        actorId: a.actorId || 'system',
        actorNameOverride: a.actorName,
        action: String(a.action || 'activity').toLowerCase().replace(/\s+/g, '_'),
        reason: a.detail || a.action,
        createdAt: a.createdAt,
        sourceType: 'audit',
      }))

    const tenantName = (currentTenant?.name || '').toLowerCase()
    const platformItems = (platformAuditLogs || [])
      .filter((p) => {
        if (!tenantName) return false
        const target = String(p.target || '').toLowerCase()
        const action = String(p.action || '').toLowerCase()
        return target.includes(tenantName) || action.includes(tenantName)
      })
      .map((p) => ({
        id: p.id,
        ticketId: null,
        companyId: cid,
        actorId: 'system',
        actorNameOverride: p.actor || 'Platform',
        action: 'subscription_update',
        reason: `${p.action}${p.target ? ` (${p.target})` : ''}`,
        createdAt: p.timestamp || new Date().toISOString(),
        sourceType: 'platform',
      }))

    return [...ticketItems, ...auditItems, ...platformItems].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    )
  }, [activityLog, auditEntries, platformAuditLogs, currentUser?.companyId, currentTenant?.name])

  const companyLogs = useMemo(() => {
    const now = Date.now()
    const cutoffMap = {
      today: now - 24 * 3600 * 1000,
      '7d': now - 7 * 24 * 3600 * 1000,
      '30d': now - 30 * 24 * 3600 * 1000,
    }
    const cutoff = cutoffMap[dateFilter] || 0

    return combinedActivity.filter((a) => {
      if (actorFilter && a.actorId !== actorFilter) return false
      if (actionFilter && a.action !== actionFilter) return false
      if (cutoff && new Date(a.createdAt).getTime() < cutoff) return false
      return true
    })
  }, [combinedActivity, actorFilter, actionFilter, dateFilter])

  const uniqueActions = useMemo(
    () => Array.from(new Set(combinedActivity.map((a) => a.action))),
    [combinedActivity]
  )

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold text-slate-900">Activity History</h1>
        <p className="text-sm text-slate-600 mt-0.5">
          Complete history of team creations, ticket raises &amp; updates, escalations, and subscription changes.
        </p>
      </div>

      <DataTable
        loading={loading}
        data={companyLogs}
        searchKeys={['ticketId', 'action', 'reason']}
        searchPlaceholder="Search #ASK-ID or reason..."
        onRowClick={(row) => row.ticketId && setDrawerTicketId(row.ticketId)}
        filtersSlot={
          <div className="flex items-center gap-2.5 flex-wrap sm:flex-nowrap">
            <select
              aria-label="Filter by actor"
              value={actorFilter}
              onChange={(e) => setActorFilter(e.target.value)}
              className="h-9 px-3 rounded-xl border border-slate-200 bg-white text-xs text-slate-700 shrink-0"
            >
              <option value="">All Actors</option>
              <option value="system">AskEva System</option>
              {companyUsers.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name}
                </option>
              ))}
            </select>
            <select
              aria-label="Filter by action"
              value={actionFilter}
              onChange={(e) => setActionFilter(e.target.value)}
              className="h-9 px-3 rounded-xl border border-slate-200 bg-white text-xs text-slate-700 shrink-0"
            >
              <option value="">All Actions</option>
              {uniqueActions.map((act) => (
                <option key={act} value={act}>
                  {act.replace(/_/g, ' ')}
                </option>
              ))}
            </select>
            <select
              aria-label="Filter by time"
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
              className="h-9 px-3 rounded-xl border border-slate-200 bg-white text-xs text-slate-700 shrink-0"
            >
              <option value="all">All Time</option>
              <option value="today">Last 24h</option>
              <option value="7d">Last 7 days</option>
              <option value="30d">Last 30 days</option>
            </select>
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
