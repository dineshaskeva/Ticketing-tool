import { useMemo, useState } from 'react'
import { ArrowRightCircle, Edit3, Eye, MoreVertical, Plus, Search, Trash2 } from 'lucide-react'
import { Badge, Button, ConfirmDialog, Dropdown, Input, Select, Table } from '@/components/elements'
import { useDispatch, useSelector } from 'react-redux'
import { addLead, convertLeadToTenant, deleteLead, updateLead } from '@/redux/slices/platformSlice'
import { formatDate } from '@/utils/helpers/formatters'
import { getDefaultLeadSources, getLeadStatuses } from '@/utils/entities/leadUtils'
import { AddLeadModal } from '@/components/modals/leadmanagement/AddLeadModal'
import { LeadDetailsModal } from '@/components/modals/leadmanagement/LeadDetailsModal'
import { EditLeadModal } from '@/components/modals/leadmanagement/EditLeadModal'
import { ConvertLeadModal } from '@/components/modals/leadmanagement/ConvertLeadModal'

const LEAD_STATUSES = getLeadStatuses()
const DEFAULT_LEAD_SOURCES = getDefaultLeadSources()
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
  const dispatch = useDispatch()
  const leads = useSelector((s) => s.platform.leads)
  const plans = useSelector((s) => s.platform.plans)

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
    const res = dispatch(addLead(form))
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
    dispatch(updateLead(editTarget.id, editTarget))
    setEditTarget(null)
  }

  const handleConvert = (e) => {
    e.preventDefault()
    if (!convertTarget) return
    setConvertError('')
    const res = dispatch(convertLeadToTenant(convertTarget.id, { planId: convertPlanId }))
    if (!res.ok) {
      setConvertError(res.error)
      return
    }
    setConvertTarget(null)
  }

  return (
    <div className="stack-lg">
      <div className="stack-column-gap-4 between page-header">
        <div>
          <div className="text-small text-muted mb-1">
            Super Admin <span className="text-pale dot-separator">/</span>{' '}
            <span className="medium text-title">Leads Pipeline</span>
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
      <div className="row toolbar-box gap-3 wrap">
        <div className="fill-space anchor search-box">
          <Search className="icon-md text-faint pointer-events-none absolute-left-3 top-2-5" />
          <Input
            bare
            size="small"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value)
              setPage(1)
            }}
            placeholder="Search business, contact, or email..."
            className="full-width-pl-9"
          />
        </div>
        <Select
          bare
          size="small"
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value)
            setPage(1)
          }}
        >
          <option value="all">All Statuses</option>
          {LEAD_STATUSES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </Select>
        <Select
          bare
          size="small"
          value={sourceFilter}
          onChange={(e) => {
            setSourceFilter(e.target.value)
            setPage(1)
          }}
        >
          <option value="all">All Sources</option>
          {leadSources.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </Select>
      </div>

      {/* Table */}
      <div className="table-card">
        <div className="table-scroll">
          <Table
            columns={[
              {
                key: 'business',
                label: 'Business',
                headerClassName: 'data-cell-wide',
                className: 'data-cell-wide',
                render: (l) => (
                  <><div className="card-title-soft">{l.businessName}</div>
                  <div className="clip-muted max-w-220px">{l.remarks || '—'}</div></>
                ),
              },
              {
                key: 'contact_person',
                label: 'Contact Person',
                headerClassName: 'data-cell-wide',
                className: 'data-cell-wide',
                render: (l) => (
                  <><div className="text-medium-weight-strong">{l.contactPerson}</div>
                  <div className="text-muted">
                    {l.email} {l.phone ? `· ${l.phone}` : ''}
                  </div></>
                ),
              },
              {
                key: 'source',
                label: 'Source',
                headerClassName: 'data-cell-wide',
                className: 'text-body-2 data-cell-wide',
                render: (l) => l.leadSource,
              },
              {
                key: 'status',
                label: 'Status',
                headerClassName: 'data-cell-wide',
                className: 'data-cell-wide',
                render: (l) => <Badge tone={STATUS_TONE[l.status] || 'slate'}>{l.status}</Badge>,
              },
              {
                key: 'follow_up',
                label: 'Follow-Up',
                headerClassName: 'data-cell-wide',
                className: 'nowrap text-secondary data-cell-wide',
                render: (l) => l.followUpDate ? formatDate(l.followUpDate) : '—',
              },
              {
                key: 'actions',
                label: 'Actions',
                headerClassName: 'text-right data-cell-wide',
                className: 'text-right nowrap data-cell-wide',
                render: (l) => (
                  <Dropdown
                    trigger={
                      <Button
                        variant="plain"
                        aria-label={`Actions for ${l.businessName}`}
                        className="p-1-5-rounded-2 text-muted clickable hover-bg-surface-subtle hover-strong"
                      >
                        <MoreVertical className="icon-md" />
                      </Button>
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
                ),
              },
            ]}
            data={paged}
            rowKey="id"
            emptyText="No leads match your filters."
            headerRowClassName="text-small-semibold-body-2 askeva-table-head"
            className="text-small"
          />
        </div>

        {/* Pagination */}
        <div className="row text-small text-muted between p-3x5 table-footer">
          <span>
            Showing {paged.length} of {filtered.length} lead(s)
          </span>
          <div className="row gap-2">
            <Button
              variant="secondary"
              size="sm"
              disabled={safePage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
            >
              Previous
            </Button>
            <span className="medium text-body-2">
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
      <AddLeadModal
        leadSources={leadSources}
        setLeadSources={setLeadSources}
        newSourceInput={newSourceInput}
        setNewSourceInput={setNewSourceInput}
        sourceDropdownOpen={sourceDropdownOpen}
        setSourceDropdownOpen={setSourceDropdownOpen}
        addOpen={addOpen}
        setAddOpen={setAddOpen}
        formError={formError}
        form={form}
        setForm={setForm}
        handleAdd={handleAdd}
      />

      {/* View Lead Modal */}
      <LeadDetailsModal viewTarget={viewTarget} setViewTarget={setViewTarget} />

      {/* Edit Lead Modal */}
      <EditLeadModal
        leadSources={leadSources}
        editTarget={editTarget}
        setEditTarget={setEditTarget}
        handleEditSave={handleEditSave}
      />

      {/* Convert Qualified Lead to Tenant Modal */}
      <ConvertLeadModal
        plans={plans}
        convertTarget={convertTarget}
        setConvertTarget={setConvertTarget}
        convertPlanId={convertPlanId}
        setConvertPlanId={setConvertPlanId}
        convertError={convertError}
        handleConvert={handleConvert}
      />

      {/* Delete Lead Confirmation */}
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) dispatch(deleteLead(deleteTarget.id))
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
