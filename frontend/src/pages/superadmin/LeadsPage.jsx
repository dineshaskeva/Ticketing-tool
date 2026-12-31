import { useMemo, useState } from 'react'
import {
  ArrowRightCircle,
  CheckCircle2,
  ChevronDown,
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
import { formatDate } from '@/utils/helpers/formatters'

const LEAD_STATUSES = [
  'New',
  'Existing Employee',
  'WhatsApp Leads',
  'Contacted',
  'Qualified',
  'Converted',
  'Lost',
]
const DEFAULT_LEAD_SOURCES = [
  'Referral',
  'Partner',
  'WhatsApp Business',
  'Social Media',
]
const PAGE_SIZE = 6

const STATUS_TONE = {
  New: 'sky',
  'Existing Employee': 'purple',
  'WhatsApp Leads': 'emerald',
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
  const [sourceDropdownOpen, setSourceDropdownOpen] = useState(false)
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
    leadSource: DEFAULT_LEAD_SOURCES[0],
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
    <div className="stack-lg">
      <div className="page-header">
        <div>
          <div className="stat-label">
            Super Admin <span className="dot-separator">/</span>{' '}
            <span className="text-medium-weight-title">Leads Pipeline</span>
          </div>
          <h1 className="page-title">
            Leads Saas Pipeline
          </h1>
        
        </div>

        <Button
          leftIcon={<Plus className="icon-md" />}
          onClick={() => {
            setFormError('')
            setAddOpen(true)
          }}
        >
          Add Lead
        </Button>
      </div>

      {/* Filters */}
      <div className="toolbar">
        <div className="search-box">
          <Search className="search-icon" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value)
              setPage(1)
            }}
            placeholder="Search business, contact, or email..."
            className="search-input"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value)
            setPage(1)
          }}
          className="filter-select-plain"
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
          className="filter-select-plain"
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
      <div className="table-card">
        <div className="table-scroll">
          <table className="data-table">
            <thead>
              <tr className="text-small-semibold-body-2 askeva-table-head">
                <th className="data-cell-wide">Business</th>
                <th className="data-cell-wide">Contact Person</th>
                <th className="data-cell-wide">Source</th>
                <th className="data-cell-wide">Status</th>
                <th className="data-cell-wide">Follow-Up</th>
                <th className="data-cell-wide-right">Actions</th>
              </tr>
            </thead>
            <tbody className="table-body">
              {paged.length === 0 ? (
                <tr>
                  <td colSpan={6} className="table-empty">
                    No leads match your filters.
                  </td>
                </tr>
              ) : (
                paged.map((l) => (
                  <tr key={l.id} className="data-row">
                    <td className="data-cell-wide">
                      <div className="card-title-soft">{l.businessName}</div>
                      <div className="leads-remarks-text">{l.remarks || '—'}</div>
                    </td>
                    <td className="data-cell-wide">
                      <div className="text-medium-weight-strong">{l.contactPerson}</div>
                      <div className="text-muted">
                        {l.email} {l.phone ? `· ${l.phone}` : ''}
                      </div>
                    </td>
                    <td className="leads-lead-source-table-cell">{l.leadSource}</td>
                    <td className="data-cell-wide">
                      <Badge tone={STATUS_TONE[l.status] || 'slate'}>{l.status}</Badge>
                    </td>
                    <td className="leads-table-cell">
                      {l.followUpDate ? formatDate(l.followUpDate) : '—'}
                    </td>
                    <td className="data-cell-wide-right-nowrap">
                      <Dropdown
                        trigger={
                          <button
                            type="button"
                            aria-label={`Actions for ${l.businessName}`}
                            className="icon-button"
                          >
                            <MoreVertical className="icon-md" />
                          </button>
                        }
                        items={[
                          {
                            label: 'View Lead',
                            icon: <Eye className="icon-md" />,
                            onClick: () => setViewTarget(l),
                          },
                          {
                            label: 'Edit Lead',
                            icon: <Edit3 className="icon-md" />,
                            onClick: () => setEditTarget({ ...l }),
                          },
                          !l.convertedTenantId && {
                            label: 'Convert to Tenant',
                            icon: <ArrowRightCircle className="icon-md" />,
                            onClick: () => {
                              setConvertError('')
                              setConvertTarget(l)
                            },
                          },
                          { divider: true },
                          {
                            label: 'Delete Lead',
                            icon: <Trash2 className="icon-md" />,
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
        <div className="table-footer">
          <span>
            Showing {paged.length} of {filtered.length} lead(s)
          </span>
          <div className="row">
            <Button
              variant="secondary"
              size="sm"
              disabled={safePage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
            >
              Previous
            </Button>
            <span className="text-medium-weight-body">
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
        <form onSubmit={handleAdd} className="stack-md">
          {formError && (
            <div className="leads-form-error-panel">
              {formError}
            </div>
          )}
          <div className="form-grid">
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
          <div className="form-grid">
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
          <div className="leads-lead-source-grid">
            <div className="leads-lead-source-stack">
              <label className="field-label-flat">Lead Source</label>
              <button
                type="button"
                onClick={() => setSourceDropdownOpen((o) => !o)}
                className="leads-source-dropdown-open-button"
              >
                <span className="ellipsis">{form.leadSource || 'Select source'}</span>
                <ChevronDown
                  className={`leads-chevron-down-icon ${
                    sourceDropdownOpen ? 'flipped' : ''
                  }`}
                />
              </button>
              {sourceDropdownOpen && (
                <div className="leads-add-box">
                  <div className="leads-stack">
                    {leadSources.map((src) => {
                      const selected = src === form.leadSource
                      return (
                        <button
                          key={src}
                          type="button"
                          onClick={() => {
                            setForm((prev) => ({ ...prev, leadSource: src }))
                            setSourceDropdownOpen(false)
                          }}
                          className={`leads-src-button ${
                            selected
                              ? 'leads-src-button-selected'
                              : 'menu-idle'
                          }`}
                        >
                          {src}
                        </button>
                      )
                    })}
                  </div>
                  <div className="leads-add-row">
                    <input
                      type="text"
                      value={newSourceInput}
                      onChange={(e) => setNewSourceInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault()
                          const clean = newSourceInput.trim()
                          if (!clean) return
                          if (!leadSources.some((s) => s.toLowerCase() === clean.toLowerCase())) {
                            setLeadSources((prev) => [...prev, clean])
                          }
                          setForm((prev) => ({ ...prev, leadSource: clean }))
                          setNewSourceInput('')
                          setSourceDropdownOpen(false)
                        }
                      }}
                      placeholder="Enter new item"
                      className="leads-enter-new-item-input"
                    />
                    <button
                      type="button"
                      disabled={!newSourceInput.trim()}
                      onClick={() => {
                        const clean = newSourceInput.trim()
                        if (!clean) return
                        if (!leadSources.some((s) => s.toLowerCase() === clean.toLowerCase())) {
                          setLeadSources((prev) => [...prev, clean])
                        }
                        setForm((prev) => ({ ...prev, leadSource: clean }))
                        setNewSourceInput('')
                        setSourceDropdownOpen(false)
                      }}
                      className="leads-add-button"
                    >
                      <Plus className="icon-sm" /> Add
                    </button>
                  </div>
                </div>
              )}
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
          <div className="form-actions">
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
          <div className="leads-contact-person-stack">
            <div><span className="text-faint">Contact Person:</span> <strong>{viewTarget.contactPerson}</strong></div>
            <div><span className="text-faint">Email:</span> <strong>{viewTarget.email}</strong></div>
            <div><span className="text-faint">Phone:</span> <strong>{viewTarget.phone || '—'}</strong></div>
            <div><span className="text-faint">Source:</span> <strong>{viewTarget.leadSource}</strong></div>
            <div><span className="text-faint">Status:</span> <strong>{viewTarget.status}</strong></div>
            <div><span className="text-faint">Follow-up:</span> <strong>{viewTarget.followUpDate || '—'}</strong></div>
            <div><span className="text-faint">Remarks:</span> <p className="leads-remarks-text-2">{viewTarget.remarks || '—'}</p></div>
          </div>
        )}
      </Modal>

      {/* Edit Lead Modal */}
      <Modal open={Boolean(editTarget)} onClose={() => setEditTarget(null)} title="Edit Lead">
        {editTarget && (
          <form onSubmit={handleEditSave} className="stack-md">
            <div className="form-grid">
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
            <div className="three-column-grid-tight">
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
            <div className="form-actions">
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
          <form onSubmit={handleConvert} className="stack-md">
            {convertError && (
              <div className="leads-convert-error-panel">
                {convertError}
              </div>
            )}
            <Select
              label="Select Initial 14-Day Trial Plan"
              value={convertPlanId}
              onChange={(e) => setConvertPlanId(e.target.value)}
              options={plans.map((p) => ({ value: p.id, label: p.name }))}
            />
            <div className="form-actions">
              <Button variant="secondary" type="button" onClick={() => setConvertTarget(null)}>
                Cancel
              </Button>
              <Button variant="primary" type="submit" leftIcon={<CheckCircle2 className="icon-md" />}>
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
