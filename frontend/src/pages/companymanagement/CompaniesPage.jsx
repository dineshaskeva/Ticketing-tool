import { useMemo, useState } from 'react'
import dayjs from 'dayjs'
import { useNavigate, useSearchParams } from 'react-router-dom'
import {
  ArrowLeftRight,
  Ban,
  CheckCircle2,
  Download,
  Edit3,
  Eye,
  Plus,
  Search,
  ShieldCheck,
  Store,
  Trash2,
  Users,
} from 'lucide-react'
import { Badge, Button, ConfirmDialog, Input, PlanBadge, RowActions, Select, Table } from '@/components/elements'
import { isAgentRole, normalizeRole } from '@/utils/domain/permissions'
import { getTrialStatus } from '@/services/tenantService'
import { useDispatch, useSelector } from 'react-redux'
import {
  deleteTenant,
  toggleTenantStatus,
  updateTenant,
} from '@/redux/slices/platformSlice'
import { formatDate, formatINR } from '@/utils/helpers/formatters'
import { CreateBusinessModal } from '@/components/modals/companymanagement/CreateBusinessModal'
import { BusinessWelcomeModal } from '@/components/modals/companymanagement/BusinessWelcomeModal'
import { ChangePlanModal } from '@/components/modals/companymanagement/ChangePlanModal'
import { BusinessOwnerDetails } from '@/pages/companymanagement/BusinessOwnerDetails'
import { EditBusinessModal } from '@/components/modals/companymanagement/EditBusinessModal'

const PAGE_SIZE = 6

