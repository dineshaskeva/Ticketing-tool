import { useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { AlertCircle, ArrowRight, CheckCircle2, Clock, Headphones } from 'lucide-react'
import { Badge, Button } from '@/components/ui'
import { useAuthStore } from '@/store/authStore'
import { usePlatformStore } from '@/store/platformStore'

export default function PlatformSupportDashboardPage() {
  const navigate = useNavigate()
  const currentUser = useAuthStore((s) => s.currentUser)
  const supportTickets = usePlatformStore((s) => s.supportTickets)

  const stats = useMemo(() => {
    const mine = supportTickets.filter(
      (t) => t.assignedEmployee?.toLowerCase() === currentUser?.name?.toLowerCase()
    )
    const open = supportTickets.filter((t) => t.status === 'Open').length
    const inProgress = supportTickets.filter((t) => t.status === 'In Progress').length
    const resolved = supportTickets.filter((t) => t.status === 'Resolved').length
    return { total: supportTickets.length, myCount: mine.length, open, inProgress, resolved }
  }, [supportTickets, currentUser])

  const kpis = [
    { label: 'My Assigned Tickets', value: stats.myCount, icon: Headphones, bg: 'bg-emerald-50 text-emerald-600 border-emerald-100' },
    { label: 'Open Software Tickets', value: stats.open, icon: AlertCircle, bg: 'bg-amber-50 text-amber-600 border-amber-100' },
    { label: 'In Progress', value: stats.inProgress, icon: Clock, bg: 'bg-sky-50 text-sky-600 border-sky-100' },
    { label: 'Resolved', value: stats.resolved, icon: CheckCircle2, bg: 'bg-emerald-50 text-emerald-600 border-emerald-100' },
  ]

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <div className="text-xs text-slate-500 mb-1">
            Platform Support <span className="mx-1.5 text-slate-300">/</span>{' '}
            <span className="text-slate-800 font-medium">Dashboard</span>
          </div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            ASKEVA Platform Support Desk
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Dedicated to ASKEVA Ticketing Tool software enquiries raised by Business Owners
          </p>
        </div>
        <Button rightIcon={<ArrowRight className="w-4 h-4" />} onClick={() => navigate('/platform-support/tickets')}>
          Open My Tickets
        </Button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {kpis.map((k) => {
          const Icon = k.icon
          return (
            <div key={k.label} className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-5 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500">{k.label}</span>
                <span className={`w-9 h-9 rounded-xl border flex items-center justify-center ${k.bg}`}>
                  <Icon className="w-4 h-4" />
                </span>
              </div>
              <div className="text-2xl font-bold text-slate-900 tabular-nums">{k.value}</div>
            </div>
          )
        })}
      </div>

      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-slate-900">Active Business Owner Software Tickets</h2>
            <p className="text-xs text-slate-500">Scoped strictly to ASKEVA Ticketing Tool platform support</p>
          </div>
          <button
            type="button"
            onClick={() => navigate('/platform-support/tickets')}
            className="text-xs font-semibold text-brand-700 hover:text-brand-800 cursor-pointer"
          >
            View all
          </button>
        </div>
        <div className="divide-y divide-slate-100">
          {supportTickets.filter((t) => t.status !== 'Resolved').slice(0, 6).map((tk) => (
            <div
              key={tk.id}
              onClick={() => navigate('/platform-support/tickets')}
              className="px-6 py-3.5 flex items-center justify-between gap-4 hover:bg-slate-50/70 cursor-pointer"
            >
              <div className="min-w-0">
                <div className="text-sm font-semibold text-slate-900 truncate">
                  <span className="text-brand-700 mr-2">{tk.id}</span>{tk.subject}
                </div>
                <div className="text-xs text-slate-500">{tk.business} · {tk.requestedBy} · {tk.createdAt}</div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <Badge tone={tk.priority === 'HIGH' ? 'rose' : tk.priority === 'MEDIUM' ? 'amber' : 'sky'}>
                  {tk.priority}
                </Badge>
                <Badge tone={tk.status === 'In Progress' ? 'indigo' : 'amber'}>{tk.status}</Badge>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
