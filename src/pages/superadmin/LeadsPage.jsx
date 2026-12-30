import { useMemo, useState } from 'react'
import {
  ArrowRightCircle,
  CheckCircle2,
  Edit3,
  Eye,
  MoreVertical,
  Plus,
  Search,
  Trash2,
} from 'lucide-react'
import {
  Badge,
  Button,
  ConfirmDialog,
  Dropdown,
  Input,
  Modal,
  Select,
  Textarea,
} from '@/components/ui'
import { usePlatformStore } from '@/store/platformStore'
import { formatDate } from '@/utils/formatters'

const LEAD_STATUSES = ['New', 'Contacted', 'Qualified', 'Converted', 'Lost']
const DEFAULT_LEAD_SOURCES = [
  'Referral',
  'Partner',
  'WhatsApp Business',
  'Social Media'
]
const PAGE_SIZE = 6

const STATUS_TONE = {
  New: 'sky',
  Contacted: 'amber',
  Qualified: 'indigo',
  Converted: 'emerald',
  Lost: 'rose',
}

export default function LeadsPage() {
  const leads = usePlatformStore((s) => s.leads)
  const plans = usePlatformStore((s) => s.plans)
  const addLead = usePlatformStore((s) => s.addLead)
  const updateLead = usePlatformStore((s) => s.updateLead)
  const deleteLead = usePlatformStore((s) => s.deleteLead)
  const convertLeadToTenant = usePlatformStore((s) => s.convertLeadToTenant)

  const [search, setSearch] = useState('')
  const [leadSources, setLeadSources] = useState(DEFAULT_LEAD_SOURCES)
  const [newSourceInput, setNewSourceInput] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [sourceFilter, setSourceFilter] = useState('all')
  const [page, setPage] = useState(1)

  const [addOpen, setAddOpen] = useState(false)
  const [formError, setFormError] = useState('')
  const [form, setForm] = useState({
    businessName: '',
    contactPerson: '',
    email: '',
    phone: '',
    leadSource: 'Website Demo',
    status: 'New',
    followUpDate: '',
    remarks: '',
  })

  const [viewTarget, setViewTarget] = useState(null)
  const [editTarget, setEditTarget] = useState(null)
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [convertTarget, setConvertTarget] = useState(null)
  const [convertPlanId, setConvertPlanId] = useState(plans[1]?.id || 'plan-growth')
  const [convertError, setConvertError] = useState('')

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return (leads || []).filter((l) => {
      if (statusFilter !== 'all' && l.status !== statusFilter) return false
      if (sourceFilter !== 'all' && l.leadSource !== sourceFilter) return false
      if (!q) return true
      return (
        l.businessName.toLowerCase().includes(q) ||
        l.contactPerson.toLowerCase().includes(q) ||
        l.email.toLowerCase().includes(q)
      )
    })
  }, [leads, search, statusFilter, sourceFilter])

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const safePage = Math.min(page, totalPages)
  const paged = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE)

  const handleAdd = (e) => {
    e.preventDefault()
    setFormError('')
    const res = addLead(form)
    if (!res.ok) {
      setFormError(res.error)
      return
    }
    setForm({
      businessName: '',
      contactPerson: '',
      email: '',
      phone: '',
      leadSource: 'Website Demo',
      status: 'New',
      followUpDate: '',
      remarks: '',
    })
    setAddOpen(false)
  }

  const handleEditSave = (e) => {
    e.preventDefault()
    if (!editTarget) return
    updateLead(editTarget.id, editTarget)
    setEditTarget(null)
  }

  const handleConvert = (e) => {
    e.preventDefault()
    if (!convertTarget) return
    setConvertError('')
    const res = convertLeadToTenant(convertTarget.id, { planId: convertPlanId })
    if (!res.ok) {
      setConvertError(res.error)
      return
    }
    setConvertTarget(null)
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <div className="text-xs text-slate-500 mb-1">
            Super Admin <span className="mx-1.5 text-slate-300">/</span>{' '}
            <span className="text-slate-800 font-medium">Leads Pipeline</span>
          </div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            SaaS Leads Pipeline
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Track inbound organization leads and convert qualified businesses into 14-day trial tenants
          </p>
        </div>

        <Button
          leftIcon={<Plus className="w-4 h-4" />}
          onClick={() => {
            setFormError('')
            setAddOpen(true)
          }}
        >
          Add Lead
        </Button>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-3.5 flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value)
              setPage(1)
            }}
            placeholder="Search business, contact, or email..."
            className="w-full h-9 pl-9 pr-3 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-brand-500"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value)
            setPage(1)
          }}
          className="h-9 px-3 rounded-xl border border-slate-200 text-xs bg-white"
        >
          <option value="all">All Statuses</option>
          {LEAD_STATUSES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
        <select
          value={sourceFilter}
          onChange={(e) => {
            setSourceFilter(e.target.value)
            setPage(1)
          }}
          className="h-9 px-3 rounded-xl border border-slate-200 text-xs bg-white"
        >
          <option value="all">All Sources</option>
          {leadSources.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="askeva-table-head text-xs font-semibold text-slate-700 border-b border-slate-200">
                <th className="py-3.5 px-5">Business</th>
                <th className="py-3.5 px-5">Contact Person</th>
                <th className="py-3.5 px-5">Source</th>
                <th className="py-3.5 px-5">Status</th>
                <th className="py-3.5 px-5">Follow-Up</th>
                <th className="py-3.5 px-5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {paged.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-slate-500">
                    No leads match your filters.
                  </td>
                </tr>
              ) : (
                paged.map((l) => (
                  <tr key={l.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3.5 px-5">
                      <div className="font-semibold text-slate-900 text-sm">{l.businessName}</div>
                      <div className="text-slate-500 truncate max-w-[220px]">{l.remarks || '—'}</div>
                    </td>
                    <td className="py-3.5 px-5">
                      <div className="font-medium text-slate-900">{l.contactPerson}</div>
                      <div className="text-slate-500">
                        {l.email} {l.phone ? `· ${l.phone}` : ''}
                      </div>
                    </td>
                    <td className="py-3.5 px-5 text-slate-700">{l.leadSource}</td>
                    <td className="py-3.5 px-5">
                      <Badge tone={STATUS_TONE[l.status] || 'slate'}>{l.status}</Badge>
                    </td>
                    <td className="py-3.5 px-5 text-slate-600 whitespace-nowrap">
                      {l.followUpDate ? formatDate(l.followUpDate) : '—'}
                    </td>
                    <td className="py-3.5 px-5 text-right whitespace-nowrap">
                      <Dropdown
                        trigger={
                          <button
                            type="button"
                            aria-label={`Actions for ${l.businessName}`}
                            className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500 hover:text-slate-900 cursor-pointer"
                          >
                            <MoreVertical className="w-4 h-4" />
                          </button>
                        }
                        items={[
                          {
                            label: 'View Lead',
                            icon: <Eye className="w-4 h-4" />,
                            onClick: () => setViewTarget(l),
                          },
                          {
                            label: 'Edit Lead',
                            icon: <Edit3 className="w-4 h-4" />,
                            onClick: () => setEditTarget({ ...l }),
                          },
                          !l.convertedTenantId && {
                            label: 'Convert to Tenant',
                            icon: <ArrowRightCircle className="w-4 h-4" />,
                            onClick: () => {
                              setConvertError('')
                              setConvertTarget(l)
                            },
                          },
                          { divider: true },
                          {
                            label: 'Delete Lead',
                            icon: <Trash2 className="w-4 h-4" />,
                            danger: true,
                            onClick: () => setDeleteTarget(l),
                          },
                        ].filter(Boolean)}
                      />
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="px-5 py-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
          <span>
            Showing {paged.length} of {filtered.length} lead(s)
          </span>
          <div className="flex items-center gap-2">
            <Button
              variant="secondary"
              size="sm"
              disabled={safePage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
            >
              Previous
            </Button>
            <span className="font-medium text-slate-700">
              Page {safePage} of {totalPages}
            </span>
            <Button
              variant="secondary"
              size="sm"
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            >
              Next
            </Button>
          </div>
        </div>
      </div>

      {/* Add Lead Modal */}
      <Modal open={addOpen} onClose={() => setAddOpen(false)} title="Add SaaS Lead">
        <form onSubmit={handleAdd} className="space-y-4">
          {formError && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700">
              {formError}
            </div>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label="Business Name"
              value={form.businessName}
              onChange={(e) => setForm({ ...form, businessName: e.target.value })}
              required
            />
            <Input
              label="Contact Person"
              value={form.contactPerson}
              onChange={(e) => setForm({ ...form, contactPerson: e.target.value })}
              required
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label="Email"
              type="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              required
            />
            <Input
              label="Phone"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="space-y-2">
              <Select
                label="Lead Source"
                value={form.leadSource}
                onChange={(e) => setForm({ ...form, leadSource: e.target.value })}
                options={leadSources.map((s) => ({ value: s, label: s }))}
              />
              <div className="flex items-center gap-1.5">
                <input
                  type="text"
                  value={newSourceInput}
                  onChange={(e) => setNewSourceInput(e.target.value)}
                  placeholder="Add lead source..."
                  className="flex-1 h-8 px-2.5 rounded-lg border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-brand-500"
                />
                <Button
                  type="button"
                  size="sm"
                  variant="secondary"
                  onClick={() => {
                    const clean = newSourceInput.trim()
                    if (!clean) return
                    if (!leadSources.some((s) => s.toLowerCase() === clean.toLowerCase())) {
                      setLeadSources((prev) => [...prev, clean])
                    }
                    setForm((prev) => ({ ...prev, leadSource: clean }))
                    setNewSourceInput('')
                  }}
                >
                  Add
                </Button>
              </div>
            </div>
            <Select
              label="Status"
              value={form.status}
              onChange={(e) => setForm({ ...form, status: e.target.value })}
              options={LEAD_STATUSES.filter((s) => s !== 'Converted').map((s) => ({ value: s, label: s }))}
            />
            <Input
              label="Follow-Up Date"
              type="date"
              value={form.followUpDate}
              onChange={(e) => setForm({ ...form, followUpDate: e.target.value })}
            />
          </div>
          <Textarea
            label="Remarks"
            value={form.remarks}
            onChange={(e) => setForm({ ...form, remarks: e.target.value })}
            rows={2}
          />
          <div className="flex justify-end gap-2">
            <Button variant="secondary" type="button" onClick={() => setAddOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" type="submit">
              Save Lead
            </Button>
          </div>
        </form>
      </Modal>

      {/* View Lead Modal */}
      <Modal open={Boolean(viewTarget)} onClose={() => setViewTarget(null)} title={viewTarget?.businessName || 'Lead Details'}>
        {viewTarget && (
          <div className="space-y-2.5 text-xs">
            <div><span className="text-slate-400">Contact Person:</span> <strong>{viewTarget.contactPerson}</strong></div>
            <div><span className="text-slate-400">Email:</span> <strong>{viewTarget.email}</strong></div>
            <div><span className="text-slate-400">Phone:</span> <strong>{viewTarget.phone || '—'}</strong></div>
            <div><span className="text-slate-400">Source:</span> <strong>{viewTarget.leadSource}</strong></div>
            <div><span className="text-slate-400">Status:</span> <strong>{viewTarget.status}</strong></div>
            <div><span className="text-slate-400">Follow-up:</span> <strong>{viewTarget.followUpDate || '—'}</strong></div>
            <div><span className="text-slate-400">Remarks:</span> <p className="mt-1 text-slate-700">{viewTarget.remarks || '—'}</p></div>
          </div>
        )}
      </Modal>

      {/* Edit Lead Modal */}
      <Modal open={Boolean(editTarget)} onClose={() => setEditTarget(null)} title="Edit Lead">
        {editTarget && (
          <form onSubmit={handleEditSave} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Input
                label="Business Name"
                value={editTarget.businessName}
                onChange={(e) => setEditTarget({ ...editTarget, businessName: e.target.value })}
                required
              />
              <Input
                label="Contact Person"
                value={editTarget.contactPerson}
                onChange={(e) => setEditTarget({ ...editTarget, contactPerson: e.target.value })}
                required
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <Select
                label="Source"
                value={editTarget.leadSource}
                onChange={(e) => setEditTarget({ ...editTarget, leadSource: e.target.value })}
                options={leadSources.map((s) => ({ value: s, label: s }))}
              />
              <Select
                label="Status"
                value={editTarget.status}
                onChange={(e) => setEditTarget({ ...editTarget, status: e.target.value })}
                options={LEAD_STATUSES.map((s) => ({ value: s, label: s }))}
              />
              <Input
                label="Follow-Up Date"
                type="date"
                value={editTarget.followUpDate || ''}
                onChange={(e) => setEditTarget({ ...editTarget, followUpDate: e.target.value })}
              />
            </div>
            <Textarea
              label="Remarks"
              value={editTarget.remarks || ''}
              onChange={(e) => setEditTarget({ ...editTarget, remarks: e.target.value })}
              rows={2}
            />
            <div className="flex justify-end gap-2">
              <Button variant="secondary" type="button" onClick={() => setEditTarget(null)}>
                Cancel
              </Button>
              <Button variant="primary" type="submit">
                Update Lead
              </Button>
            </div>
          </form>
        )}
      </Modal>

      {/* Convert Qualified Lead to Tenant Modal */}
      <Modal
        open={Boolean(convertTarget)}
        onClose={() => setConvertTarget(null)}
        title="Convert Lead to 14-Day Trial Tenant"
        description={`Onboard ${convertTarget?.businessName} and create Business Owner login for ${convertTarget?.email}.`}
      >
        {convertTarget && (
          <form onSubmit={handleConvert} className="space-y-4">
            {convertError && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 font-medium">
                {convertError}
              </div>
            )}
            <Select
              label="Select Initial 14-Day Trial Plan"
              value={convertPlanId}
              onChange={(e) => setConvertPlanId(e.target.value)}
              options={plans.map((p) => ({ value: p.id, label: p.name }))}
            />
            <div className="flex justify-end gap-2">
              <Button variant="secondary" type="button" onClick={() => setConvertTarget(null)}>
                Cancel
              </Button>
              <Button variant="primary" type="submit" leftIcon={<CheckCircle2 className="w-4 h-4" />}>
                Convert &amp; Onboard
              </Button>
            </div>
          </form>
        )}
      </Modal>

      {/* Delete Lead Confirmation */}
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) deleteLead(deleteTarget.id)
          setDeleteTarget(null)
        }}
        title={`Delete lead ${deleteTarget?.businessName}?`}
        description="This action cannot be undone."
        confirmLabel="Delete Lead"
        variant="danger"
      />
    </div>
  )
}
