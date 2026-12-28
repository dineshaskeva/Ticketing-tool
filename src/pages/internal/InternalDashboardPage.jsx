import { useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { AlertTriangle, ArrowRight, CheckCircle2, Clock, Flame, Ticket, Users } from 'lucide-react'
import { Badge, Button } from '@/components/ui'
import { useAuthStore } from '@/store/authStore'
import { INTERNAL_PRIORITIES, useInternalSupportStore } from '@/store/internalSupportStore'
import { useUserStore } from '@/store/userStore'

export default function InternalDashboardPage({ mode = 'overview' }) {
  const navigate = useNavigate()
  const currentUser = useAuthStore((s) => s.currentUser)
  const tickets = useInternalSupportStore((s) => s.tickets)
  const escalations = useInternalSupportStore((s) => s.escalations)
  const products = useInternalSupportStore((s) => s.products)
  const users = useUserStore((s) => s.users)

  const role = currentUser?.role
  const isManager = ['INTERNAL_SUPPORT_MANAGER', 'INTERNAL_SUPPORT'].includes(role)
  const isL1 = role === 'INTERNAL_SUPPORT_L1'
  const isL2 = role === 'INTERNAL_SUPPORT_L2'

  const myTickets = useMemo(
    () => tickets.filter((t) => t.assigneeId === currentUser?.id),
    [tickets, currentUser]
  )

  const scopedTickets = isManager ? tickets : myTickets
  const pendingEsc = escalations.filter((e) => e.status === 'pending').length
  const openCount = scopedTickets.filter((t) => !['Resolved', 'Closed'].includes(t.status)).length
  const criticalCount = scopedTickets.filter((t) => t.priority === 'Critical' && !['Resolved', 'Closed'].includes(t.status)).length
  const resolvedCount = scopedTickets.filter((t) => ['Resolved', 'Closed'].includes(t.status)).length

  const staff = useMemo(
    () =>
      users
        .filter((u) => ['INTERNAL_SUPPORT_L1', 'INTERNAL_SUPPORT_L2'].includes(u.role))
        .map((u) => ({
          user: u,
          open: tickets.filter((t) => t.assigneeId === u.id && !['Resolved', 'Closed'].includes(t.status)).length,
          resolved: tickets.filter((t) => t.assigneeId === u.id && ['Resolved', 'Closed'].includes(t.status)).length,
        })),
    [users, tickets]
  )

  const priorityCounts = useMemo(
    () =>
      INTERNAL_PRIORITIES.map((p) => ({
        priority: p,
        total: tickets.filter((t) => t.priority === p).length,
        open: tickets.filter((t) => t.priority === p && !['Resolved', 'Closed'].includes(t.status)).length,
      })),
    [tickets]
  )

  const basePath = isManager ? '/internal/manager' : isL1 ? '/internal/l1' : '/internal/l2'

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <div className="text-xs text-slate-500 mb-1">
            Internal Support <span className="mx-1.5 text-slate-300">/</span>{' '}
            <span className="text-slate-800 font-medium">
              {mode === 'priority' ? 'Priority Overview' : mode === 'workload' ? 'Team Workload' : 'Dashboard'}
            </span>
          </div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            {isManager
              ? mode === 'priority'
                ? 'Priority Overview'
                : mode === 'workload'
                ? 'Internal Team Workload'
                : 'Internal Support Manager Dashboard'
              : isL1
              ? 'Internal Support L1 Dashboard'
              : 'Internal Support L2 Dashboard'}
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            ASKEVA internal product &amp; website support operations ({products.length} active products)
          </p>
        </div>
        <Button rightIcon={<ArrowRight className="w-4 h-4" />} onClick={() => navigate(`${basePath}/tickets`)}>
          {isManager ? 'All Tickets' : 'My Tickets'}
        </Button>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-5 space-y-2">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span>{isManager ? 'Total Internal Tickets' : 'My Assigned Tickets'}</span>
            <Ticket className="w-4 h-4 text-brand-600" />
          </div>
          <div className="text-2xl font-bold text-slate-900">{scopedTickets.length}</div>
          <div className="text-xs text-slate-500">{openCount} active open</div>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-5 space-y-2">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span>Critical Open</span>
            <Flame className="w-4 h-4 text-rose-600" />
          </div>
          <div className="text-2xl font-bold text-slate-900">{criticalCount}</div>
          <div className="text-xs text-slate-500">Immediate attention</div>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-5 space-y-2">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span>{isManager || isL2 ? 'Pending Escalations' : 'Active In Progress'}</span>
            <AlertTriangle className="w-4 h-4 text-amber-600" />
          </div>
          <div className="text-2xl font-bold text-slate-900">
            {isManager || isL2 ? pendingEsc : scopedTickets.filter((t) => t.status === 'In Progress').length}
          </div>
          <div className="text-xs text-slate-500">{isManager ? 'Awaiting approval' : 'Active queue'}</div>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-5 space-y-2">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span>Resolved / Closed</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-2xl font-bold text-slate-900">{resolvedCount}</div>
          <div className="text-xs text-slate-500">Completed tickets</div>
        </div>
      </div>

      {/* Priority Breakdown & Team Workload */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <div className="xl:col-span-5 bg-white rounded-2xl border border-slate-200/80 shadow-sm p-6 space-y-4">
          <h2 className="text-base font-bold text-slate-900">Priority Overview</h2>
          <div className="space-y-3">
            {priorityCounts.map((p) => (
              <div key={p.priority} className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-200/70 text-xs">
                <span className="font-semibold text-slate-900">{p.priority}</span>
                <div className="flex items-center gap-2">
                  <Badge tone={p.priority === 'Critical' ? 'rose' : p.priority === 'High' ? 'amber' : 'emerald'}>
                    {p.open} open
                  </Badge>
                  <span className="text-slate-500">{p.total} total</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="xl:col-span-7 bg-white rounded-2xl border border-slate-200/80 shadow-sm p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Users className="w-4 h-4 text-brand-600" /> L1 &amp; L2 Team Workload
            </h2>
            {isManager && (
              <button
                type="button"
                onClick={() => navigate('/internal/manager/team/workload')}
                className="text-xs font-semibold text-brand-700 cursor-pointer"
              >
                Manage Team
              </button>
            )}
          </div>
          <div className="divide-y divide-slate-100">
            {staff.map(({ user, open, resolved }) => (
              <div key={user.id} className="py-3 flex items-center justify-between text-xs">
                <div>
                  <div className="font-semibold text-slate-900">{user.name}</div>
                  <div className="text-slate-500">
                    {user.role === 'INTERNAL_SUPPORT_L1' ? 'L1 Agent' : 'L2 Agent'} · {user.team || 'Core'}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Badge tone={user.availability === 'online' ? 'emerald' : 'amber'}>
                    <Clock className="w-3 h-3 mr-1 inline" /> {user.availability || 'online'}
                  </Badge>
                  <Badge tone="sky">{open} open</Badge>
                  <span className="text-slate-500">{resolved} done</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
