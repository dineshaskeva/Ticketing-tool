import { useMemo, useState } from 'react'
import { Calendar, Plus, Search } from 'lucide-react'
import { Badge, Button, Input, Modal, Select, Textarea } from '@/components/elements'
import { useDispatch, useSelector } from 'react-redux'
import { addFollowUp } from '@/redux/slices/internalSupportSlice'
import { formatDate, formatRelativeTime } from '@/utils/helpers/formatters'

export default function InternalFollowUpsPage() {
  const dispatch = useDispatch()
  const currentUser = useSelector((s) => s.auth.currentUser)
  const tickets = useSelector((s) => s.internalSupport.tickets)
  const followUps = useSelector((s) => s.internalSupport.followUps)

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
    const res = dispatch(addFollowUp({ ticketId, followUpDate, remarks }, currentUser))
    if (!res.ok) {
      setError(res.error)
      return
    }
    setRemarks('')
    setAddOpen(false)
  }

  return (
    <div className="stack-lg">
      <div className="stack-column-gap-4 between page-header">
        <div>
          <h1 className="page-title">Follow-ups</h1>
          <p className="text-body text-muted mt-0-5">
            Track scheduled follow-up dates, remarks, and follow-up history for internal product enquiries
          </p>
        </div>
        <Button leftIcon={<Plus className="icon-md" />} onClick={() => setAddOpen(true)}>
          Log Follow-up
        </Button>
      </div>

      <div className="toolbar-box">
        <div className="anchor max-w-96">
          <Search className="icon-md text-faint pointer-events-none absolute-left-3 top-2-5" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search enquiry ID, remarks, or owner..."
            className="input input-sm full-width-pl-9"
          />
        </div>
      </div>

      <div className="table-card">
        {filtered.length === 0 ? (
          <div className="text-center-muted text-small empty-message">
            No follow-ups logged yet. Click &ldquo;Log Follow-up&rdquo; to schedule or record a follow-up.
          </div>
        ) : (
          <div className="divided-list text-small">
            {filtered.map((f) => {
              const tk = tickets.find((t) => t.id === f.ticketId)
              return (
                <div key={f.id} className="row-top between gap-3 p-4 wrap">
                  <div className="stack-tight">
                    <div className="row gap-2">
                      <span className="text-bold-primary-dark">{f.ticketId}</span>
                      <span className="text-semibold text-strong-2">{tk?.subject || ''}</span>
                    </div>
                    <div className="text-body-2">{f.remarks}</div>
                    <div className="text-tiny-faint">
                      Logged by {f.actorName} · {formatRelativeTime(f.createdAt)}
                    </div>
                  </div>
                  <Badge tone="sky">
                    <Calendar className="icon-xs mr-1 inline" /> Follow-up: {formatDate(f.followUpDate)}
                  </Badge>
                </div>
              )
            })}
          </div>
        )}
      </div>

      <Modal open={addOpen} onClose={() => setAddOpen(false)} title="Log Enquiry Follow-up">
        <form onSubmit={handleAdd} className="stack-md">
          {error && <div className="text-small p-2-5 bg-danger-50 text-danger-700 rounded-2">{error}</div>}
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
          <div className="justify-end flex-gap-2">
            <Button variant="secondary" type="button" onClick={() => setAddOpen(false)}>Cancel</Button>
            <Button variant="primary" type="submit">Save Follow-up</Button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
