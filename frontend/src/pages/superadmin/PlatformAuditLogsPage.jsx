import { useMemo, useState } from 'react'
import { Download, Search } from 'lucide-react'
import { Button } from '@/components/ui'
import { usePlatformStore } from '@/store/platformStore'
import { useToastStore } from '@/store/toastStore'
import { exportToCsv } from '@/utils/helpers/formatters'

const PAGE_SIZE = 8

export default function PlatformAuditLogsPage() {
  const auditLogs = usePlatformStore((s) => s.auditLogs)
  const addToast = useToastStore((s) => s.addToast)

  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return auditLogs.filter((l) => {
      if (!q) return true
      return (
        (l.actor || '').toLowerCase().includes(q) ||
        (l.action || '').toLowerCase().includes(q)
      )
    })
  }, [auditLogs, search])

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const safePage = Math.min(page, totalPages)
  const paged = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE)

  const handleExport = () => {
    exportToCsv(
      'platform-activity-logs.csv',
      filtered.map((l) => ({
        Timestamp: l.timestamp,
        Actor: l.actor,
        Description: l.action,
      }))
    )
    addToast({ title: 'Activity CSV exported', message: `${filtered.length} entries.`, type: 'success' })
  }

  return (
    <div className="stack-lg">
      <div className="page-header">
        <div>
          <div className="stat-label">
            Super Admin <span className="dot-separator">/</span> Settings{' '}
            <span className="dot-separator">/</span>{' '}
            <span className="text-medium-weight-title">Activity Logs</span>
          </div>
          <h1 className="page-title">Activity Logs</h1>
          <p className="page-subtitle">
            Complete Super Admin and platform activity history
          </p>
        </div>

        <Button variant="secondary" size="sm" leftIcon={<Download className="icon-md" />} onClick={handleExport}>
          Export CSV
        </Button>
      </div>

      {/* Search Bar */}
      <div className="toolbar">
        <div className="search-box-small">
          <Search className="search-icon" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value)
              setPage(1)
            }}
            placeholder="Search actor or description..."
            className="platform-audit-logs-search-actor-description-input"
          />
        </div>
      </div>

      {/* Activity Table */}
      <div className="table-card">
        <div className="table-scroll">
          <table className="data-table">
            <thead>
              <tr className="text-small-semibold-body-2 askeva-table-head">
                <th className="data-cell-nowrap">Date &amp; Time</th>
                <th className="data-cell-nowrap">Actor</th>
                <th className="data-cell">Description</th>
              </tr>
            </thead>
            <tbody className="table-body">
              {paged.length === 0 ? (
                <tr>
                  <td colSpan={3} className="table-empty">
                    No activity records match your search.
                  </td>
                </tr>
              ) : (
                paged.map((log) => (
                  <tr key={log.id} className="data-row">
                    <td className="data-cell-nowrap-secondary">
                      {log.timestamp}
                    </td>
                    <td className="platform-audit-logs-actor-table-cell">
                      {log.actor}
                    </td>
                    <td className="data-cell-body">{log.action}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="table-footer">
          <span>Showing {paged.length} of {filtered.length} record(s)</span>
          <div className="row">
            <Button variant="secondary" size="sm" disabled={safePage <= 1} onClick={() => setPage((p) => p - 1)}>
              Previous
            </Button>
            <span className="text-medium-weight-body">Page {safePage} of {totalPages}</span>
            <Button variant="secondary" size="sm" disabled={safePage >= totalPages} onClick={() => setPage((p) => p + 1)}>
              Next
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}
