import { useMemo, useState } from 'react'
import dayjs from 'dayjs'
import { useSearchParams } from 'react-router-dom'
import {
  Ban,
  CheckCircle2,
  Download,
  Edit3,
  Eye,
  Plus,
  Store,
  Trash2,
} from 'lucide-react'
import {
  Badge,
  Button,
  ConfirmDialog,
  FilterBar,
  PlanBadge,
  RowActions,
  Table,
} from '@/components/elements'
import { getPlanClosure, getTrialStatus } from '@/services/tenantService'
import { useDispatch, useSelector } from 'react-redux'
import {
  deleteTenant,
} from '@/redux/slices/platformSlice'
import { formatDate, formatINR } from '@/utils/helpers/formatters'
import { CreateBusinessModal } from '@/components/modals/companymanagement/CreateBusinessModal'
import { BusinessWelcomeModal } from '@/components/modals/companymanagement/BusinessWelcomeModal'
import { BusinessOwnerDetails } from '@/pages/companymanagement/BusinessOwnerDetails'
import { SuspendBusinessModal } from '@/components/modals/companymanagement/SuspendBusinessModal'
import { EditBusinessModal } from '@/components/modals/companymanagement/EditBusinessModal'

const PAGE_SIZE = 6

const STATUSES = {
  active: { label: 'Active', tone: 'emerald' },
  expired: { label: 'Trial Expired', tone: 'amber' },
  pending: { label: 'Pending', tone: 'sky' },
  suspended: { label: 'Suspended', tone: 'rose' },
  deactivated: { label: 'Plan Deactivated', tone: 'rose' },
}

const STATUS_OPTIONS = [
  { value: 'all', label: 'All Statuses' },
  ...Object.entries(STATUSES).map(([value, { label }]) => ({ value, label })),
]

const PLAN_END_OPTIONS = [
  { value: 'all', label: 'Any End Date' },
  { value: '7', label: 'Ends in 7 Days' },
  { value: '30', label: 'Ends in 30 Days' },
  { value: 'over', label: 'Already Ended' },
]

function getStatusKey(tenant, plans) {
  if (['suspended', 'pending'].includes(tenant.status)) return tenant.status
  if (getPlanClosure(tenant, plans.find((p) => p.id === tenant.planId))?.isOver) return 'deactivated'
  return getTrialStatus(tenant).isExpired ? 'expired' : 'active'
}

/** End date of the plan or trial, and how many days are left. */
function getPlanEnd(tenant) {
  const trial = getTrialStatus(tenant)
  const end = tenant.renewalDate || trial.trialEndsAt
  const daysLeft = dayjs(end).startOf('day').diff(dayjs().startOf('day'), 'day')
  return { end, daysLeft, isOver: trial.isExpired || daysLeft < 0 }
}

/** End date with the days left below. The last week is highlighted. */
function PlanEnd({ tenant }) {
  const { end, daysLeft, isOver } = getPlanEnd(tenant)
  return (
    <>
      <div className="medium text-title">{formatDate(end)}</div>
      <div className={isOver ? 'text-danger-700' : daysLeft <= 7 ? 'text-warning-700' : 'text-muted'}>
        {isOver ? 'Expired' : daysLeft === 0 ? 'Ends today' : `${daysLeft} ${daysLeft === 1 ? 'day' : 'days'} left`}
      </div>
    </>
  )
}

