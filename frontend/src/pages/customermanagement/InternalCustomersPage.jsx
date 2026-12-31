import { useMemo, useState } from 'react'
import { Edit3, Eye, MoreVertical, Plus, Search, Ticket } from 'lucide-react'
import { Badge, Button, Drawer, Dropdown, Input, Select, Table } from '@/components/elements'
import { useDispatch, useSelector } from 'react-redux'
import { createCustomer, createTicket, updateCustomer } from '@/redux/slices/internalSupportSlice'
import { formatDate } from '@/utils/helpers/formatters'
import { AddInternalCustomerModal } from '@/components/modals/customermanagement/AddInternalCustomerModal'
import { EditInternalCustomerModal } from '@/components/modals/customermanagement/EditInternalCustomerModal'
import { CustomerTicketModal } from '@/components/modals/customermanagement/CustomerTicketModal'

const PAGE_SIZE = 6

export default function InternalCustomersPage({ historyView = false }) {
  const dispatch = useDispatch()
  const currentUser = useSelector((s) => s.auth.currentUser)
  const customers = useSelector((s) => s.internalSupport.customers)
  const products = useSelector((s) => s.internalSupport.products)
  const tickets = useSelector((s) => s.internalSupport.tickets)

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
    const res = dispatch(createCustomer(form, currentUser))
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
    dispatch(updateCustomer(editTarget.id, editTarget, currentUser))
    setEditTarget(null)
  }

  const handleCreateTicket = (e) => {
    e.preventDefault()
    if (!ticketForCustomer) return
    dispatch(createTicket(
      {
        customerId: ticketForCustomer.id,
        productId: ticketForCustomer.productId || products[0]?.id,
        subject: tkForm.subject,
        description: tkForm.description,
        priority: tkForm.priority,
        source: tkForm.source,
      },
      currentUser
    ))
    setTkForm({ subject: '', description: '', priority: 'Medium', source: 'Website' })
    setTicketForCustomer(null)
  }

  return (
    <div className="stack-lg">
      <div className="stack-column-gap-4 between page-header">
        <div>
          <h1 className="page-title">
            {historyView ? 'Internal Customer Ticket History' : 'Internal Product Customers'}
          </h1>
          <p className="text-body text-muted mt-0-5">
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
            placeholder="Search customer, email, or company..."
            className="full-width-pl-9"
          />
        </div>
        <Select
          bare
          size="small"
          value={productFilter}
          onChange={(e) => {
            setProductFilter(e.target.value)
            setPage(1)
          }}
        >
          <option value="all">All Products</option>
          {products.map((p) => (
            <option key={p.id} value={p.id}>{p.name}</option>
          ))}
        </Select>
      </div>

      <div className="table-card">
        <div className="table-scroll">
          <Table
            columns={[
              {
                key: 'customer',
                label: 'Customer',
                headerClassName: 'data-cell',
                className: 'data-cell',
                render: (c) => (
                  <><div className="card-title-soft">{c.name}</div>
                  <div className="text-muted">{c.email} {c.phone ? `· ${c.phone}` : ''}</div></>
                ),
              },
              {
                key: 'company',
                label: 'Company',
                headerClassName: 'data-cell',
                className: 'data-cell-body',
                render: (c) => c.companyName || '—',
              },
              {
                key: 'product_website',
                label: 'Product / Website',
                headerClassName: 'data-cell',
                className: 'data-cell-body',
                render: (c) => {
                  const prod = products.find((p) => p.id === c.productId)
                  return prod?.name || '—'
                },
              },
              {
                key: 'tickets',
                label: 'Tickets',
                headerClassName: 'data-cell',
                className: 'text-semibold-title data-cell',
                render: (c) => {
                  const custTickets = tickets.filter((t) => t.customerId === c.id)
                  return custTickets.length
                },
              },
              {
                key: 'status',
                label: 'Status',
                headerClassName: 'data-cell',
                className: 'data-cell',
                render: (c) => <Badge tone={c.status === 'active' ? 'emerald' : 'slate'}>{c.status}</Badge>,
              },
              {
                key: 'actions',
                label: 'Actions',
                headerClassName: 'text-right data-cell',
                className: 'text-right data-cell',
                render: (c) => (
                  <Dropdown
                    trigger={
                      <Button variant="plain" className="p-1-5-rounded-2 text-muted clickable hover-bg-surface-subtle">
                        <MoreVertical className="icon-md" />
                      </Button>
                    }
                    items={[
                      { label: 'View Profile & History', icon: <Eye className="icon-md" />, onClick: () => setViewTarget(c) },
                      isManager && { label: 'Edit Customer', icon: <Edit3 className="icon-md" />, onClick: () => setEditTarget({ ...c }) },
                      isManager && { label: 'Create Ticket for Customer', icon: <Ticket className="icon-md" />, onClick: () => setTicketForCustomer(c) },
                    ].filter(Boolean)}
                  />
                ),
              },
            ]}
            data={paged}
            rowKey="id"
            emptyText="No customers found."
            headerRowClassName="text-small-semibold-body-2 askeva-table-head"
            className="text-small"
          />
        </div>

        <div className="row text-small text-muted between p-3x5 table-footer">
          <span>Showing {paged.length} of {visibleCustomers.length} customer(s)</span>
          <div className="row gap-2">
            <Button variant="secondary" size="sm" disabled={safePage <= 1} onClick={() => setPage((p) => p - 1)}>Previous</Button>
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

      {/* Add Customer Modal */}
      <AddInternalCustomerModal
        products={products}
        addOpen={addOpen}
        setAddOpen={setAddOpen}
        addError={addError}
        form={form}
        setForm={setForm}
        handleAdd={handleAdd}
      />

      {/* Edit Customer Modal */}
      <EditInternalCustomerModal
        products={products}
        editTarget={editTarget}
        setEditTarget={setEditTarget}
        handleEdit={handleEdit}
      />

      {/* Customer Profile & Ticket History Drawer */}
      <Drawer open={Boolean(viewTarget)} onClose={() => setViewTarget(null)} title={viewTarget?.name || 'Customer Profile'}>
        {viewTarget && (
          <div className="stack-md text-small">
            <div className="field-stack rounded-3-border p-3-5 bg-surface-muted">
              <div><span className="text-faint">Email:</span> <strong>{viewTarget.email}</strong></div>
              <div><span className="text-faint">Phone:</span> <strong>{viewTarget.phone || '—'}</strong></div>
              <div><span className="text-faint">Company:</span> <strong>{viewTarget.companyName || '—'}</strong></div>
              <div><span className="text-faint">Created:</span> <strong>{formatDate(viewTarget.createdAt)}</strong></div>
            </div>
            <div className="text-semibold-title">Ticket History</div>
            <div className="stack-xs">
              {tickets.filter((t) => t.customerId === viewTarget.id).map((t) => (
                <div key={t.id} className="stack-tight rounded-3-border p-3">
                  <div className="between flex">
                    <span className="text-semibold text-primary-dark">{t.id}</span>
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
      <CustomerTicketModal
        ticketForCustomer={ticketForCustomer}
        setTicketForCustomer={setTicketForCustomer}
        tkForm={tkForm}
        setTkForm={setTkForm}
        handleCreateTicket={handleCreateTicket}
      />
    </div>
  )
}
