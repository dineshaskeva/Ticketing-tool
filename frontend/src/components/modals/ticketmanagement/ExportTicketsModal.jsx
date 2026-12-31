import { Button, Checkbox, Modal } from '@/components/elements'
import { Download } from 'lucide-react'

export function ExportTicketsModal({
  exportModalOpen,
  setExportModalOpen,
  exportColumns,
  setExportColumns,
  EXPORT_COLUMN_DEFS,
  handleExportCsv,
}) {
  return (
    <Modal
      open={exportModalOpen}
      onClose={() => setExportModalOpen(false)}
      title="Export Tickets (CSV)"
      description="Choose which ticket fields to include in your CSV export."
      size="sm"
      footer={
        <div className="row between full-width gap-2">
          <div className="row text-small gap-2">
            <Button
              variant="plain"
              onClick={() => setExportColumns(EXPORT_COLUMN_DEFS.map((c) => c.key))}
              className="text-primary text-semibold hover-underline clickable"
            >
              Select All
            </Button>
            <span className="text-pale">|</span>
            <Button
              variant="plain"
              onClick={() => setExportColumns([])}
              className="text-muted text-semibold hover-underline clickable"
            >
              Clear
            </Button>
          </div>
          <div className="row gap-2">
            <Button variant="secondary" onClick={() => setExportModalOpen(false)}>
              Cancel
            </Button>
            <Button leftIcon={<Download className="icon-sm" />} onClick={handleExportCsv}>
              Download CSV
            </Button>
          </div>
        </div>
      }
    >
      <div className="gap-2-5 grid half-grid-medium">
        {EXPORT_COLUMN_DEFS.map((col) => {
          const checked = exportColumns.includes(col.key)
          return (
            <Checkbox
              key={col.key}
              className="text-small rounded-3-border medium admin-tickets-label-field-label"
              checked={checked}
              onChange={() =>
                    setExportColumns((prev) =>
                      checked ? prev.filter((k) => k !== col.key) : [...prev, col.key]
                    )}
            >
              {col.label}
</Checkbox>
          )
        })}
      </div>
    </Modal>
  )
}
