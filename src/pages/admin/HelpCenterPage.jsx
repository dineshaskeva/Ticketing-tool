import { useMemo, useState } from 'react'
import { Headphones, Plus, Search } from 'lucide-react'
import { Badge, Button, Input, Modal, Select, Textarea } from '@/components/ui'
import { useAuthStore } from '@/store/authStore'
import { usePlatformStore } from '@/store/platformStore'

export default function HelpCenterPage() {
  const currentUser = useAuthStore((s) => s.currentUser)
  const tenants = usePlatformStore((s) => s.tenants)
  const supportTickets = usePlatformStore((s) => s.supportTickets)
  const addSupportTicket = usePlatformStore((s) => s.addSupportTicket)

  const [search, setSearch] = useState('')
  const [raiseOpen, setRaiseOpen] = useState(false)
  const [subject, setSubject] = useState('')
  const [category, setCategory] = useState('Software Issue')
  const [priority, setPriority] = useState('MEDIUM')
  const [description, setDescription] = useState('')

  const tenant = useMemo(
    () => tenants.find((t) => t.id === currentUser?.companyId) || null,
    [tenants, currentUser?.companyId]
  )

  const myPlatformTickets = useMemo(() => {
    const q = search.trim().toLowerCase()
    return supportTickets.filter((tk) => {
      if (tk.tenantId !== currentUser?.companyId) return false
      if (!q) return true
      return tk.id.toLowerCase().includes(q) || tk.subject.toLowerCase().includes(q)
    })
  }, [supportTickets, currentUser?.companyId, search])

  const handleCreate = (e) => {
    e.preventDefault()
    if (!subject.trim()) return
    addSupportTicket({
      tenantId: currentUser?.companyId,
      business: tenant?.name || 'Organization',
      subject,
      description,
      category,
      requestedBy: currentUser?.name || 'Business Owner',
      priority,
    })
    setSubject('')
    setDescription('')
    setRaiseOpen(false)
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold text-slate-900">ASKEVA Platform Support</h1>
          <p className="text-sm text-slate-600 mt-0.5">
            Raise and track software support requests directly with the ASKEVA Platform Support team.
          </p>
        </div>
        <Button leftIcon={<Plus className="w-4 h-4" />} onClick={() => setRaiseOpen(true)}>
          Raise Platform Support Ticket
        </Button>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
        <div className="p-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
            <Headphones className="w-4 h-4 text-brand-600" />
            <span>Your ASKEVA Software Support Tickets</span>
          </div>
          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search your platform support tickets..."
              className="w-full h-9 pl-9 pr-3 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-brand-500"
            />
          </div>
        </div>
        {myPlatformTickets.length === 0 ? (
          <div className="p-10 text-center text-xs text-slate-500">
            No ASKEVA Platform Support tickets raised yet.
          </div>
        ) : (
          <div className="divide-y divide-slate-100 text-xs">
            {myPlatformTickets.map((tk) => (
              <div key={tk.id} className="px-5 py-4 flex flex-wrap items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-brand-700">{tk.id}</span>
                    <span className="font-semibold text-slate-900 text-sm">{tk.subject}</span>
                  </div>
                  <div className="text-slate-500">
                    Category: {tk.category || 'Software Issue'} · Assigned: {tk.assignedEmployee || 'Pending'} · {tk.createdAt}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Badge tone={tk.priority === 'HIGH' ? 'rose' : tk.priority === 'MEDIUM' ? 'amber' : 'sky'}>
                    {tk.priority}
                  </Badge>
                  <Badge tone={tk.status === 'Resolved' ? 'emerald' : tk.status === 'In Progress' ? 'indigo' : 'amber'}>
                    {tk.status}
                  </Badge>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <Modal
        open={raiseOpen}
        onClose={() => setRaiseOpen(false)}
        title="Raise ASKEVA Platform Support Ticket"
        description="Submit a software issue or configuration request to the ASKEVA Platform Support team."
      >
        <form onSubmit={handleCreate} className="space-y-4">
          <Input
            label="Subject"
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            placeholder="e.g., Unable to configure WhatsApp webhook"
            required
          />
          <div className="grid grid-cols-2 gap-3">
            <Select
              label="Category"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              options={[
                { value: 'Software Issue', label: 'Software Issue' },
                { value: 'Channel Configuration', label: 'Channel Configuration' },
                { value: 'Billing & Subscription', label: 'Billing & Subscription' },
                { value: 'Account Access', label: 'Account Access' },
              ]}
            />
            <Select
              label="Priority"
              value={priority}
              onChange={(e) => setPriority(e.target.value)}
              options={[
                { value: 'HIGH', label: 'HIGH' },
                { value: 'MEDIUM', label: 'MEDIUM' },
                { value: 'LOW', label: 'LOW' },
              ]}
            />
          </div>
          <Textarea
            label="Description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Describe the ASKEVA Ticketing Tool issue..."
            rows={3}
            required
          />
          <div className="flex justify-end gap-2">
            <Button variant="secondary" type="button" onClick={() => setRaiseOpen(false)}>Cancel</Button>
            <Button variant="primary" type="submit">Submit Ticket</Button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
