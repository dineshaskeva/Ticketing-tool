import { useMemo, useState } from 'react'
import { Edit3, Eye, MoreVertical, Plus, Search, Ticket } from 'lucide-react'
import { Badge, Button, Drawer, Dropdown, Input, Modal, Select, Textarea } from '@/components/ui'
import { useAuthStore } from '@/store/authStore'
import { INTERNAL_PRIORITIES, INTERNAL_SOURCES, useInternalSupportStore } from '@/store/internalSupportStore'
import { formatDate } from '@/utils/helpers/formatters'

const PAGE_SIZE = 6

export default function InternalCustomersPage({ historyView = false }) {
  const currentUser = useAuthStore((s) => s.currentUser)
  const customers = useInternalSupportStore((s) => s.customers)
  const products = useInternalSupportStore((s) => s.products)
  const tickets = useInternalSupportStore((s) => s.tickets)
  const createCustomer = useInternalSupportStore((s) => s.createCustomer)
  const updateCustomer = useInternalSupportStore((s) => s.updateCustomer)
  const createTicket = useInternalSupportStore((s) => s.createTicket)

  const isManager = ['INTERNAL_SUPPORT_MANAGER', 'INTERNAL_SUPPORT'].includes(currentUser?.role)
  const isL1 = currentUser?.role === 'INTERNAL_SUPPORT_L1'

  const [search, setSearch] = useState('')
  const [productFilter, setProductFilter] = useState('all')
  const [page, setPage] = useState(1)

  const [addOpen, setAddOpen] = useState(false)
  const [addError, setAddError] = useState('')
  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    companyName: '',
    productId: products[0]?.id || '',
    status: 'active',
  })

  const [editTarget, setEditTarget] = useState(null)
  const [viewTarget, setViewTarget] = useState(null)

  const [ticketForCustomer, setTicketForCustomer] = useState(null)
  const [tkForm, setTkForm] = useState({ subject: '', description: '', priority: 'Medium', source: 'Website' })

  const visibleCustomers = useMemo(() => {
    const base = isL1
      ? customers.filter((c) =>
          tickets.some((t) => t.customerId === c.id && t.assigneeId === currentUser?.id)
        )
      : customers

    const q = search.trim().toLowerCase()
    return base.filter((c) => {
      if (productFilter !== 'all' && c.productId !== productFilter) return false
      if (!q) return true
      return (
        c.name.toLowerCase().includes(q) ||
        c.email.toLowerCase().includes(q) ||
        (c.companyName || '').toLowerCase().includes(q)
      )
    })
  }, [customers, tickets, isL1, currentUser, productFilter, search])

  const totalPages = Math.max(1, Math.ceil(visibleCustomers.length / PAGE_SIZE))
  const safePage = Math.min(page, totalPages)
  const paged = visibleCustomers.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE)

  const handleAdd = (e) => {
    e.preventDefault()
    setAddError('')
    const res = createCustomer(form, currentUser)
    if (!res.ok) {
      setAddError(res.error)
      return
    }
    setForm({ name: '', email: '', phone: '', companyName: '', productId: products[0]?.id || '', status: 'active' })
    setAddOpen(false)
  }

  const handleEdit = (e) => {
    e.preventDefault()
    if (!editTarget) return
    updateCustomer(editTarget.id, editTarget, currentUser)
    setEditTarget(null)
  }

  const handleCreateTicket = (e) => {
    e.preventDefault()
    if (!ticketForCustomer) return
    createTicket(
      {
        customerId: ticketForCustomer.id,
        productId: ticketForCustomer.productId || products[0]?.id,
        subject: tkForm.subject,
        description: tkForm.description,
        priority: tkForm.priority,
        source: tkForm.source,
      },
      currentUser
    )
    setTkForm({ subject: '', description: '', priority: 'Medium', source: 'Website' })
    setTicketForCustomer(null)
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            {historyView ? 'Internal Customer Ticket History' : 'Internal Product Customers'}
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            {isL1
              ? 'Permitted contacts for tickets assigned to you'
              : 'Customers across ASKEVA websites & products (separate from SaaS tenant customers)'}
          </p>
        </div>
        {isManager && (
          <Button leftIcon={<Plus className="w-4 h-4" />} onClick={() => setAddOpen(true)}>
            Add Customer
          </Button>
        )}
      </div>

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
            placeholder="Search customer, email, or company..."
            className="w-full h-9 pl-9 pr-3 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-brand-500"
          />
        </div>
        <select
          value={productFilter}
          onChange={(e) => {
            setProductFilter(e.target.value)
            setPage(1)
          }}
          className="h-9 px-3 rounded-xl border border-slate-200 text-xs bg-white"
        >
          <option value="all">All Products</option>
          {products.map((p) => (
            <option key={p.id} value={p.id}>{p.name}</option>
          ))}
        </select>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="askeva-table-head text-xs font-semibold text-slate-700 border-b border-slate-200">
                <th className="py-3.5 px-4">Customer</th>
                <th className="py-3.5 px-4">Company</th>
                <th className="py-3.5 px-4">Product / Website</th>
                <th className="py-3.5 px-4">Tickets</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {paged.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-slate-500">No customers found.</td>
                </tr>
              ) : (
                paged.map((c) => {
                  const prod = products.find((p) => p.id === c.productId)
                  const custTickets = tickets.filter((t) => t.customerId === c.id)
                  return (
                    <tr key={c.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3.5 px-4">
                        <div className="font-semibold text-slate-900 text-sm">{c.name}</div>
                        <div className="text-slate-500">{c.email} {c.phone ? `· ${c.phone}` : ''}</div>
                      </td>
                      <td className="py-3.5 px-4 text-slate-700">{c.companyName || '—'}</td>
                      <td className="py-3.5 px-4 text-slate-700">{prod?.name || '—'}</td>
                      <td className="py-3.5 px-4 font-semibold text-slate-800">{custTickets.length}</td>
                      <td className="py-3.5 px-4">
                        <Badge tone={c.status === 'active' ? 'emerald' : 'slate'}>{c.status}</Badge>
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <Dropdown
                          trigger={
                            <button type="button" className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500 cursor-pointer">
                              <MoreVertical className="w-4 h-4" />
                            </button>
                          }
                          items={[
                            { label: 'View Profile & History', icon: <Eye className="w-4 h-4" />, onClick: () => setViewTarget(c) },
                            isManager && { label: 'Edit Customer', icon: <Edit3 className="w-4 h-4" />, onClick: () => setEditTarget({ ...c }) },
                            isManager && { label: 'Create Ticket for Customer', icon: <Ticket className="w-4 h-4" />, onClick: () => setTicketForCustomer(c) },
                          ].filter(Boolean)}
                        />
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>

        <div className="px-5 py-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
          <span>Showing {paged.length} of {visibleCustomers.length} customer(s)</span>
          <div className="flex items-center gap-2">
            <Button variant="secondary" size="sm" disabled={safePage <= 1} onClick={() => setPage((p) => p - 1)}>Previous</Button>
            <span className="font-medium text-slate-700">Page {safePage} of {totalPages}</span>
            <Button variant="secondary" size="sm" disabled={safePage >= totalPages} onClick={() => setPage((p) => p + 1)}>Next</Button>
          </div>
        </div>
      </div>

      {/* Add Customer Modal */}
      <Modal open={addOpen} onClose={() => setAddOpen(false)} title="Add Internal Customer">
        <form onSubmit={handleAdd} className="space-y-4">
          {addError && <div className="p-2.5 rounded-lg bg-rose-50 text-xs text-rose-700">{addError}</div>}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input label="Customer Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
            <Input label="Email" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input label="Phone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
            <Input label="Company Name" value={form.companyName} onChange={(e) => setForm({ ...form, companyName: e.target.value })} />
          </div>
          <Select
            label="Associated Product / Website"
            value={form.productId}
            onChange={(e) => setForm({ ...form, productId: e.target.value })}
            options={products.map((p) => ({ value: p.id, label: p.name }))}
          />
          <div className="flex justify-end gap-2">
            <Button variant="secondary" type="button" onClick={() => setAddOpen(false)}>Cancel</Button>
            <Button variant="primary" type="submit">Create Customer</Button>
          </div>
        </form>
      </Modal>

      {/* Edit Customer Modal */}
      <Modal open={Boolean(editTarget)} onClose={() => setEditTarget(null)} title="Edit Internal Customer">
        {editTarget && (
          <form onSubmit={handleEdit} className="space-y-4">
            <Input label="Customer Name" value={editTarget.name} onChange={(e) => setEditTarget({ ...editTarget, name: e.target.value })} required />
            <Input label="Phone" value={editTarget.phone || ''} onChange={(e) => setEditTarget({ ...editTarget, phone: e.target.value })} />
            <Input label="Company Name" value={editTarget.companyName || ''} onChange={(e) => setEditTarget({ ...editTarget, companyName: e.target.value })} />
            <Select
              label="Product / Website"
              value={editTarget.productId}
              onChange={(e) => setEditTarget({ ...editTarget, productId: e.target.value })}
              options={products.map((p) => ({ value: p.id, label: p.name }))}
            />
            <div className="flex justify-end gap-2">
              <Button variant="secondary" type="button" onClick={() => setEditTarget(null)}>Cancel</Button>
              <Button variant="primary" type="submit">Save Changes</Button>
            </div>
          </form>
        )}
      </Modal>

      {/* Customer Profile & Ticket History Drawer */}
      <Drawer open={Boolean(viewTarget)} onClose={() => setViewTarget(null)} title={viewTarget?.name || 'Customer Profile'}>
        {viewTarget && (
          <div className="space-y-4 text-xs">
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
              <div><span className="text-slate-400">Email:</span> <strong>{viewTarget.email}</strong></div>
              <div><span className="text-slate-400">Phone:</span> <strong>{viewTarget.phone || '—'}</strong></div>
              <div><span className="text-slate-400">Company:</span> <strong>{viewTarget.companyName || '—'}</strong></div>
              <div><span className="text-slate-400">Created:</span> <strong>{formatDate(viewTarget.createdAt)}</strong></div>
            </div>
            <div className="font-semibold text-slate-800">Ticket History</div>
            <div className="space-y-2">
              {tickets.filter((t) => t.customerId === viewTarget.id).map((t) => (
                <div key={t.id} className="p-3 rounded-xl border border-slate-200 space-y-1">
                  <div className="flex justify-between">
                    <span className="font-semibold text-brand-700">{t.id}</span>
                    <Badge tone="emerald">{t.status}</Badge>
                  </div>
                  <div className="font-medium text-slate-900">{t.subject}</div>
                </div>
              ))}
            </div>
          </div>
        )}
      </Drawer>

      {/* Create Ticket on Behalf of Customer */}
      <Modal
        open={Boolean(ticketForCustomer)}
        onClose={() => setTicketForCustomer(null)}
        title={`New Ticket for ${ticketForCustomer?.name || ''}`}
      >
        <form onSubmit={handleCreateTicket} className="space-y-4">
          <Input label="Subject" value={tkForm.subject} onChange={(e) => setTkForm({ ...tkForm, subject: e.target.value })} required />
          <Textarea label="Description" value={tkForm.description} onChange={(e) => setTkForm({ ...tkForm, description: e.target.value })} rows={3} />
          <div className="grid grid-cols-2 gap-3">
            <Select
              label="Priority"
              value={tkForm.priority}
              onChange={(e) => setTkForm({ ...tkForm, priority: e.target.value })}
              options={INTERNAL_PRIORITIES.map((p) => ({ value: p, label: p }))}
            />
            <Select
              label="Source"
              value={tkForm.source}
              onChange={(e) => setTkForm({ ...tkForm, source: e.target.value })}
              options={INTERNAL_SOURCES.map((s) => ({ value: s, label: s }))}
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" type="button" onClick={() => setTicketForCustomer(null)}>Cancel</Button>
            <Button variant="primary" type="submit">Create Ticket</Button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
