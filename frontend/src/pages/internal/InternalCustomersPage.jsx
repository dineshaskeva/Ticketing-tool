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
    <div className="stack-lg">
      <div className="page-header">
        <div>
          <h1 className="page-title">
            {historyView ? 'Internal Customer Ticket History' : 'Internal Product Customers'}
          </h1>
          <p className="page-subtitle">
            {isL1
              ? 'Permitted contacts for tickets assigned to you'
              : 'Customers across ASKEVA websites & products (separate from SaaS tenant customers)'}
          </p>
        </div>
        {isManager && (
          <Button leftIcon={<Plus className="icon-md" />} onClick={() => setAddOpen(true)}>
            Add Customer
          </Button>
        )}
      </div>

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
            placeholder="Search customer, email, or company..."
            className="search-input"
          />
        </div>
        <select
          value={productFilter}
          onChange={(e) => {
            setProductFilter(e.target.value)
            setPage(1)
          }}
          className="filter-select-plain"
        >
          <option value="all">All Products</option>
          {products.map((p) => (
            <option key={p.id} value={p.id}>{p.name}</option>
          ))}
        </select>
      </div>

      <div className="table-card">
        <div className="table-scroll">
          <table className="data-table">
            <thead>
              <tr className="text-small-semibold-body-2 askeva-table-head">
                <th className="data-cell">Customer</th>
                <th className="data-cell">Company</th>
                <th className="data-cell">Product / Website</th>
                <th className="data-cell">Tickets</th>
                <th className="data-cell">Status</th>
                <th className="data-cell-right">Actions</th>
              </tr>
            </thead>
            <tbody className="table-body">
              {paged.length === 0 ? (
                <tr>
                  <td colSpan={6} className="table-empty">No customers found.</td>
                </tr>
              ) : (
                paged.map((c) => {
                  const prod = products.find((p) => p.id === c.productId)
                  const custTickets = tickets.filter((t) => t.customerId === c.id)
                  return (
                    <tr key={c.id} className="data-row">
                      <td className="data-cell">
                        <div className="card-title-soft">{c.name}</div>
                        <div className="text-muted">{c.email} {c.phone ? `· ${c.phone}` : ''}</div>
                      </td>
                      <td className="data-cell-body">{c.companyName || '—'}</td>
                      <td className="data-cell-body">{prod?.name || '—'}</td>
                      <td className="internal-customers-table-cell">{custTickets.length}</td>
                      <td className="data-cell">
                        <Badge tone={c.status === 'active' ? 'emerald' : 'slate'}>{c.status}</Badge>
                      </td>
                      <td className="data-cell-right">
                        <Dropdown
                          trigger={
                            <button type="button" className="icon-button-plain">
                              <MoreVertical className="icon-md" />
                            </button>
                          }
                          items={[
                            { label: 'View Profile & History', icon: <Eye className="icon-md" />, onClick: () => setViewTarget(c) },
                            isManager && { label: 'Edit Customer', icon: <Edit3 className="icon-md" />, onClick: () => setEditTarget({ ...c }) },
                            isManager && { label: 'Create Ticket for Customer', icon: <Ticket className="icon-md" />, onClick: () => setTicketForCustomer(c) },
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

        <div className="table-footer">
          <span>Showing {paged.length} of {visibleCustomers.length} customer(s)</span>
          <div className="row">
            <Button variant="secondary" size="sm" disabled={safePage <= 1} onClick={() => setPage((p) => p - 1)}>Previous</Button>
            <span className="text-medium-weight-body">Page {safePage} of {totalPages}</span>
            <Button variant="secondary" size="sm" disabled={safePage >= totalPages} onClick={() => setPage((p) => p + 1)}>Next</Button>
          </div>
        </div>
      </div>

      {/* Add Customer Modal */}
      <Modal open={addOpen} onClose={() => setAddOpen(false)} title="Add Internal Customer">
        <form onSubmit={handleAdd} className="stack-md">
          {addError && <div className="form-error">{addError}</div>}
          <div className="form-grid">
            <Input label="Customer Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
            <Input label="Email" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required />
          </div>
          <div className="form-grid">
            <Input label="Phone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
            <Input label="Company Name" value={form.companyName} onChange={(e) => setForm({ ...form, companyName: e.target.value })} />
          </div>
          <Select
            label="Associated Product / Website"
            value={form.productId}
            onChange={(e) => setForm({ ...form, productId: e.target.value })}
            options={products.map((p) => ({ value: p.id, label: p.name }))}
          />
          <div className="form-actions">
            <Button variant="secondary" type="button" onClick={() => setAddOpen(false)}>Cancel</Button>
            <Button variant="primary" type="submit">Create Customer</Button>
          </div>
        </form>
      </Modal>

      {/* Edit Customer Modal */}
      <Modal open={Boolean(editTarget)} onClose={() => setEditTarget(null)} title="Edit Internal Customer">
        {editTarget && (
          <form onSubmit={handleEdit} className="stack-md">
            <Input label="Customer Name" value={editTarget.name} onChange={(e) => setEditTarget({ ...editTarget, name: e.target.value })} required />
            <Input label="Phone" value={editTarget.phone || ''} onChange={(e) => setEditTarget({ ...editTarget, phone: e.target.value })} />
            <Input label="Company Name" value={editTarget.companyName || ''} onChange={(e) => setEditTarget({ ...editTarget, companyName: e.target.value })} />
            <Select
              label="Product / Website"
              value={editTarget.productId}
              onChange={(e) => setEditTarget({ ...editTarget, productId: e.target.value })}
              options={products.map((p) => ({ value: p.id, label: p.name }))}
            />
            <div className="form-actions">
              <Button variant="secondary" type="button" onClick={() => setEditTarget(null)}>Cancel</Button>
              <Button variant="primary" type="submit">Save Changes</Button>
            </div>
          </form>
        )}
      </Modal>

      {/* Customer Profile & Ticket History Drawer */}
      <Drawer open={Boolean(viewTarget)} onClose={() => setViewTarget(null)} title={viewTarget?.name || 'Customer Profile'}>
        {viewTarget && (
          <div className="form-stack">
            <div className="info-panel-stack">
              <div><span className="text-faint">Email:</span> <strong>{viewTarget.email}</strong></div>
              <div><span className="text-faint">Phone:</span> <strong>{viewTarget.phone || '—'}</strong></div>
              <div><span className="text-faint">Company:</span> <strong>{viewTarget.companyName || '—'}</strong></div>
              <div><span className="text-faint">Created:</span> <strong>{formatDate(viewTarget.createdAt)}</strong></div>
            </div>
            <div className="text-semibold-title">Ticket History</div>
            <div className="stack-xs">
              {tickets.filter((t) => t.customerId === viewTarget.id).map((t) => (
                <div key={t.id} className="outline-panel">
                  <div className="split-row">
                    <span className="text-semibold-primary-dark">{t.id}</span>
                    <Badge tone="emerald">{t.status}</Badge>
                  </div>
                  <div className="text-medium-weight-strong">{t.subject}</div>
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
        <form onSubmit={handleCreateTicket} className="stack-md">
          <Input label="Subject" value={tkForm.subject} onChange={(e) => setTkForm({ ...tkForm, subject: e.target.value })} required />
          <Textarea label="Description" value={tkForm.description} onChange={(e) => setTkForm({ ...tkForm, description: e.target.value })} rows={3} />
          <div className="half-grid">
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
          <div className="form-actions">
            <Button variant="secondary" type="button" onClick={() => setTicketForCustomer(null)}>Cancel</Button>
            <Button variant="primary" type="submit">Create Ticket</Button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