/** End date of the plan or trial, with the days left below. The last week is highlighted. */
function PlanEnd({ tenant }) {
  const trial = getTrialStatus(tenant)
  const end = tenant.renewalDate || trial.trialEndsAt
  const daysLeft = dayjs(end).startOf('day').diff(dayjs().startOf('day'), 'day')
  const isOver = trial.isExpired || daysLeft < 0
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
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()

  const tenants = useSelector((s) => s.platform.tenants)
  const plans = useSelector((s) => s.platform.plans)
  const industries = useSelector((s) => s.platform.industries)
  const allUsers = useSelector((s) => s.users.users)

  const selectedTenantId = searchParams.get('tenant')
  const selectedTenant = tenants.find((t) => t.id === selectedTenantId) || null

  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [planFilter, setPlanFilter] = useState('all')
  const [page, setPage] = useState(1)

  const [onboardOpen, setOnboardOpen] = useState(false)
  const [createdBusiness, setCreatedBusiness] = useState(null)

  const [editTarget, setEditTarget] = useState(null)
  const [editError, setEditError] = useState('')
  const [changePlanTarget, setChangePlanTarget] = useState(null)
  const [nextPlanId, setNextPlanId] = useState(plans[1]?.id || 'plan-growth')
  const [confirmToggle, setConfirmToggle] = useState(null)
  const [confirmDelete, setConfirmDelete] = useState(null)

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return tenants.filter((t) => {
      const trial = getTrialStatus(t)
      const isRowActive = !['suspended', 'pending'].includes(t.status) && !trial.isExpired
      if (statusFilter === 'active' && !isRowActive) return false
      if (statusFilter === 'non_active' && isRowActive) return false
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
  }, [tenants, search, statusFilter, planFilter])

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const safePage = Math.min(page, totalPages)
  const paged = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE)

  const handleEditSave = (e) => {
    e.preventDefault()
    if (!editTarget) return
    setEditError('')
    const res = dispatch(updateTenant(editTarget.id, {
      name: editTarget.name,
      industry: editTarget.industry,
      ownerName: editTarget.ownerName,
      phone: editTarget.phone,
      location: editTarget.location,
      planId: editTarget.planId,
    }))
    if (!res.ok) {
      setEditError(res.error)
      return
    }
    setEditTarget(null)
  }

  // Used by both the list and the view page
  const dialogs = (
    <>
      {/* Change Plan Modal */}
      <ChangePlanModal
        dispatch={dispatch}
        plans={plans}
        changePlanTarget={changePlanTarget}
        setChangePlanTarget={setChangePlanTarget}
        nextPlanId={nextPlanId}
        setNextPlanId={setNextPlanId}
      />

      {/* Edit Business Modal */}
      <EditBusinessModal
        plans={plans}
        industries={industries}
        editTarget={editTarget}
        setEditTarget={setEditTarget}
        editError={editError}
        handleEditSave={handleEditSave}
      />

      {/* Suspend / Reactivate Confirmation */}
      <ConfirmDialog
        open={Boolean(confirmToggle)}
        onClose={() => setConfirmToggle(null)}
        onConfirm={() => {
          if (confirmToggle) dispatch(toggleTenantStatus(confirmToggle.id))
          setConfirmToggle(null)
        }}
        title={
          confirmToggle?.status === 'suspended'
            ? `Reactivate ${confirmToggle?.name}?`
            : `Suspend ${confirmToggle?.name}?`
        }
        description={
          confirmToggle?.status === 'suspended'
            ? 'This will restore workspace access for the organization and its users.'
            : 'Suspending this organization will restrict access until reactivated.'
        }
        confirmLabel={confirmToggle?.status === 'suspended' ? 'Reactivate' : 'Suspend'}
        variant={confirmToggle?.status === 'suspended' ? 'primary' : 'danger'}
      />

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
          onEdit={() => {
            setEditError('')
            setEditTarget({ ...selectedTenant })
          }}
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
      <div className="row toolbar-box wrap-gap-2-5">
        <div className="relative-full-width search-box-narrow">
          <Search className="icon-md text-faint pointer-events-none absolute-left-3 top-2-5" />
          <Input
            bare
            size="small"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value)
              setPage(1)
            }}
            placeholder="Search org, owner, email..."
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
          <option value="all">Status</option>
          <option value="active">Active</option>
          <option value="non_active">Non-Active</option>
        </Select>
        <Select
          bare
          size="small"
          value={planFilter}
          onChange={(e) => {
            setPlanFilter(e.target.value)
            setPage(1)
          }}
        >
          <option value="all">Plan</option>
          <option value="trial">Trial</option>
          {plans.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </Select>
        <Button
          onClick={handleExportCsv}
          variant="secondary"
          size="sm"
          className="push-right"
          leftIcon={<Download className="icon-sm" />}
        >
          Export
        </Button>
      </div>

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
                key: 'team_modules',
                label: <>Team &amp; Modules</>,
                headerClassName: 'data-cell',
                className: 'text-11px nowrap data-cell-secondary',
                render: (t) => {
                  const plan = plans.find((p) => p.id === t.planId)
                  const tenantUsers = allUsers.filter((u) => u.companyId === t.id && u.status === 'active')
                  const agentCount = tenantUsers.filter((u) =>
                    isAgentRole(normalizeRole(u.role, u.tier))
                  ).length
                  const managerCount = tenantUsers.filter(
                    (u) => normalizeRole(u.role, u.tier) === 'MANAGER'
                  ).length
                  return (
                    <><div className="medium text-title">
                    Agents: {agentCount}/{plan?.maxAgents || t.maxAgents || 15} · {managerCount} Mgr
                  </div>
                  <div className="text-muted">
                    {(plan?.enabledModules || []).length} modules enabled
                  </div></>
                  )
                },
              },
              {
                key: 'status',
                label: 'Status',
                headerClassName: 'data-cell',
                className: 'nowrap data-cell',
                render: (t) => {
                  const trial = getTrialStatus(t)
                  return (
                    t.status === 'suspended' || trial.isExpired ? (
                    <span className="inline-row text-small rounded-full medium bg-danger-50 companies-suspended-label">
                      <Ban className="icon-xs" /> Non-Active
                    </span>
                  ) : t.status === 'pending' ? (
                    <Badge tone="amber">Pending</Badge>
                  ) : (
                    <span className="inline-row text-small rounded-full medium text-success-700 companies-active-label">
                      <CheckCircle2 className="icon-xs" /> Active
                    </span>
                  )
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
                      {
                        label: 'Edit Details',
                        icon: Edit3,
                        tone: 'indigo',
                        onClick: () => {
                          setEditError('')
                          setEditTarget({ ...t })
                        },
                      },
                      {
                        label: 'Change Plan',
                        icon: ArrowLeftRight,
                        tone: 'purple',
                        onClick: () => {
                          setNextPlanId(t.planId || plans[0]?.id || 'plan-growth')
                          setChangePlanTarget(t)
                        },
                      },
                      t.status === 'suspended'
                        ? { label: 'Reactivate Business', icon: CheckCircle2, tone: 'green', onClick: () => setConfirmToggle(t) }
                        : { label: 'Suspend Business', icon: Ban, tone: 'amber', onClick: () => setConfirmToggle(t) },
                      { label: 'Delete Business', icon: Trash2, tone: 'rose', onClick: () => setConfirmDelete(t) },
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
