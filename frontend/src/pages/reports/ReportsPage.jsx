import { useMemo, useState } from 'react'
import { CheckCircle2, Clock, Download, ShieldAlert, Ticket } from 'lucide-react'
import {
  Avatar,
  Badge,
  Button,
  DataTable,
  Input,
  Select,
  StarRating,
  StatCard,
} from '@/components/elements'
import { isAgentRole, normalizeRole } from '@/utils/domain/permissions'
import { PRIORITIES, STATUS_LABELS, TICKET_STATUSES } from '@/services/ticketService'
import { useSelector } from 'react-redux'
import { exportToCsv } from '@/utils/helpers/formatters'
import { getSlaStatus } from '@/utils/domain/sla'

export default function ReportsPage() {
  const currentUser = useSelector((s) => s.auth.currentUser)
  const tickets = useSelector((s) => s.tickets.tickets)
  const approvals = useSelector((s) => s.tickets.approvals)
  const users = useSelector((s) => s.users.users)

  const [preset, setPreset] = useState('all')
  const [fromDate, setFromDate] = useState('')
  const [toDate, setToDate] = useState('')
  const [priorityFilter, setPriorityFilter] = useState('all')
  const [statusFilter, setStatusFilter] = useState('all')
  const [agentFilter, setAgentFilter] = useState('all')
  const [teamFilter, setTeamFilter] = useState('all')

  const companyAgents = useMemo(
    () =>
      users.filter(
        (u) =>
          u.companyId === currentUser?.companyId &&
          isAgentRole(normalizeRole(u.role, u.tier))
      ),
    [users, currentUser?.companyId]
  )

  const filteredTickets = useMemo(() => {
    const base = tickets.filter((t) => t.companyId === currentUser?.companyId)
    const now = Date.now()

    return base.filter((t) => {
      const createdMs = new Date(t.createdAt).getTime()
      if (preset === 'today') {
        const start = new Date()
        start.setHours(0, 0, 0, 0)
        if (createdMs < start.getTime()) return false
      } else if (preset === 'week') {
        if (createdMs < now - 7 * 86400000) return false
      } else if (preset === 'month') {
        if (createdMs < now - 30 * 86400000) return false
      } else if (preset === 'custom') {
        if (fromDate && createdMs < new Date(fromDate).getTime()) return false
        if (toDate && createdMs > new Date(toDate).getTime() + 86400000) return false
      }

      if (priorityFilter !== 'all' && t.priority !== priorityFilter) return false
      if (statusFilter !== 'all' && t.status !== statusFilter) return false
      if (agentFilter !== 'all' && t.assigneeId !== agentFilter) return false
      if (teamFilter !== 'all') {
        const assignee = companyAgents.find((a) => a.id === t.assigneeId)
        const tier = assignee?.tier || (normalizeRole(assignee?.role) === 'L1_AGENT' ? 'L1' : 'L2')
        if (!assignee || tier !== teamFilter) return false
      }
      return true
    })
  }, [tickets, currentUser?.companyId, preset, fromDate, toDate, priorityFilter, statusFilter, agentFilter, teamFilter, companyAgents])

  const summary = useMemo(() => {
    const total = filteredTickets.length
    const resolved = filteredTickets.filter((t) => ['resolved', 'closed'].includes(t.status)).length
    const open = total - resolved
    const breached = filteredTickets.filter(
      (t) => !['resolved', 'closed', 'on_hold'].includes(t.status) && getSlaStatus(t).breached
    ).length
    const atRisk = filteredTickets.filter((t) => {
      if (['resolved', 'closed', 'on_hold'].includes(t.status)) return false
      const { riskLevel } = getSlaStatus(t)
      return riskLevel === 'critical' || riskLevel === 'warning'
    }).length
    const slaMet = Math.max(0, total - breached)
    const compliancePct = total > 0 ? Math.round((slaMet / total) * 100) : 100

    const firstRespList = filteredTickets.filter((t) => t.firstRespondedAt && t.createdAt)
    const avgFirstRespMin =
      firstRespList.length > 0
        ? Math.round(
            firstRespList.reduce(
              (sum, t) => sum + Math.max(0, new Date(t.firstRespondedAt).getTime() - new Date(t.createdAt).getTime()),
              0
            ) /
              firstRespList.length /
              60000
          )
        : null

    const resolvedWithTime = filteredTickets.filter((t) => t.resolvedAt && t.createdAt)
    const avgResolutionHrs =
      resolvedWithTime.length > 0
        ? (
            resolvedWithTime.reduce(
              (sum, t) => sum + Math.max(0, new Date(t.resolvedAt).getTime() - new Date(t.createdAt).getTime()),
              0
            ) /
            resolvedWithTime.length /
            3600000
          ).toFixed(1)
        : null

    const escalatedCount = filteredTickets.filter((t) => t.escalated).length
    const reopenedCount = filteredTickets.filter((t) => (t.reopenCount || 0) > 0).length
    const rated = filteredTickets.filter((t) => typeof t.rating === 'number' && t.rating > 0)
    const avgCsat =
      rated.length > 0
        ? (rated.reduce((sum, t) => sum + t.rating, 0) / rated.length).toFixed(1)
        : null

    const l1Tickets = filteredTickets.filter((t) => {
      const a = companyAgents.find((u) => u.id === t.assigneeId)
      return a && (a.tier === 'L1' || a.role === 'L1_AGENT')
    }).length
    const l2Tickets = filteredTickets.filter((t) => {
      const a = companyAgents.find((u) => u.id === t.assigneeId)
      return a && (a.tier === 'L2' || a.role === 'L2_AGENT')
    }).length

    return {
      total,
      resolved,
      open,
      breached,
      atRisk,
      slaMet,
      compliancePct,
      avgFirstRespMin,
      avgResolutionHrs,
      escalatedCount,
      reopenedCount,
      avgCsat,
      ratedCount: rated.length,
      l1Tickets,
      l2Tickets,
      approvalCount: approvals.filter((a) => a.companyId === currentUser?.companyId).length,
    }
  }, [filteredTickets, companyAgents, approvals, currentUser?.companyId])

  const agentRows = useMemo(() => {
    return companyAgents.map((agent) => {
      const assigned = filteredTickets.filter((t) => t.assigneeId === agent.id)
      const resolved = assigned.filter((t) => ['resolved', 'closed'].includes(t.status))
      const rated = assigned.filter((t) => t.rating)
      const avgCsat =
        rated.length > 0
          ? Number((rated.reduce((s, t) => s + t.rating, 0) / rated.length).toFixed(1))
          : 0
      const withTime = resolved.filter((t) => t.resolvedAt && t.createdAt)
      const avgResolutionHrs =
        withTime.length > 0
          ? `${(
              withTime.reduce(
                (s, t) => s + Math.max(0, new Date(t.resolvedAt).getTime() - new Date(t.createdAt).getTime()),
                0
              ) /
              withTime.length /
              3600000
            ).toFixed(1)}h`
          : 'Unavailable'

      return {
        id: agent.id,
        name: agent.name,
        email: agent.email,
        tier: agent.tier || (agent.role === 'L1_AGENT' ? 'L1' : 'L2'),
        assignedCount: assigned.length,
        resolvedCount: resolved.length,
        avgResolutionHrs,
        avgCsat,
      }
    })
  }, [companyAgents, filteredTickets])

  const handleExport = () => {
    exportToCsv(
      'manager-sla-report.csv',
      filteredTickets.map((t) => ({
        TicketID: t.id,
        Subject: t.title,
        Priority: t.priority,
        Status: STATUS_LABELS[t.status] || t.status,
        Escalated: t.escalated ? 'Yes' : 'No',
        ReopenCount: t.reopenCount || 0,
        CSAT: t.rating || '—',
        CreatedAt: t.createdAt,
      }))
    )
  }

  return (
    <div className="stack-xl">
      <div className="stack-column-gap-4 between page-header-center">
        <div>
          <h1 className="page-title-small">Reports &amp; SLA Analytics</h1>
          <p className="text-body mt-0-5-secondary">
            Tenant-scoped ticket, L1/L2 workload, escalation, reopen, and SLA compliance metrics.
          </p>
        </div>
        <Button size="sm" variant="secondary" leftIcon={<Download className="icon-md" />} onClick={handleExport}>
          Export CSV
        </Button>
      </div>

      {/* Filters */}
      <div className="row text-small rounded-3-border p-3-5-bg-surface gap-3 reports-time-card">
        <Select bare size="small" value={preset} onChange={(e) => setPreset(e.target.value)} >
          <option value="all">All Time</option>
          <option value="today">Today</option>
          <option value="week">This Week</option>
          <option value="month">This Month</option>
          <option value="custom">Custom Range</option>
        </Select>
        {preset === 'custom' && (
          <>
            <Input
              bare
              size="small"
              type="date"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
            />
            <Input
              bare
              size="small"
              type="date"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
            />
          </>
        )}
        <Select bare size="small" value={priorityFilter} onChange={(e) => setPriorityFilter(e.target.value)} >
          <option value="all">All Priorities</option>
          {PRIORITIES.map((p) => <option key={p} value={p}>{p}</option>)}
        </Select>
        <Select bare size="small" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} >
          <option value="all">All Statuses</option>
          {TICKET_STATUSES.map((s) => <option key={s} value={s}>{STATUS_LABELS[s] || s}</option>)}
        </Select>
        <Select bare size="small" value={teamFilter} onChange={(e) => setTeamFilter(e.target.value)} >
          <option value="all">All Teams (L1 &amp; L2)</option>
          <option value="L1">L1 Team</option>
          <option value="L2">L2 Team</option>
        </Select>
        <Select bare size="small" value={agentFilter} onChange={(e) => setAgentFilter(e.target.value)} >
          <option value="all">All Agents</option>
          {companyAgents.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
        </Select>
      </div>

      {/* Summary KPIs */}
      <div className="grid-1 gap-4 stat-grid">
        <StatCard title="Total Filtered Tickets" value={summary.total} icon={<Ticket className="icon-lg" />} tone="indigo" subtitle={`${summary.open} open · ${summary.resolved} resolved`} />
        <StatCard title="SLA Compliance" value={`${summary.compliancePct}%`} icon={<CheckCircle2 className="icon-lg" />} tone="emerald" subtitle={`${summary.slaMet} met · ${summary.breached} breached · ${summary.atRisk} at risk`} />
        <StatCard title="Avg First Response" value={summary.avgFirstRespMin !== null ? `${summary.avgFirstRespMin}m` : 'Unavailable'} icon={<Clock className="icon-lg" />} tone="sky" subtitle={summary.avgResolutionHrs !== null ? `Avg resolution: ${summary.avgResolutionHrs}h` : 'Resolution time unavailable'} />
        <StatCard title="Escalated / Reopened" value={`${summary.escalatedCount} / ${summary.reopenedCount}`} icon={<ShieldAlert className="icon-lg" />} tone="amber" subtitle={summary.avgCsat ? `CSAT: ${summary.avgCsat}/5 (${summary.ratedCount})` : 'No CSAT ratings yet'} />
      </div>

      {/* L1 vs L2 Workload Summary */}
      <div className="grid-1 text-small gap-4 reports-l1-team-assigned-grid">
        <div className="rounded-3-border p-4 bg-surface">
          <div className="text-muted text-semibold">L1 Team Assigned</div>
          <div className="text-3xl bold mt-1 text-strong-2">{summary.l1Tickets}</div>
        </div>
        <div className="rounded-3-border p-4 bg-surface">
          <div className="text-muted text-semibold">L2 Team Assigned</div>
          <div className="text-3xl bold mt-1 text-strong-2">{summary.l2Tickets}</div>
        </div>
        <div className="rounded-3-border p-4 bg-surface">
          <div className="text-muted text-semibold">Escalation / Handoff Requests</div>
          <div className="text-3xl bold mt-1 text-strong-2">{summary.approvalCount}</div>
        </div>
      </div>

      {/* Agent Performance Table */}
      <div className="stack-md p-5-bg-surface-shadow rounded-3-border">
        <h2 className="text-large text-semibold text-strong-2">Agent Performance Breakdown</h2>
        <DataTable
          data={agentRows}
          searchKeys={['name', 'email', 'tier']}
          columns={[
            {
              key: 'name',
              label: 'Agent',
              render: (r) => (
                <div className="row gap-2-5">
                  <Avatar name={r.name} size="sm" />
                  <div>
                    <div className="text-small text-semibold text-strong-2">{r.name}</div>
                    <div className="text-11px text-muted">{r.email}</div>
                  </div>
                </div>
              ),
            },
            {
              key: 'tier',
              label: 'Team',
              render: (r) => <Badge tone={r.tier === 'L1' ? 'amber' : 'sky'}>{r.tier}</Badge>,
            },
            { key: 'assignedCount', label: 'Assigned' },
            { key: 'resolvedCount', label: 'Resolved' },
            { key: 'avgResolutionHrs', label: 'Avg Resolution' },
            {
              key: 'avgCsat',
              label: 'CSAT',
              render: (r) => (r.avgCsat > 0 ? <StarRating value={r.avgCsat} readOnly size="sm" /> : <span className="text-small text-faint">No ratings</span>),
            },
          ]}
        />
      </div>
    </div>
  )
}
