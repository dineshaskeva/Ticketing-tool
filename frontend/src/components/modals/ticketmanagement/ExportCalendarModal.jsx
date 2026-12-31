import { Button, Input, Modal } from '@/components/elements'
import { Download } from 'lucide-react'
import { addToast } from '@/redux/slices/toastsSlice'

export function ExportCalendarModal({
  dispatch,
  exportOpen,
  setExportOpen,
  exportStart,
  setExportStart,
  exportEnd,
  setExportEnd,
  companyUsers,
  companyTickets,
  toDateKey,
}) {
  return (
    <Modal
      open={exportOpen}
      onClose={() => setExportOpen(false)}
      title="Export Calendar Schedule"
      description="Download scheduled tickets for the selected date range as CSV."
      size="sm"
      footer={
        <>
          <Button variant="secondary" onClick={() => setExportOpen(false)}>
            Cancel
          </Button>
          <Button
            leftIcon={<Download className="icon-sm" />}
            onClick={() => {
              const rangeTickets = companyTickets.filter((t) => {
                const k = toDateKey(t.scheduledAt || t.createdAt)
                if (!k) return false
                if (exportStart && k < exportStart) return false
                if (exportEnd && k > exportEnd) return false
                return true
              })
              const headers = ['Date', 'Ticket ID', 'Subject', 'Status', 'Priority', 'Assignee']
              const rows = rangeTickets.map((t) => {
                const ag = companyUsers.find((u) => u.id === t.assigneeId)
                return [
                  toDateKey(t.scheduledAt || t.createdAt),
                  t.id,
                  `"${(t.title || '').replace(/"/g, '""')}"`,
                  t.status,
                  t.priority,
                  `"${(ag?.name || 'Unassigned').replace(/"/g, '""')}"`,
                ].join(',')
              })
              const csv = [headers.join(','), ...rows].join('\n')
              const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
              const url = URL.createObjectURL(blob)
              const a = document.createElement('a')
              a.href = url
              a.download = `askeva-calendar-${exportStart || 'all'}-to-${exportEnd || 'all'}.csv`
              a.click()
              URL.revokeObjectURL(url)
              setExportOpen(false)
              dispatch(addToast({
                title: 'Calendar exported',
                message: `${rangeTickets.length} scheduled ticket(s) downloaded.`,
                type: 'success',
              }))
            }}
          >
            Download CSV
          </Button>
        </>
      }
    >
      <div className="half-grid">
        <div>
          <label className="text-small block text-semibold mb-1-5-body">Start Date</label>
          <Input
            bare
            type="date"
            value={exportStart}
            onChange={(e) => setExportStart(e.target.value)}
            className="full-width"
          />
        </div>
        <div>
          <label className="text-small block text-semibold mb-1-5-body">End Date</label>
          <Input
            bare
            type="date"
            value={exportEnd}
            onChange={(e) => setExportEnd(e.target.value)}
            className="full-width"
          />
        </div>
      </div>
    </Modal>
  )
}
