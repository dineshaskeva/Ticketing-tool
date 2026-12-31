import { useMemo, useState } from 'react'
import { Calendar, Plus, Search } from 'lucide-react'
import { Badge, Button, Input, Modal, Select, Textarea } from '@/components/ui'
import { useAuthStore } from '@/store/authStore'
import { useInternalSupportStore } from '@/store/internalSupportStore'
import { formatDate, formatRelativeTime } from '@/utils/helpers/formatters'

export default function InternalFollowUpsPage() {
  const currentUser = useAuthStore((s) => s.currentUser)
  const tickets = useInternalSupportStore((s) => s.tickets)
  const followUps = useInternalSupportStore((s) => s.followUps)
  const addFollowUp = useInternalSupportStore((s) => s.addFollowUp)

  const [search, setSearch] = useState('')
  const [addOpen, setAddOpen] = useState(false)
  const [error, setError] = useState('')
  const [ticketId, setTicketId] = useState(tickets[0]?.id || '')
  const [followUpDate, setFollowUpDate] = useState(new Date().toISOString().slice(0, 10))
  const [remarks, setRemarks] = useState('')

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return (followUps || []).filter((f) => {
      if (!q) return true
      return (
        f.ticketId.toLowerCase().includes(q) ||
        f.remarks.toLowerCase().includes(q) ||
        f.actorName.toLowerCase().includes(q)
      )
    })
  }, [followUps, search])

  const handleAdd = (e) => {
    e.preventDefault()
    setError('')
    const res = addFollowUp({ ticketId, followUpDate, remarks }, currentUser)
    if (!res.ok) {
      setError(res.error)
      return
    }
    setRemarks('')
    setAddOpen(false)
  }

  return (
    <div className="stack-lg">
      <div className="page-header">
        <div>
          <h1 className="page-title">Follow-ups</h1>
          <p className="page-subtitle">
            Track scheduled follow-up dates, remarks, and follow-up history for internal product enquiries
          </p>
        </div>
        <Button leftIcon={<Plus className="icon-md" />} onClick={() => setAddOpen(true)}>
          Log Follow-up
        </Button>
      </div>

      <div className="toolbar-box">
        <div className="search-box-limited">
          <Search className="search-icon" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search enquiry ID, remarks, or owner..."
            className="search-input"
          />
        </div>
      </div>

      <div className="table-card">
        {filtered.length === 0 ? (
          <div className="empty-message">
            No follow-ups logged yet. Click &ldquo;Log Follow-up&rdquo; to schedule or record a follow-up.
          </div>
        ) : (
          <div className="table-body">
            {filtered.map((f) => {
              const tk = tickets.find((t) => t.id === f.ticketId)
              return (
                <div key={f.id} className="internal-follow-ups-ticket-id-bar">
                  <div className="stack-tight">
                    <div className="row">
                      <span className="text-bold-primary-dark">{f.ticketId}</span>
                      <span className="text-semibold-strong">{tk?.subject || ''}</span>
                    </div>
                    <div className="text-body">{f.remarks}</div>
                    <div className="text-tiny-faint">
                      Logged by {f.actorName} · {formatRelativeTime(f.createdAt)}
                    </div>
                  </div>
                  <Badge tone="sky">
                    <Calendar className="icon-xs-inline" /> Follow-up: {formatDate(f.followUpDate)}
                  </Badge>
                </div>
              )
            })}
          </div>
        )}
      </div>

      <Modal open={addOpen} onClose={() => setAddOpen(false)} title="Log Enquiry Follow-up">
        <form onSubmit={handleAdd} className="stack-md">
          {error && <div className="form-error">{error}</div>}
          <Select
            label="Enquiry / Ticket"
            value={ticketId}
            onChange={(e) => setTicketId(e.target.value)}
            options={tickets.map((t) => ({ value: t.id, label: `${t.id} — ${t.subject}` }))}
          />
          <Input
            label="Follow-up Date"
            type="date"
            value={followUpDate}
            onChange={(e) => setFollowUpDate(e.target.value)}
            required
          />
          <Textarea
            label="Follow-up Remarks"
            value={remarks}
            onChange={(e) => setRemarks(e.target.value)}
            placeholder="Summary of customer call/update and next steps..."
            rows={3}
            required
          />
          <div className="form-actions">
            <Button variant="secondary" type="button" onClick={() => setAddOpen(false)}>Cancel</Button>
            <Button variant="primary" type="submit">Save Follow-up</Button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
