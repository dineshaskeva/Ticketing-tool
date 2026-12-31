import { useMemo, useState } from 'react'
import { ArrowRightCircle, Edit3, Eye, Plus, Trash2, X } from 'lucide-react'
import { Badge, Button, ConfirmDialog, RowActions, SearchInput, Select, Table } from '@/components/elements'
import { Link, useNavigate } from 'react-router-dom'
import { useDispatch, useSelector } from 'react-redux'
import { addLead, deleteLead, updateLead } from '@/redux/slices/platformSlice'
import { LEAD_STATUS_TONES } from '@/data/leads'
import { formatDate } from '@/utils/helpers/formatters'
import {
  getDefaultLeadSources,
  getEmptyLead,
  getLeadPriorities,
  getLeadStatuses,
  getSalespeople,
  matchesFollowUp,
  withCurrent,
} from '@/utils/entities/leadUtils'
import { AddLeadModal } from '@/components/modals/leadmanagement/AddLeadModal'
import { EditLeadModal } from '@/components/modals/leadmanagement/EditLeadModal'
import { ConvertLeadModal } from '@/components/modals/leadmanagement/ConvertLeadModal'

const LEAD_STATUSES = getLeadStatuses()
const DEFAULT_LEAD_SOURCES = getDefaultLeadSources()
const PAGE_SIZE = 6
const NO_FILTERS = {
  search: '',
  status: 'open',
  priority: 'all',
  source: 'all',
  salesperson: 'all',
  followUp: 'all',
}

const toOptions = (values) => values.map((value) => ({ value, label: value }))

