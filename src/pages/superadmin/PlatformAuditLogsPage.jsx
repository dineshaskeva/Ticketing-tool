import { useMemo, useState } from 'react'
import { Download, Search } from 'lucide-react'
import { Badge, Button } from '@/components/ui'
import { usePlatformStore } from '@/store/platformStore'
import { useToastStore } from '@/store/toastStore'
import { exportToCsv } from '@/utils/formatters'

const PAGE_SIZE = 8

export default function PlatformAuditLogsPage() {
  const auditLogs = usePlatformStore((s) => s.auditLogs)
  const addToast = useToastStore((s) => s.addToast)

  const [search, setSearch] = useState('')
  const [roleFilter, setRoleFilter] = useState('All')
  const [moduleFilter, setModuleFilter] = useState('All')
  const [page, setPage] = useState(1)

  const roles = useMemo(
    () => ['All', ...Array.from(new Set(auditLogs.map((l) => l.role)))],
    [auditLogs]
  )
  const modules = useMemo(
    () => ['All', ...Array.from(new Set(auditLogs.map((l) => l.context || 'Platform')))],
    [auditLogs]
  )

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return auditLogs.filter((l) => {
      if (roleFilter !== 'All' && l.role !== roleFilter) return false
      if (moduleFilter !== 'All' && (l.context || 'Platform') !== moduleFilter) return false
      if (!q) return true
      return (
        l.actor.toLowerCase().includes(q) ||
        l.action.toLowerCase().includes(q) ||
        l.role.toLowerCase().includes(q) ||
        (l.context || '').toLowerCase().includes(q)
      )
    })
  }, [auditLogs, search, roleFilter, moduleFilter])

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const safePage = Math.min(page, totalPages)
  const paged = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE)

  const handleExport = () => {
    exportToCsv(
      'platform-audit-logs.csv',
      filtered.map((l) => ({
        Timestamp: l.timestamp,
        Actor: l.actor,
        Role: l.role,
        Module: l.context || 'Platform',
        Action: l.action,
      }))
    )
    addToast({ title: 'Audit CSV exported', message: `${filtered.length} entries.`, type: 'success' })
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <div className="text-xs text-slate-500 mb-1">
            Super Admin <span className="mx-1.5 text-slate-300">/</span> Governance{' '}
            <span className="mx-1.5 text-slate-300">/</span>{' '}
            <span className="text-slate-800 font-medium">Audit Logs</span>
          </div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Platform Audit Logs</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Append-only log of onboarding, Business Owner, subscription, payment, and support actions
          </p>
        </div>

        <Button variant="secondary" size="sm" leftIcon={<Download className="w-4 h-4" />} onClick={handleExport}>
          Export CSV
        </Button>
      </div>

      {/* Filter Bar */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-3.5 flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value)
              setPage(1)
            }}
            placeholder="Search actor, action, or module..."
            className="w-full h-9 pl-9 pr-3 rounded-xl border border-slate-200 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-brand-500"
          />
        </div>
        <select
          value={roleFilter}
          onChange={(e) => {
            setRoleFilter(e.target.value)
            setPage(1)
          }}
          className="h-9 px-3 rounded-xl border border-slate-200 bg-white text-xs font-medium text-slate-700"
        >
          {roles.map((r) => (
            <option key={r} value={r}>
              {r === 'All' ? 'All Roles' : r}
            </option>
          ))}
        </select>
        <select
          value={moduleFilter}
          onChange={(e) => {
            setModuleFilter(e.target.value)
            setPage(1)
          }}
          className="h-9 px-3 rounded-xl border border-slate-200 bg-white text-xs font-medium text-slate-700"
        >
          {modules.map((m) => (
            <option key={m} value={m}>
              {m === 'All' ? 'All Modules / Entities' : m}
            </option>
          ))}
        </select>
      </div>

      {/* Audit Table */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="askeva-table-head text-xs font-semibold text-slate-700 border-b border-slate-200">
                <th className="py-3.5 px-4 whitespace-nowrap">Date &amp; Time</th>
                <th className="py-3.5 px-4 whitespace-nowrap">Actor</th>
                <th className="py-3.5 px-4 whitespace-nowrap">Role</th>
                <th className="py-3.5 px-4 whitespace-nowrap">Module / Entity</th>
                <th className="py-3.5 px-4">Description</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {paged.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-10 text-center text-slate-500">
                    No audit records match your filters.
                  </td>
                </tr>
              ) : (
                paged.map((log) => (
                  <tr key={log.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3.5 px-4 text-slate-600 whitespace-nowrap">
                      {log.timestamp}
                    </td>
                    <td className="py-3.5 px-4 font-semibold text-slate-900 whitespace-nowrap">
                      {log.actor}
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <Badge tone="emerald">{log.role}</Badge>
                    </td>
                    <td className="py-3.5 px-4 text-slate-700 whitespace-nowrap">
                      {log.context || 'Platform'}
                    </td>
                    <td className="py-3.5 px-4 text-slate-700">{log.action}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="px-5 py-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
          <span>Showing {paged.length} of {filtered.length} record(s)</span>
          <div className="flex items-center gap-2">
            <Button variant="secondary" size="sm" disabled={safePage <= 1} onClick={() => setPage((p) => p - 1)}>
              Previous
            </Button>
            <span className="font-medium text-slate-700">Page {safePage} of {totalPages}</span>
            <Button variant="secondary" size="sm" disabled={safePage >= totalPages} onClick={() => setPage((p) => p + 1)}>
              Next
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}
