import { useState } from 'react'
import { Edit3, Globe, MoreVertical, Plus, Power, Search } from 'lucide-react'
import { Badge, Button, ConfirmDialog, Dropdown, Input, Modal, Textarea } from '@/components/elements'
import { useDispatch, useSelector } from 'react-redux'
import { createProduct, toggleProductStatus, updateProduct } from '@/redux/slices/internalSupportSlice'

export default function InternalProductsPage() {
  const dispatch = useDispatch()
  const currentUser = useSelector((s) => s.auth.currentUser)
  const products = useSelector((s) => s.internalSupport.products)

  const [search, setSearch] = useState('')
  const [addOpen, setAddOpen] = useState(false)
  const [addError, setAddError] = useState('')
  const [form, setForm] = useState({ name: '', websiteUrl: '', description: '', assignedTeam: 'ASKEVA Web & WhatsApp' })
  const [editTarget, setEditTarget] = useState(null)
  const [toggleTarget, setToggleTarget] = useState(null)

  const filtered = products.filter((p) => {
    const q = search.trim().toLowerCase()
    if (!q) return true
    return p.name.toLowerCase().includes(q) || p.websiteUrl.toLowerCase().includes(q)
  })

  const handleAdd = (e) => {
    e.preventDefault()
    setAddError('')
    const res = dispatch(createProduct(form, currentUser))
    if (!res.ok) {
      setAddError(res.error)
      return
    }
    setForm({ name: '', websiteUrl: '', description: '', assignedTeam: 'ASKEVA Web & WhatsApp' })
    setAddOpen(false)
  }

  const handleEdit = (e) => {
    e.preventDefault()
    if (!editTarget) return
    dispatch(updateProduct(editTarget.id, editTarget, currentUser))
    setEditTarget(null)
  }

  return (
    <div className="stack-lg">
      <div className="stack-column-gap-4 between page-header">
        <div>
          <h1 className="page-title">ASKEVA Products &amp; Websites</h1>
          <p className="text-body text-muted mt-0-5">
            Manage ASKEVA products and websites supported by the internal L1/L2 support team
          </p>
        </div>
        <Button leftIcon={<Plus className="icon-md" />} onClick={() => setAddOpen(true)}>
          Add Product / Website
        </Button>
      </div>

      <div className="toolbar-box">
        <div className="anchor max-w-96">
          <Search className="icon-md text-faint pointer-events-none absolute-left-3 top-2-5" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search product or URL..."
            className="input input-sm full-width-pl-9"
          />
        </div>
      </div>

      <div className="grid-1 gap-4 two-column-grid">
        {filtered.map((prod) => (
          <div key={prod.id} className="stack-sm p-5-bg-surface-shadow rounded-4-border-80">
            <div className="row-top between gap-3">
              <div className="row gap-2-5">
                <div className="row size-9-justify-center text-success-700 bg-success-50 rounded-3 internal-products-icon-box">
                  <Globe className="icon-md" />
                </div>
                <div>
                  <div className="text-body bold text-strong-2">{prod.name}</div>
                  <div className="text-small text-primary-dark">{prod.websiteUrl}</div>
                </div>
              </div>
              <div className="row gap-2">
                <Badge tone={prod.status === 'active' ? 'emerald' : 'slate'}>{prod.status}</Badge>
                <Dropdown
                  trigger={
                    <button type="button" className="text-muted p-1 clickable hover-bg-surface-subtle rounded-2">
                      <MoreVertical className="icon-md" />
                    </button>
                  }
                  items={[
                    { label: 'Edit Product', icon: <Edit3 className="icon-md" />, onClick: () => setEditTarget({ ...prod }) },
                    {
                      label: prod.status === 'active' ? 'Deactivate' : 'Activate',
                      icon: <Power className="icon-md" />,
                      danger: prod.status === 'active',
                      onClick: () => setToggleTarget(prod),
                    },
                  ]}
                />
              </div>
            </div>
            <p className="text-small text-secondary">{prod.description || '—'}</p>
            <div className="text-small text-muted pad-top border-top-light">
              Assigned Support Team: <strong className="text-title">{prod.assignedTeam}</strong>
            </div>
          </div>
        ))}
      </div>

      <Modal open={addOpen} onClose={() => setAddOpen(false)} title="Add ASKEVA Product / Website">
        <form onSubmit={handleAdd} className="stack-md">
          {addError && <div className="text-small p-2-5 bg-danger-50 text-danger-700 rounded-2">{addError}</div>}
          <Input label="Product Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
          <Input label="Website URL" value={form.websiteUrl} onChange={(e) => setForm({ ...form, websiteUrl: e.target.value })} placeholder="https://askeva.io/..." required />
          <Input label="Assigned Support Team" value={form.assignedTeam} onChange={(e) => setForm({ ...form, assignedTeam: e.target.value })} />
          <Textarea label="Description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} rows={2} />
          <div className="justify-end flex-gap-2">
            <Button variant="secondary" type="button" onClick={() => setAddOpen(false)}>Cancel</Button>
            <Button variant="primary" type="submit">Add Product</Button>
          </div>
        </form>
      </Modal>

      <Modal open={Boolean(editTarget)} onClose={() => setEditTarget(null)} title="Edit Product / Website">
        {editTarget && (
          <form onSubmit={handleEdit} className="stack-md">
            <Input label="Product Name" value={editTarget.name} onChange={(e) => setEditTarget({ ...editTarget, name: e.target.value })} required />
            <Input label="Website URL" value={editTarget.websiteUrl} onChange={(e) => setEditTarget({ ...editTarget, websiteUrl: e.target.value })} required />
            <Input label="Assigned Team" value={editTarget.assignedTeam} onChange={(e) => setEditTarget({ ...editTarget, assignedTeam: e.target.value })} />
            <Textarea label="Description" value={editTarget.description || ''} onChange={(e) => setEditTarget({ ...editTarget, description: e.target.value })} rows={2} />
            <div className="justify-end flex-gap-2">
              <Button variant="secondary" type="button" onClick={() => setEditTarget(null)}>Cancel</Button>
              <Button variant="primary" type="submit">Save Changes</Button>
            </div>
          </form>
        )}
      </Modal>

      <ConfirmDialog
        open={Boolean(toggleTarget)}
        onClose={() => setToggleTarget(null)}
        onConfirm={() => {
          if (toggleTarget) dispatch(toggleProductStatus(toggleTarget.id, currentUser))
          setToggleTarget(null)
        }}
        title={toggleTarget?.status === 'active' ? `Deactivate ${toggleTarget?.name}?` : `Activate ${toggleTarget?.name}?`}
        description="Controls whether new internal support tickets can be associated with this product."
        confirmLabel={toggleTarget?.status === 'active' ? 'Deactivate' : 'Activate'}
        variant={toggleTarget?.status === 'active' ? 'danger' : 'primary'}
      />
    </div>
  )
}