export default function LeadsPage() {
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const leads = useSelector((s) => s.platform.leads)
  const users = useSelector((s) => s.users.users)

  const [filters, setFilters] = useState(NO_FILTERS)
  const [page, setPage] = useState(1)

  const [addOpen, setAddOpen] = useState(false)
  const [formError, setFormError] = useState('')
  const [form, setForm] = useState(getEmptyLead)

  const [editTarget, setEditTarget] = useState(null)
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [convertTarget, setConvertTarget] = useState(null)

  const selects = [
    {
      key: 'status',
      label: 'Status',
      options: [
        { value: 'open', label: 'Open Leads' },
        { value: 'all', label: 'All Statuses' },
        ...toOptions(withCurrent(LEAD_STATUSES, ...(leads || []).map((l) => l.status))),
      ],
    },
    {
      key: 'priority',
      label: 'Priority',
      options: [{ value: 'all', label: 'All Priorities' }, ...toOptions(getLeadPriorities())],
    },
    {
      key: 'source',
      label: 'Source',
      options: [
        { value: 'all', label: 'All Sources' },
        ...toOptions(withCurrent(DEFAULT_LEAD_SOURCES, ...(leads || []).map((l) => l.leadSource))),
      ],
    },
    {
      key: 'salesperson',
      label: 'Salesperson',
      options: [
        { value: 'all', label: 'All Salespeople' },
        { value: 'none', label: 'Unassigned' },
        ...getSalespeople(users).map((u) => ({ value: u.id, label: u.name })),
      ],
    },
    {
      key: 'followUp',
      label: 'Follow-up',
      options: [
        { value: 'all', label: 'Any Follow-Up' },
        { value: 'overdue', label: 'Overdue' },
        { value: 'today', label: 'Today' },
        { value: 'week', label: 'Next 7 Days' },
        { value: 'none', label: 'No Date Set' },
      ],
    },
  ]

  const setFilter = (key, value) => {
    setFilters((prev) => ({ ...prev, [key]: value }))
    setPage(1)
  }
  const isFiltered = Object.keys(NO_FILTERS).some((key) => filters[key] !== NO_FILTERS[key])

  const filtered = useMemo(() => {
    const { status, priority, source, salesperson, followUp } = filters
    const q = filters.search.trim().toLowerCase()
    return (leads || []).filter((l) => {
      // Converted leads now live in Business Owners
      if (status === 'open' && l.convertedTenantId) return false
      if (!['open', 'all'].includes(status) && l.status !== status) return false
      if (priority !== 'all' && l.priority !== priority) return false
      if (source !== 'all' && l.leadSource !== source) return false
      if (salesperson !== 'all' && (l.assignedToId || 'none') !== salesperson) return false
      if (followUp !== 'all' && !matchesFollowUp(l, followUp)) return false
      return !q || [l.businessName, l.contactPerson, l.email, l.phone].some((text) => text?.toLowerCase().includes(q))
    })
  }, [leads, filters])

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
    setForm(getEmptyLead())
    setAddOpen(false)
  }

  const handleEditSave = (e) => {
    e.preventDefault()
    if (!editTarget) return
    dispatch(updateLead(editTarget.id, editTarget))
    setEditTarget(null)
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
      <div className="toolbar-box">
        <div className="leads-filters">
          <SearchInput
            value={filters.search}
            onChange={(text) => setFilter('search', text)}
            placeholder="Search name, email or phone"
            aria-label="Search leads"
            className="leads-filters-search"
          />
          {selects.map(({ key, label, options }) => (
            <Select
              key={key}
              bare
              size="small"
              aria-label={label}
              value={filters[key]}
              onChange={(e) => setFilter(key, e.target.value)}
              options={options}
              className={filters[key] === NO_FILTERS[key] ? 'full-width' : 'full-width leads-filter-active'}
            />
          ))}
        </div>
        {isFiltered && (
          <div className="row between gap-3 leads-filters-summary">
            <span className="text-small text-muted">
              {filtered.length} {filtered.length === 1 ? 'lead matches' : 'leads match'} your filters
            </span>
            <Button
              variant="ghost"
              size="sm"
              leftIcon={<X className="icon-sm" />}
              onClick={() => {
                setFilters(NO_FILTERS)
                setPage(1)
              }}
            >
              Clear Filters
            </Button>
          </div>
        )}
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
                  <><Link to={`/superadmin/leads/${l.id}`} className="card-title-soft">{l.businessName}</Link>
                  <div className="clip-muted max-w-220px">{l.remarks || '—'}</div></>
                ),
              },
              {
                key: 'contact_person',
                label: 'Contact Person',
                headerClassName: 'nowrap data-cell-wide',
                className: 'nowrap text-medium-weight-strong data-cell-wide',
                render: (l) => l.contactPerson,
              },
              {
                key: 'email',
                label: 'Email',
                headerClassName: 'nowrap data-cell-wide',
                className: 'nowrap text-secondary data-cell-wide',
                render: (l) => l.email || '—',
              },
              {
                key: 'phone',
                label: 'Phone Number',
                headerClassName: 'nowrap data-cell-wide',
                className: 'nowrap text-secondary data-cell-wide',
                render: (l) => l.phone || '—',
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
                render: (l) => <Badge tone={LEAD_STATUS_TONES[l.status]}>{l.status}</Badge>,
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
                className: 'text-right data-cell-wide',
                antd: { fixed: 'right' },
                render: (l) => (
                  <RowActions
                    name={l.businessName}
                    actions={[
                      { label: 'View Lead', icon: Eye, tone: 'sky', onClick: () => navigate(`/superadmin/leads/${l.id}`) },
                      { label: 'Edit Lead', icon: Edit3, tone: 'indigo', onClick: () => setEditTarget({ ...l }) },
                      !l.convertedTenantId && {
                        label: 'Convert to Business Owner',
                        icon: ArrowRightCircle,
                        tone: 'green',
                        onClick: () => setConvertTarget(l),
                      },
                      { label: 'Delete Lead', icon: Trash2, tone: 'rose', onClick: () => setDeleteTarget(l) },
                    ]}
                  />
                ),
              },
            ]}
            data={paged}
            rowKey="id"
            scroll={{ x: 'max-content' }}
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
        addOpen={addOpen}
        setAddOpen={setAddOpen}
        formError={formError}
        form={form}
        setForm={setForm}
        handleAdd={handleAdd}
      />

      {/* Edit Lead Modal */}
      <EditLeadModal
        editTarget={editTarget}
        setEditTarget={setEditTarget}
        handleEditSave={handleEditSave}
      />

      {/* Convert Qualified Lead to Tenant Modal */}
      <ConvertLeadModal lead={convertTarget} onClose={() => setConvertTarget(null)} />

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
