import { useMemo, useState } from 'react'
import { Download, Search } from 'lucide-react'
import { Button, Input, Table } from '@/components/elements'
import { useDispatch, useSelector } from 'react-redux'
import { addToast } from '@/redux/slices/toastsSlice'
import { exportToCsv } from '@/utils/helpers/formatters'

const PAGE_SIZE = 8

export default function PlatformAuditLogsPage() {
  const dispatch = useDispatch()
  const auditLogs = useSelector((s) => s.platform.auditLogs)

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
    dispatch(addToast({ title: 'Activity CSV exported', message: `${filtered.length} entries.`, type: 'success' }))
  }

  return (
    <div className="stack-lg">
      <div className="stack-column-gap-4 between page-header">
        <div>
          <div className="text-small text-muted mb-1">
            Super Admin <span className="text-pale dot-separator">/</span> Settings{' '}
            <span className="text-pale dot-separator">/</span>{' '}
            <span className="medium text-title">Activity Logs</span>
          </div>
          <h1 className="page-title">Activity Logs</h1>
          <p className="text-body text-muted mt-0-5">
            Complete Super Admin and platform activity history
          </p>
        </div>

        <Button variant="secondary" size="sm" leftIcon={<Download className="icon-md" />} onClick={handleExport}>
          Export CSV
        </Button>
      </div>

      {/* Search Bar */}
      <div className="row toolbar-box gap-3 wrap">
        <div className="fill-space anchor search-box-small">
          <Search className="icon-md text-faint pointer-events-none absolute-left-3 top-2-5" />
          <Input
            bare
            size="small"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value)
              setPage(1)
            }}
            placeholder="Search actor or description..."
            className="full-width-pl-9"
          />
        </div>
      </div>

      {/* Activity Table */}
      <div className="table-card">
        <div className="table-scroll">
          <Table
            columns={[
              {
                key: 'date_time',
                label: <>Date &amp; Time</>,
                headerClassName: 'nowrap data-cell',
                className: 'nowrap data-cell-secondary',
                render: (log) => log.timestamp,
              },
              {
                key: 'actor',
                label: 'Actor',
                headerClassName: 'nowrap data-cell',
                className: 'nowrap text-semibold data-cell text-strong-2',
                render: (log) => log.actor,
              },
              {
                key: 'description',
                label: 'Description',
                headerClassName: 'data-cell',
                className: 'data-cell-body',
                render: (log) => log.action,
              },
            ]}
            data={paged}
            rowKey="id"
            emptyText="No activity records match your search."
            headerRowClassName="text-small-semibold-body-2 askeva-table-head"
            className="text-small"
          />
        </div>

        <div className="row text-small text-muted between p-3x5 table-footer">
          <span>Showing {paged.length} of {filtered.length} record(s)</span>
          <div className="row gap-2">
            <Button variant="secondary" size="sm" disabled={safePage <= 1} onClick={() => setPage((p) => p - 1)}>
              Previous
            </Button>
            <span className="medium text-body-2">Page {safePage} of {totalPages}</span>
            <Button
              variant="secondary"
              size="sm"
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => p + 1)}
            >
              Next
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}
