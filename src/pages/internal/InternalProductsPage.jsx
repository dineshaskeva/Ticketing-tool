import { useState } from 'react'
import { Edit3, Globe, MoreVertical, Plus, Power, Search } from 'lucide-react'
import { Badge, Button, ConfirmDialog, Dropdown, Input, Modal, Textarea } from '@/components/ui'
import { useAuthStore } from '@/store/authStore'
import { useInternalSupportStore } from '@/store/internalSupportStore'

export default function InternalProductsPage() {
  const currentUser = useAuthStore((s) => s.currentUser)
  const products = useInternalSupportStore((s) => s.products)
  const createProduct = useInternalSupportStore((s) => s.createProduct)
  const updateProduct = useInternalSupportStore((s) => s.updateProduct)
  const toggleProductStatus = useInternalSupportStore((s) => s.toggleProductStatus)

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
    const res = createProduct(form, currentUser)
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
    updateProduct(editTarget.id, editTarget, currentUser)
    setEditTarget(null)
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">ASKEVA Products &amp; Websites</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Manage ASKEVA products and websites supported by the internal L1/L2 support team
          </p>
        </div>
        <Button leftIcon={<Plus className="w-4 h-4" />} onClick={() => setAddOpen(true)}>
          Add Product / Website
        </Button>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-3.5">
        <div className="relative max-w-sm">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search product or URL..."
            className="w-full h-9 pl-9 pr-3 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-brand-500"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filtered.map((prod) => (
          <div key={prod.id} className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-5 space-y-3">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 flex items-center justify-center">
                  <Globe className="w-4 h-4" />
                </div>
                <div>
                  <div className="font-bold text-slate-900 text-sm">{prod.name}</div>
                  <div className="text-xs text-brand-700">{prod.websiteUrl}</div>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Badge tone={prod.status === 'active' ? 'emerald' : 'slate'}>{prod.status}</Badge>
                <Dropdown
                  trigger={
                    <button type="button" className="p-1 rounded-lg hover:bg-slate-100 text-slate-500 cursor-pointer">
                      <MoreVertical className="w-4 h-4" />
                    </button>
                  }
                  items={[
                    { label: 'Edit Product', icon: <Edit3 className="w-4 h-4" />, onClick: () => setEditTarget({ ...prod }) },
                    {
                      label: prod.status === 'active' ? 'Deactivate' : 'Activate',
                      icon: <Power className="w-4 h-4" />,
                      danger: prod.status === 'active',
                      onClick: () => setToggleTarget(prod),
                    },
                  ]}
                />
              </div>
            </div>
            <p className="text-xs text-slate-600">{prod.description || '—'}</p>
            <div className="text-xs text-slate-500 pt-1 border-t border-slate-100">
              Assigned Support Team: <strong className="text-slate-800">{prod.assignedTeam}</strong>
            </div>
          </div>
        ))}
      </div>

      <Modal open={addOpen} onClose={() => setAddOpen(false)} title="Add ASKEVA Product / Website">
        <form onSubmit={handleAdd} className="space-y-4">
          {addError && <div className="p-2.5 rounded-lg bg-rose-50 text-xs text-rose-700">{addError}</div>}
          <Input label="Product Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
          <Input label="Website URL" value={form.websiteUrl} onChange={(e) => setForm({ ...form, websiteUrl: e.target.value })} placeholder="https://askeva.io/..." required />
          <Input label="Assigned Support Team" value={form.assignedTeam} onChange={(e) => setForm({ ...form, assignedTeam: e.target.value })} />
          <Textarea label="Description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} rows={2} />
          <div className="flex justify-end gap-2">
            <Button variant="secondary" type="button" onClick={() => setAddOpen(false)}>Cancel</Button>
            <Button variant="primary" type="submit">Add Product</Button>
          </div>
        </form>
      </Modal>

      <Modal open={Boolean(editTarget)} onClose={() => setEditTarget(null)} title="Edit Product / Website">
        {editTarget && (
          <form onSubmit={handleEdit} className="space-y-4">
            <Input label="Product Name" value={editTarget.name} onChange={(e) => setEditTarget({ ...editTarget, name: e.target.value })} required />
            <Input label="Website URL" value={editTarget.websiteUrl} onChange={(e) => setEditTarget({ ...editTarget, websiteUrl: e.target.value })} required />
            <Input label="Assigned Team" value={editTarget.assignedTeam} onChange={(e) => setEditTarget({ ...editTarget, assignedTeam: e.target.value })} />
            <Textarea label="Description" value={editTarget.description || ''} onChange={(e) => setEditTarget({ ...editTarget, description: e.target.value })} rows={2} />
            <div className="flex justify-end gap-2">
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
          if (toggleTarget) toggleProductStatus(toggleTarget.id, currentUser)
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
