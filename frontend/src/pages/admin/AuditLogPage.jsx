import { useEffect, useMemo, useState } from 'react'
import { ChevronDown, ChevronUp, Download, Eye, FileSpreadsheet, FileText } from 'lucide-react'
import { TicketDrawer } from '@/components/modals/TicketDrawer'
import { Avatar, Badge, Button, DataTable, Modal } from '@/components/ui'
import { useAuthStore } from '@/store/authStore'
import { usePlatformStore } from '@/store/platformStore'
import { useTicketStore } from '@/store/ticketStore'
import { useUserStore } from '@/store/userStore'
import { normalizeRole } from '@/utils/domain/permissions'
import { formatDateTime } from '@/utils/helpers/formatters'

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
  const [actorRoleFilter, setActorRoleFilter] = useState('')
  const [actionFilter, setActionFilter] = useState('')
  const [ticketIdFilter, setTicketIdFilter] = useState('')
  const [dateFilter, setDateFilter] = useState('all')
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')
  const [pageSize, setPageSize] = useState(10)
  const [expandedRowIds, setExpandedRowIds] = useState({})
  const [detailRow, setDetailRow] = useState(null)
  const [drawerTicketId, setDrawerTicketId] = useState(null)

  useEffect(() => {
    const timer = setTimeout(() => setLoading(false), 400)
    return () => clearTimeout(timer)
  }, [])

  const companyUsers = useMemo(
    () => users.filter((u) => u.companyId === currentUser?.companyId),
    [users, currentUser?.companyId]
  )

  const getActorUser = (id) => users.find((u) => u.id === id) || null

  const getActorName = (row) => {
    if (row.actorNameOverride) return row.actorNameOverride
    if (row.actorId === 'system') return 'AskEva System'
    return getActorUser(row.actorId)?.name || 'Unknown'
  }

  const getActorRole = (row) => {
    if (row.actorId === 'system') return 'SYSTEM'
    const u = getActorUser(row.actorId)
    return u ? normalizeRole(u.role, u.tier) || 'STAFF' : 'SYSTEM'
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
        from: a.from || null,
        to: a.to || null,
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
    const tidQ = ticketIdFilter.trim().toLowerCase()

    return combinedActivity.filter((a) => {
      if (actorFilter && a.actorId !== actorFilter) return false
      if (actorRoleFilter && getActorRole(a) !== actorRoleFilter) return false
      if (actionFilter && a.action !== actionFilter) return false
      if (tidQ && !String(a.ticketId || '').toLowerCase().includes(tidQ)) return false
      if (cutoff && new Date(a.createdAt).getTime() < cutoff) return false
      if (startDate && a.createdAt && a.createdAt.slice(0, 10) < startDate) return false
      if (endDate && a.createdAt && a.createdAt.slice(0, 10) > endDate) return false
      return true
    })
  }, [
    combinedActivity,
    actorFilter,
    actorRoleFilter,
    actionFilter,
    ticketIdFilter,
    dateFilter,
    startDate,
    endDate,
  ])

  const uniqueActions = useMemo(
    () => Array.from(new Set(combinedActivity.map((a) => a.action))),
    [combinedActivity]
  )

  // Export handlers (Change 65: CSV, Excel, PDF)
  const handleExportCsv = () => {
    const headers = ['Timestamp', 'Actor', 'Role', 'Action', 'Ticket ID', 'Previous', 'Updated', 'Details']
    const rows = companyLogs.map((a) => [
      formatDateTime(a.createdAt),
      getActorName(a),
      getActorRole(a),
      a.action,
      a.ticketId || '',
      a.from || '',
      a.to || '',
      a.reason || '',
    ])
    const csv = [headers, ...rows]
      .map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(','))
      .join('\n')
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `audit-logs-${new Date().toISOString().slice(0, 10)}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  const handleExportExcel = () => {
    const rowsHtml = companyLogs
      .map(
        (a) =>
          `<tr><td>${formatDateTime(a.createdAt)}</td><td>${getActorName(a)}</td><td>${getActorRole(
            a
          )}</td><td>${a.action}</td><td>${a.ticketId || ''}</td><td>${a.from || ''}</td><td>${
            a.to || ''
          }</td><td>${a.reason || ''}</td></tr>`
      )
      .join('')
    const html = `<html><head><meta charset="utf-8" /></head><body><table border="1"><thead><tr><th>Timestamp</th><th>Actor</th><th>Role</th><th>Action</th><th>Ticket ID</th><th>Previous</th><th>Updated</th><th>Details</th></tr></thead><tbody>${rowsHtml}</tbody></table></body></html>`
    const blob = new Blob([html], { type: 'application/vnd.ms-excel' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `audit-logs-${new Date().toISOString().slice(0, 10)}.xls`
    a.click()
    URL.revokeObjectURL(url)
  }

  const handleExportPdf = () => {
    const win = window.open('', '_blank', 'width=1000,height=700')
    if (!win) return
    const rowsHtml = companyLogs
      .map(
        (a) =>
          `<tr><td>${formatDateTime(a.createdAt)}</td><td>${getActorName(a)}</td><td>${a.action}</td><td>${
            a.ticketId || '—'
          }</td><td>${a.from && a.to ? `${a.from} → ${a.to}` : '—'}</td><td>${a.reason || ''}</td></tr>`
      )
      .join('')
    win.document.write(
      `<html><head><title>Audit Logs</title><style>body{font-family:Arial,sans-serif;padding:24px;font-size:12px}table{width:100%;border-collapse:collapse}th,td{border:1px solid #ddd;padding:6px;text-align:left}th{background:#f5f5f5}</style></head><body><h2>ASKEVA Audit Logs (${companyLogs.length} records)</h2><table><thead><tr><th>Timestamp</th><th>Actor</th><th>Action</th><th>Ticket</th><th>Change</th><th>Details</th></tr></thead><tbody>${rowsHtml}</tbody></table></body></html>`
    )
    win.document.close()
    win.print()
  }

  return (
    <div className="stack-lg">
      <div className="page-header-center">
        <div>
          <h1 className="page-title-small">Activity History</h1>
          <p className="page-subtitle-dark">
            Complete history of team creations, ticket raises &amp; updates, escalations, and subscription changes.
          </p>
        </div>

        {/* Export Audit Logs (Change 65) */}
        <div className="wrap-row">
          <Button size="sm" variant="secondary" leftIcon={<Download className="icon-sm" />} onClick={handleExportCsv}>
            Export CSV
          </Button>
          <Button size="sm" variant="secondary" leftIcon={<FileSpreadsheet className="icon-sm" />} onClick={handleExportExcel}>
            Export Excel
          </Button>
          <Button size="sm" variant="secondary" leftIcon={<FileText className="icon-sm" />} onClick={handleExportPdf}>
            Export PDF
          </Button>
        </div>
      </div>

      {/* Advanced Filters above Audit Table (Change 68) */}
      <div className="toolbar-compact">
        <input
          type="text"
          aria-label="Filter by Ticket ID"
          placeholder="Ticket ID (e.g. ASK-101)..."
          value={ticketIdFilter}
          onChange={(e) => setTicketIdFilter(e.target.value)}
          className="audit-log-filter-ticket-id-input"
        />
        <select
          aria-label="Filter by actor role"
          value={actorRoleFilter}
          onChange={(e) => setActorRoleFilter(e.target.value)}
          className="filter-select"
        >
          <option value="">All Roles</option>
          <option value="BUSINESS_OWNER">Business Owner</option>
          <option value="MANAGER">Manager</option>
          <option value="L1_AGENT">L1 Agent</option>
          <option value="L2_AGENT">L2 Agent</option>
          <option value="CUSTOMER">Customer</option>
          <option value="SYSTEM">System</option>
        </select>
        <select
          aria-label="Filter by actor"
          value={actorFilter}
          onChange={(e) => setActorFilter(e.target.value)}
          className="filter-select"
        >
          <option value="">All Actors</option>
          <option value="system">AskEva System</option>
          {companyUsers.map((u) => (
            <option key={u.id} value={u.id}>{u.name}</option>
          ))}
        </select>
        <select
          aria-label="Filter by action"
          value={actionFilter}
          onChange={(e) => setActionFilter(e.target.value)}
          className="filter-select"
        >
          <option value="">All Actions</option>
          {uniqueActions.map((act) => (
            <option key={act} value={act}>{act.replace(/_/g, ' ')}</option>
          ))}
        </select>
        <select
          aria-label="Filter by time"
          value={dateFilter}
          onChange={(e) => setDateFilter(e.target.value)}
          className="filter-select"
        >
          <option value="all">All Time</option>
          <option value="today">Last 24h</option>
          <option value="7d">Last 7 days</option>
          <option value="30d">Last 30 days</option>
        </select>
        <input
          type="date"
          aria-label="From date"
          value={startDate}
          onChange={(e) => setStartDate(e.target.value)}
          className="audit-log-date-input"
        />
        <input
          type="date"
          aria-label="To date"
          value={endDate}
          onChange={(e) => setEndDate(e.target.value)}
          className="audit-log-date-input"
        />
      </div>

      <DataTable
        loading={loading}
        data={companyLogs}
        pageSize={pageSize}
        searchKeys={['ticketId', 'action', 'reason']}
        searchPlaceholder="Search #ASK-ID or reason..."
        onRowClick={(row) => row.ticketId && setDrawerTicketId(row.ticketId)}
        columns={[
          {
            key: 'createdAt',
            label: 'Timestamp',
            sortable: true,
            render: (a) => (
              <span className="audit-log-label">
                {formatDateTime(a.createdAt)}
              </span>
            ),
          },
          {
            key: 'actorId',
            label: 'Actor',
            render: (a) => {
              const name = getActorName(a)
              return (
                <div className="row">
                  <Avatar name={name} size="xs" />
                  <div>
                    <div className="audit-log-name-text">{name}</div>
                    <div className="audit-log-text">{getActorRole(a)}</div>
                  </div>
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
            render: (a) =>
              a.ticketId ? (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation()
                    setDrawerTicketId(a.ticketId)
                  }}
                  className="audit-log-ticket-id-button"
                >
                  {a.ticketId}
                </button>
              ) : (
                <span className="text-small-faint">—</span>
              ),
          },
          {
            key: 'transition',
            label: 'Change',
            render: (a) => {
              const hasDiff = a.from && a.to && a.from !== a.to
              const isExpanded = Boolean(expandedRowIds[a.id])
              if (!hasDiff) return <span className="text-small-faint">—</span>
              return (
                <div className="stack-tight" onClick={(e) => e.stopPropagation()}>
                  <button
                    type="button"
                    onClick={() =>
                      setExpandedRowIds((p) => ({ ...p, [a.id]: !p[a.id] }))
                    }
                    className="audit-log-expanded-row-ids-button"
                  >
                    <span>{a.from} → {a.to}</span>
                    {isExpanded ? <ChevronUp className="icon-sm" /> : <ChevronDown className="icon-sm" />}
                  </button>
                  {isExpanded && (
                    <div className="audit-log-panel">
                      <div><strong className="text-danger">Before:</strong> {a.from}</div>
                      <div><strong className="text-success-dark">After:</strong> {a.to}</div>
                    </div>
                  )}
                </div>
              )
            },
          },
          {
            key: 'reason',
            label: 'Details / Reason',
            render: (a) => (
              <div className="audit-log-reason-bar" onClick={(e) => e.stopPropagation()}>
                <span className="audit-log-reason-label">{a.reason || '—'}</span>
                <button
                  type="button"
                  onClick={() => setDetailRow(a)}
                  title="View Full Details"
                  className="audit-log-detail-row-button"
                >
                  <Eye className="icon-sm" />
                  Details
                </button>
              </div>
            ),
          },
        ]}
      />

      {/* Configurable Records Per Page & Total Matching Count (Change 70) */}
      <div className="audit-log-total-matching-records-card">
        <div>
          Total matching records: <strong className="text-strong">{companyLogs.length}</strong>
        </div>
        <div className="row">
          <span>Records per page:</span>
          <select
            aria-label="Records per page"
            value={pageSize}
            onChange={(e) => setPageSize(Number(e.target.value))}
            className="audit-log-records-per-page-select"
          >
            {[10, 25, 50, 100].map((n) => (
              <option key={n} value={n}>{n}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Full Activity Details Modal (Change 69) */}
      <Modal
        open={Boolean(detailRow)}
        onClose={() => setDetailRow(null)}
        title="Full Activity Details"
        size="md"
      >
        {detailRow && (
          <div className="form-stack-compact">
            <div className="audit-log-timestamp-panel">
              <div className="split-row">
                <span className="text-muted">Timestamp</span>
                <strong className="text-strong">{formatDateTime(detailRow.createdAt)}</strong>
              </div>
              <div className="split-row">
                <span className="text-muted">Actor</span>
                <strong className="text-strong">{getActorName(detailRow)} ({getActorRole(detailRow)})</strong>
              </div>
              <div className="split-row">
                <span className="text-muted">Action</span>
                <Badge tone={ACTION_TONE[detailRow.action] || 'slate'}>
                  {detailRow.action.replace(/_/g, ' ')}
                </Badge>
              </div>
              <div className="split-row">
                <span className="text-muted">Ticket Reference</span>
                <strong className="audit-log-ticket-id-value">{detailRow.ticketId || '—'}</strong>
              </div>
              {(detailRow.from || detailRow.to) && (
                <div className="split-row">
                  <span className="text-muted">Before → After</span>
                  <strong className="text-strong">{detailRow.from || '—'} → {detailRow.to || '—'}</strong>
                </div>
              )}
            </div>
            <div className="audit-log-full-description-reason-card">
              <div className="audit-log-full-description-reason-text">Full Description / Reason</div>
              <p className="audit-log-reason-text">{detailRow.reason || 'No details recorded.'}</p>
            </div>
          </div>
        )}
      </Modal>

      <TicketDrawer
        ticketId={drawerTicketId}
        open={Boolean(drawerTicketId)}
        onClose={() => setDrawerTicketId(null)}
      />
    </div>
  )
}