export default function CompaniesPage() {
  const dispatch = useDispatch()
  const [searchParams, setSearchParams] = useSearchParams()

  const tenants = useSelector((s) => s.platform.tenants)
  const plans = useSelector((s) => s.platform.plans)

  const selectedTenantId = searchParams.get('tenant')
  const selectedTenant = tenants.find((t) => t.id === selectedTenantId) || null

  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [planFilter, setPlanFilter] = useState('all')
  const [industryFilter, setIndustryFilter] = useState('all')
  const [planEndFilter, setPlanEndFilter] = useState('all')
  const [page, setPage] = useState(1)

  const [onboardOpen, setOnboardOpen] = useState(false)
  const [createdBusiness, setCreatedBusiness] = useState(null)

  const [editTarget, setEditTarget] = useState(null)
  const [confirmToggle, setConfirmToggle] = useState(null)
  const [confirmDelete, setConfirmDelete] = useState(null)

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return tenants.filter((t) => {
      if (statusFilter !== 'all' && getStatusKey(t, plans) !== statusFilter) return false
      if (industryFilter !== 'all' && t.industry !== industryFilter) return false
      if (planEndFilter !== 'all') {
        const { daysLeft, isOver } = getPlanEnd(t)
        if (planEndFilter === 'over' ? !isOver : isOver || daysLeft > Number(planEndFilter)) return false
      }
      if (planFilter === 'trial' && t.status !== 'trial') return false
      if (planFilter !== 'all' && planFilter !== 'trial' && (t.status === 'trial' || t.planId !== planFilter))
        return false
      if (!q) return true
      return (
        t.id.toLowerCase().includes(q) ||
        t.name.toLowerCase().includes(q) ||
        t.ownerName.toLowerCase().includes(q) ||
        t.ownerEmail.toLowerCase().includes(q) ||
        t.industry.toLowerCase().includes(q)
      )
    })
  }, [tenants, plans, search, statusFilter, planFilter, industryFilter, planEndFilter])

  const industryOptions = [...new Set(tenants.map((t) => t.industry).filter(Boolean))].sort()

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const safePage = Math.min(page, totalPages)
  const paged = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE)

  // Used by both the list and the view page
  const dialogs = (
    <>
      <EditBusinessModal tenant={editTarget} onClose={() => setEditTarget(null)} />

      <SuspendBusinessModal tenant={confirmToggle} onClose={() => setConfirmToggle(null)} />

      {/* Delete Business Confirmation */}
      <ConfirmDialog
        open={Boolean(confirmDelete)}
        onClose={() => setConfirmDelete(null)}
        onConfirm={() => {
          if (confirmDelete) dispatch(deleteTenant(confirmDelete.id))
          setConfirmDelete(null)
        }}
        title={`Delete ${confirmDelete?.name}?`}
        description="This permanently removes the organization, its Business Owner, team members, customers, and billing records."
        confirmLabel="Delete"
        variant="danger"
      />
    </>
  )

  if (selectedTenant) {
    return (
      <>
        <BusinessOwnerDetails
          tenant={selectedTenant}
          onBack={() => setSearchParams({})}
          onEdit={() => setEditTarget(selectedTenant)}
          onToggleStatus={() => setConfirmToggle(selectedTenant)}
        />
        {dialogs}
      </>
    )
  }

  const handleExportCsv = () => {
    const headers = ['Organization', 'Industry', 'Business Owner', 'Owner Email', 'Plan', 'Status', 'Created Date']
    const csvRows = [
      headers.join(','),
      ...filtered.map((t) => [
        `"${(t.name || '').replace(/"/g, '""')}"`,
        `"${(t.industry || '').replace(/"/g, '""')}"`,
        `"${(t.ownerName || '').replace(/"/g, '""')}"`,
        `"${(t.ownerEmail || '').replace(/"/g, '""')}"`,
        `"${(t.plan || '').replace(/"/g, '""')}"`,
        `"${(t.status || '').replace(/"/g, '""')}"`,
        `"${formatDate(t.joinedAt || t.createdAt)}"`,
      ].join(',')),
    ]
    const blob = new Blob([csvRows.join('\n')], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'business-owners.csv'
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="stack-lg">
      <div className="stack-column-gap-4 between page-header">
        <div>
          <h1 className="page-title">
            Business Owners
          </h1>
        </div>

        <Button
          leftIcon={<Plus className="icon-md" />}
          onClick={() => setOnboardOpen(true)}
        >
          Create Business Owner
        </Button>
      </div>

      {/* Filters */}
      <FilterBar
        search={{ value: search, onChange: setSearch, placeholder: 'Search business, owner or email' }}
        filters={[
          { label: 'Status', value: statusFilter, onChange: setStatusFilter, options: STATUS_OPTIONS },
          {
            label: 'Plan',
            value: planFilter,
            onChange: setPlanFilter,
            options: [
              { value: 'all', label: 'All Plans' },
              { value: 'trial', label: 'Trial' },
              ...plans.map((p) => ({ value: p.id, label: p.name })),
            ],
          },
          {
            label: 'Industry',
            value: industryFilter,
            onChange: setIndustryFilter,
            options: [
              { value: 'all', label: 'All Industries' },
              ...industryOptions.map((name) => ({ value: name, label: name })),
            ],
          },
          { label: 'Plan end', value: planEndFilter, onChange: setPlanEndFilter, options: PLAN_END_OPTIONS },
        ]}
        count={filtered.length}
        onChange={() => setPage(1)}
        actions={
          <Button
            onClick={handleExportCsv}
            variant="secondary"
            size="sm"
            leftIcon={<Download className="icon-sm" />}
          >
            Export
          </Button>
        }
      />

      {/* Unified Business Owners & Lifecycle Table */}
      <div className="table-card">
        <div className="table-scroll">
          <Table
            columns={[
              {
                key: 'organization',
                label: 'Organization',
                headerClassName: 'data-cell',
                className: 'data-cell',
                render: (t) => (
                  <div className="row gap-2-5">
                    <div className="row size-8 text-success-700 bg-success-50 keep-size companies-icon-box">
                      <Store className="icon-md" />
                    </div>
                    <div>
                      <div className="text-semibold text-strong-2">{t.name}</div>
                      <div className="text-11px text-muted">{t.industry}</div>
                    </div>
                  </div>
                ),
              },
              {
                key: 'business_owner',
                label: 'Owner Name',
                headerClassName: 'nowrap data-cell',
                className: 'nowrap text-medium-weight-strong data-cell',
                render: (t) => t.ownerName,
              },
              {
                key: 'email',
                label: 'Email',
                headerClassName: 'nowrap data-cell',
                className: 'nowrap text-secondary data-cell',
                render: (t) => t.ownerEmail || '—',
              },
              {
                key: 'phone',
                label: 'Phone Number',
                headerClassName: 'nowrap data-cell',
                className: 'nowrap text-secondary data-cell',
                render: (t) => t.phone || '—',
              },
              {
                key: 'plan',
                label: 'Plan',
                headerClassName: 'data-cell',
                className: 'nowrap data-cell',
                render: (t) => {
                  const plan = plans.find((p) => p.id === t.planId)
                  const isTrial = t.status === 'trial'
                  const price = isTrial ? '14 days free' : plan?.monthlyPrice > 0 && `${formatINR(plan.monthlyPrice)}/mo`
                  return (
                    <>
                      <PlanBadge name={isTrial ? 'Trial' : plan?.name || t.plan || 'Starter'} />
                      {price && <div className="text-11px text-muted mt-0-5">{price}</div>}
                    </>
                  )
                },
              },
              {
                key: 'plan_start',
                label: 'Plan Start',
                headerClassName: 'nowrap data-cell',
                className: 'nowrap medium text-title data-cell',
                render: (t) => formatDate(t.subscriptionStartedAt || t.trialStartedAt || t.joinedAt || t.createdAt),
              },
              {
                key: 'plan_end',
                label: 'Plan End',
                headerClassName: 'nowrap data-cell',
                className: 'nowrap data-cell',
                render: (t) => <PlanEnd tenant={t} />,
              },
              {
                key: 'status',
                label: 'Status',
                headerClassName: 'data-cell',
                className: 'nowrap data-cell',
                render: (t) => {
                  const { label, tone } = STATUSES[getStatusKey(t, plans)]
                  return (
                    <>
                      <Badge tone={tone} dot>{label}</Badge>
                      {t.suspendReason && (
                        <div className="suspend-reason" title={t.suspendReason}>{t.suspendReason}</div>
                      )}
                    </>
                  )
                },
              },
              {
                key: 'created',
                label: 'Created',
                headerClassName: 'data-cell',
                className: 'text-muted nowrap data-cell',
                render: (t) => formatDate(t.joinedAt || t.createdAt),
              },
              {
                key: 'action',
                label: 'Actions',
                headerClassName: 'text-right data-cell',
                className: 'text-right data-cell',
                antd: { fixed: 'right' },
                render: (t) => (
                  <RowActions
                    name={t.name}
                    actions={[
                      { label: 'View Details', icon: Eye, tone: 'sky', onClick: () => setSearchParams({ tenant: t.id }) },
                      { label: 'Edit Details', icon: Edit3, tone: 'indigo', onClick: () => setEditTarget(t) },
                      t.status === 'suspended'
                        ? { label: 'Reactivate Business', icon: CheckCircle2, tone: 'green', onClick: () => setConfirmToggle(t) }
                        : { label: 'Suspend Business', icon: Ban, tone: 'rose', onClick: () => setConfirmToggle(t) },
                      t.status === 'suspended' && {
                        label: 'Delete Business',
                        icon: Trash2,
                        tone: 'rose',
                        onClick: () => setConfirmDelete(t),
                      },
                    ]}
                  />
                ),
              },
            ]}
            data={paged}
            rowKey="id"
            emptyText="No organizations match your filters."
            headerRowClassName="text-small text-semibold askeva-table-head"
            scroll={{ x: 'max-content' }}
            className="table-compact text-small"
          />
        </div>

        {/* Pagination */}
        <div className="row text-small text-muted between p-3x5 table-footer">
          <span>
            Showing {paged.length} of {filtered.length} organization(s)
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

      {/* Create Business / Tenant Modal */}
      <CreateBusinessModal
        open={onboardOpen}
        onClose={() => setOnboardOpen(false)}
        onCreated={setCreatedBusiness}
      />

      {/* Congratulations after creating a business */}
      <BusinessWelcomeModal
        business={createdBusiness}
        message="has been successfully created with its Business Owner account."
        onClose={() => setCreatedBusiness(null)}
        onView={() => {
          setCreatedBusiness(null)
          setSearchParams({ tenant: createdBusiness.tenantId })
        }}
      />

      {dialogs}
    </div>
  )
}
