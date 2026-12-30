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
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Follow-ups</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Track scheduled follow-up dates, remarks, and follow-up history for internal product enquiries
          </p>
        </div>
        <Button leftIcon={<Plus className="w-4 h-4" />} onClick={() => setAddOpen(true)}>
          Log Follow-up
        </Button>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-3.5">
        <div className="relative max-w-sm">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search enquiry ID, remarks, or owner..."
            className="w-full h-9 pl-9 pr-3 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-brand-500"
          />
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-10 text-center text-xs text-slate-500">
            No follow-ups logged yet. Click &ldquo;Log Follow-up&rdquo; to schedule or record a follow-up.
          </div>
        ) : (
          <div className="divide-y divide-slate-100 text-xs">
            {filtered.map((f) => {
              const tk = tickets.find((t) => t.id === f.ticketId)
              return (
                <div key={f.id} className="p-4 flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-brand-700">{f.ticketId}</span>
                      <span className="font-semibold text-slate-900">{tk?.subject || ''}</span>
                    </div>
                    <div className="text-slate-700">{f.remarks}</div>
                    <div className="text-[11px] text-slate-400">
                      Logged by {f.actorName} · {formatRelativeTime(f.createdAt)}
                    </div>
                  </div>
                  <Badge tone="sky">
                    <Calendar className="w-3 h-3 mr-1 inline" /> Follow-up: {formatDate(f.followUpDate)}
                  </Badge>
                </div>
              )
            })}
          </div>
        )}
      </div>

      <Modal open={addOpen} onClose={() => setAddOpen(false)} title="Log Enquiry Follow-up">
        <form onSubmit={handleAdd} className="space-y-4">
          {error && <div className="p-2.5 rounded-lg bg-rose-50 text-xs text-rose-700">{error}</div>}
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
          <div className="flex justify-end gap-2">
            <Button variant="secondary" type="button" onClick={() => setAddOpen(false)}>Cancel</Button>
            <Button variant="primary" type="submit">Save Follow-up</Button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
