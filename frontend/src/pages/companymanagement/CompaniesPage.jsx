import { useMemo, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import {
  ArrowLeft,
  ArrowLeftRight,
  Ban,
  CheckCircle2,
  ChevronDown,
  Clock,
  Download,
  Edit3,
  Eye,
  EyeOff,
  MoreVertical,
  Plus,
  Search,
  ShieldCheck,
  Store,
  Trash2,
  Users,
} from 'lucide-react'
import {
  Button,
  ConfirmDialog,
  Dropdown,
  Input,
  Modal,
  Select,
} from '@/components/elements'
import { isAgentRole, normalizeRole } from '@/utils/domain/permissions'
import { getTrialStatus } from '@/services/tenantService'
import { useDispatch, useSelector } from 'react-redux'
import {
  addIndustry,
  addTenant,
  assignTenantPlan,
  deleteTenant,
  toggleTenantStatus,
  updateTenant,
} from '@/redux/slices/platformSlice'
import { formatDate, formatINR } from '@/utils/helpers/formatters'

function TenantStatusBadge({ status, isExpired }) {
  if (isExpired) {
    return (
      <span className="inline-row text-small rounded-full medium gap-1-warning-700 companies-expired-trial-label">
        <Clock className="icon-xs" /> Expired Trial
      </span>
    )
  }
  if (status === 'trial') {
    return (
      <span className="inline-row text-small rounded-full medium bg-sky-50-sky-700 companies-trial-label">
        <Clock className="icon-xs" /> Trial
      </span>
    )
  }
  if (status === 'suspended') {
    return (
      <span className="inline-row text-small rounded-full medium bg-danger-50 companies-suspended-label">
        <Ban className="icon-xs" /> Suspended
      </span>
    )
  }
  return (
    <span className="inline-row text-small rounded-full medium text-success-700 companies-active-label">
      <CheckCircle2 className="icon-xs" /> Active
    </span>
  )
}

const PAGE_SIZE = 6

export default function CompaniesPage() {
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()

  const tenants = useSelector((s) => s.platform.tenants)
  const plans = useSelector((s) => s.platform.plans)
  const invoices = useSelector((s) => s.platform.invoices)
  const supportTickets = useSelector((s) => s.platform.supportTickets)
  const industries = useSelector((s) => s.platform.industries)
  const allUsers = useSelector((s) => s.users.users)

  const selectedTenantId = searchParams.get('tenant')
  const selectedTenant = tenants.find((t) => t.id === selectedTenantId) || null

  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [planFilter, setPlanFilter] = useState('all')
  const [page, setPage] = useState(1)

  const [onboardOpen, setOnboardOpen] = useState(false)
  const [onboardError, setOnboardError] = useState('')
  const [name, setName] = useState('')
  const [industry, setIndustry] = useState(industries[0] || 'SaaS & Cloud Solutions')
  const [industryDropdownOpen, setIndustryDropdownOpen] = useState(false)
  const [newIndustry, setNewIndustry] = useState('')
  const [contactPerson, setContactPerson] = useState('')
  const [contactEmail, setContactEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [location, setLocation] = useState('')
  const [ownerName, setOwnerName] = useState('')
  const [ownerEmail, setOwnerEmail] = useState('')
  const [ownerPassword, setOwnerPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [initialSelection, setInitialSelection] = useState('trial')
  const [createdCredentials, setCreatedCredentials] = useState(null)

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
      const isRowActive = t.status !== 'suspended' && !trial.isExpired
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

  const handleOnboard = (e) => {
    e.preventDefault()
    setOnboardError('')
    if (ownerPassword.length < 6) {
      setOnboardError('Password must be at least 6 characters.')
      return
    }
    if (ownerPassword !== confirmPassword) {
      setOnboardError('Password and Confirm Password do not match.')
      return
    }
    const isTrial = initialSelection === 'trial'
    const selectedPlanId = isTrial ? (plans[1]?.id || plans[0]?.id) : initialSelection
    const res = dispatch(addTenant({
      name,
      industry,
      contactPerson: contactPerson || ownerName,
      contactEmail: contactEmail || ownerEmail,
      ownerName,
      ownerEmail,
      password: ownerPassword,
      phone,
      location,
      planId: selectedPlanId,
      status: isTrial ? 'trial' : 'active',
    }))
    if (!res.ok) {
      setOnboardError(res.error)
      return
    }
    setCreatedCredentials({
      businessName: res.tenant.name,
      tenantId: res.tenant.id,
      slug: res.tenant.slug,
      ownerName: res.owner.name,
      loginEmail: res.owner.email,
      initialPassword: ownerPassword,
      planLabel: isTrial ? '14 Days Free Trial' : res.tenant.plan,
    })
    setName('')
    setContactPerson('')
    setContactEmail('')
    setOwnerName('')
    setOwnerEmail('')
    setOwnerPassword('')
    setConfirmPassword('')
    setPhone('')
    setLocation('')
    setInitialSelection('trial')
    setOnboardOpen(false)
  }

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

  if (selectedTenant) {
    const plan = plans.find((p) => p.id === selectedTenant.planId)
    const trial = getTrialStatus(selectedTenant)
    const tenantUsers = allUsers.filter((u) => u.companyId === selectedTenant.id)
    const managerCount = tenantUsers.filter((u) => normalizeRole(u.role, u.tier) === 'MANAGER').length
    const l1Count = tenantUsers.filter((u) => normalizeRole(u.role, u.tier) === 'L1_AGENT').length
    const l2Count = tenantUsers.filter((u) => normalizeRole(u.role, u.tier) === 'L2_AGENT').length

    return (
      <div className="stack-lg">
        <div className="row between gap-4 wrap">
          <div>
            <div className="text-small text-muted mb-1">
              Super Admin <span className="text-pale dot-separator">/</span> Business Owners{' '}
              <span className="text-pale dot-separator">/</span>{' '}
              <span className="medium text-title">{selectedTenant.name}</span>
            </div>
            <h1 className="page-title">{selectedTenant.name}</h1>
            <p className="text-small text-muted mt-0-5">
              {selectedTenant.industry} · Tenant ID: {selectedTenant.id} · Slug: {selectedTenant.slug || `/${selectedTenant.id}`}
            </p>
          </div>
          <div className="row gap-2">
            <Button
              variant="secondary"
              size="sm"
              leftIcon={<ArrowLeft className="icon-sm" />}
              onClick={() => setSearchParams({})}
            >
              Back
            </Button>
            <Button
              variant="secondary"
              size="sm"
              leftIcon={<Edit3 className="icon-sm" />}
              onClick={() => setEditTarget({ ...selectedTenant })}
            >
              Edit Organization
            </Button>
            <Button
              variant={selectedTenant.status === 'suspended' ? 'primary' : 'danger'}
              size="sm"
              onClick={() => setConfirmToggle(selectedTenant)}
            >
              {selectedTenant.status === 'suspended' ? 'Reactivate' : 'Suspend'}
            </Button>
          </div>
        </div>

        {/* Top 2-Column Grid (Image 2 style): Tenant Profile & Plan/Quota Consumption */}
        <div className="grid-1 gap-5 companies-tenant-profile-isolation-grid">
          {/* 1. Tenant Profile & Isolation Summary */}
          <div className="card">
            <div className="text-body bold text-strong-2">
              Tenant Profile &amp; Isolation Summary
            </div>
            <div className="divided-list text-small rounded-3-border overflow-hidden">
              <div className="p-2-5x4 grid-cols-3">
                <span className="text-muted">Status</span>
                <div className="span-two">
                  <TenantStatusBadge status={selectedTenant.status} isExpired={trial.isExpired} />
                </div>
              </div>
              <div className="p-2-5x4 grid-cols-3">
                <span className="text-muted">Owner</span>
                <span className="medium text-strong-2 span-two">
                  {selectedTenant.ownerName} ({selectedTenant.ownerEmail})
                </span>
              </div>
              <div className="p-2-5x4 grid-cols-3">
                <span className="text-muted">Phone &amp; Location</span>
                <span className="text-title span-two">
                  {selectedTenant.phone || '—'} · {selectedTenant.location || '—'}
                </span>
              </div>
              <div className="p-2-5x4 grid-cols-3">
                <span className="text-muted">Timezone &amp; Currency</span>
                <span className="text-title span-two">
                  {selectedTenant.timezone || 'Asia/Kolkata'} · {selectedTenant.currency || 'INR'}
                  {selectedTenant.gstin ? ` · GSTIN: ${selectedTenant.gstin}` : ''}
                </span>
              </div>
              <div className="p-2-5x4 grid-cols-3">
                <span className="text-muted">Support Team</span>
                <span className="medium text-strong-2 span-two">
                  {managerCount} Manager · {l1Count + l2Count} Agents
                </span>
              </div>
              <div className="p-2-5x4 grid-cols-3">
                <span className="text-muted">Industry</span>
                <span className="span-two">
                  <span className="rounded-full medium text-body-2 bg-surface-subtle p-0-5x2-5">
                    {selectedTenant.industry}
                  </span>
                </span>
              </div>
            </div>
          </div>

          {/* 2. Plan & Quota Consumption */}
          <div className="card">
            <div className="text-body bold text-strong-2">Plan &amp; Quota Consumption</div>
            <div>
              <div className="text-small text-muted medium companies-assigned-subscription-plan-text">
                Assigned Subscription Plan
              </div>
              <div className="text-small rounded-3-border text-semibold text-strong-2 bg-surface-muted companies-panel">
                {trial.isTrial
                  ? `14-Day Free Trial (${trial.daysRemaining} days left)`
                  : `${plan?.name || selectedTenant.plan} — ${formatINR(plan?.monthlyPrice || 0)}/mo (${plan?.maxAgents || selectedTenant.maxAgents || 15} agents)`}
              </div>
            </div>

            <div className="stack-sm text-small pad-top">
              <div>
                <div className="between mb-1 flex">
                  <span className="text-secondary">Support Agents</span>
                  <strong className="text-strong">
                    {l1Count + l2Count} / {plan?.maxAgents || selectedTenant.maxAgents || 15}
                  </strong>
                </div>
                <div className="rounded-full overflow-hidden bg-surface-subtle h-2">
                  <div
                    className="rounded-full bg-28a735 h-100"
                    style={{
                      width: `${Math.min(
                        100,
                        Math.round(
                          ((l1Count + l2Count) /
                            Math.max(1, plan?.maxAgents || selectedTenant.maxAgents || 15)) *
                            100
                        )
                      )}%`,
                    }}
                  />
                </div>
              </div>
              <div>
                <div className="between mb-1 flex">
                  <span className="text-secondary">Monthly Ticket Quota</span>
                  <strong className="text-strong">
                    {selectedTenant.monthlyTickets || 0} /{' '}
                    {plan?.maxTicketsPerMonth || selectedTenant.maxTicketsPerMonth || 1000}
                  </strong>
                </div>
                <div className="rounded-full overflow-hidden bg-surface-subtle h-2">
                  <div
                    className="rounded-full bg-28a735 h-100"
                    style={{
                      width: `${Math.min(
                        100,
                        Math.round(
                          ((selectedTenant.monthlyTickets || 0) /
                            Math.max(
                              1,
                              plan?.maxTicketsPerMonth || selectedTenant.maxTicketsPerMonth || 1000
                            )) *
                            100
                        )
                      )}%`,
                    }}
                  />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom 2-Column Grid (Image 2 style): SaaS Subscription Invoices & Support History */}
        <div className="grid-1 gap-5 companies-tenant-profile-isolation-grid">
          {/* 3. SaaS Subscription Invoices */}
          <div className="stack-sm rounded-4-border-80 p-6-bg-surface-shadow">
            <div className="text-body bold text-strong-2">SaaS Subscription Invoices</div>
            {(() => {
              const tenantInvoices = invoices.filter(
                (inv) =>
                  inv.tenantId === selectedTenant.id &&
                  inv.status !== 'Trial' &&
                  !String(inv.id || '').startsWith('TRIAL-')
              )
              if (tenantInvoices.length === 0) {
                return (
                  <div className="text-small text-muted pt-2-pb-2">
                    No paid subscription invoices recorded yet.
                  </div>
                )
              }
              return (
                <div className="divided-list text-small rounded-3-border overflow-hidden">
                  {tenantInvoices.map((inv) => (
                    <div key={inv.id} className="row between p-2-5x4">
                      <div>
                        <span className="mono-bold text-strong-2">{inv.id}</span> ·{' '}
                        <span className="text-secondary">{inv.plan} ({inv.cycle})</span>
                      </div>
                      <div className="row gap-3">
                        <span className="text-semibold text-strong-2">{formatINR(inv.amount)}</span>
                        <span className="rounded-full text-semibold text-success-700 bg-success-50 p-0-5x2">
                          {inv.status}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )
            })()}
          </div>

          {/* 4. Support History */}
          <div className="stack-sm rounded-4-border-80 p-6-bg-surface-shadow">
            <div className="text-body bold text-strong-2">Support History</div>
            {(() => {
              const tenantSupport = supportTickets.filter(
                (tk) => tk.tenantId === selectedTenant.id
              )
              if (tenantSupport.length === 0) {
                return (
                  <div className="text-small text-muted pt-2-pb-2">
                    No platform support tickets raised by this organization.
                  </div>
                )
              }
              return (
                <div className="divided-list text-small rounded-3-border overflow-hidden">
                  {tenantSupport.map((tk) => (
                    <div key={tk.id} className="row between gap-3 p-2-5x4">
                      <div>
                        <span className="text-bold-primary-dark code-text">{tk.id}</span> ·{' '}
                        <span className="text-medium-weight-strong">{tk.subject}</span>
                      </div>
                      <span className="rounded-full text-semibold text-body-2 bg-surface-subtle p-0-5x2">
                        {tk.status}
                      </span>
                    </div>
                  ))}
                </div>
              )
            })()}
          </div>
        </div>
      </div>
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
          onClick={() => {
            setOnboardError('')
            setOnboardOpen(true)
          }}
        >
          Create Business Owner
        </Button>
      </div>

      {/* Filters */}
      <div className="row toolbar-box wrap-gap-2-5">
        <div className="relative-full-width search-box-narrow">
          <Search className="icon-md text-faint pointer-events-none absolute-left-3 top-2-5" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value)
              setPage(1)
            }}
            placeholder="Search org, owner, email..."
            className="input input-sm full-width-pl-9"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value)
            setPage(1)
          }}
          className="input input-sm"
        >
          <option value="all">Status</option>
          <option value="active">Active</option>
          <option value="non_active">Non-Active</option>
        </select>
        <select
          value={planFilter}
          onChange={(e) => {
            setPlanFilter(e.target.value)
            setPage(1)
          }}
          className="input input-sm"
        >
          <option value="all">Plan</option>
          <option value="trial">Trial</option>
          {plans.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>
        <button
          type="button"
          onClick={handleExportCsv}
          className="btn btn-secondary btn-sm push-right"
        >
          <Download className="icon-sm" />
          Export
        </button>
      </div>

      {/* Unified Business Owners & Lifecycle Table */}
      <div className="table-card">
        <div className="table-scroll">
          <table className="data-table companies-organization-table">
            <thead>
              <tr className="text-small text-semibold fill-primary">
                <th className="data-cell">Organization</th>
                <th className="data-cell">Business Owner</th>
                <th className="data-cell">Plan</th>
                <th className="data-cell">Plan Start &amp; End</th>
                <th className="data-cell">Team &amp; Modules</th>
                <th className="data-cell">Status</th>
                <th className="data-cell">Created</th>
                <th className="text-right data-cell">Action</th>
              </tr>
            </thead>
            <tbody className="divided-list text-small">
              {paged.length === 0 ? (
                <tr>
                  <td colSpan={8} className="text-center-muted text-small pt-10-pb-10">
                    No organizations match your filters.
                  </td>
                </tr>
              ) : (
                paged.map((t) => {
                  const trial = getTrialStatus(t)
                  const plan = plans.find((p) => p.id === t.planId)
                  const tenantUsers = allUsers.filter((u) => u.companyId === t.id && u.status === 'active')
                  const agentCount = tenantUsers.filter((u) =>
                    isAgentRole(normalizeRole(u.role, u.tier))
                  ).length
                  const managerCount = tenantUsers.filter(
                    (u) => normalizeRole(u.role, u.tier) === 'MANAGER'
                  ).length
                  const planStart = t.subscriptionStartedAt || t.joinedAt || t.createdAt
                  const planEnd = t.renewalDate || trial.trialEndsAt
                  return (
                    <tr key={t.id} className="hover-bg-surface-muted-70 smooth">
                      <td className="data-cell">
                        <div className="row gap-2-5">
                          <div className="row size-8 text-success-700 bg-success-50 keep-size companies-icon-box">
                            <Store className="icon-md" />
                          </div>
                          <div>
                            <div className="text-semibold text-strong-2">{t.name}</div>
                            <div className="text-11px text-muted">{t.industry}</div>
                          </div>
                        </div>
                      </td>
                      <td className="data-cell">
                        <div className="text-medium-weight-strong">{t.ownerName}</div>
                        <div className="text-11px text-muted">{t.ownerEmail}</div>
                        {t.phone && <div className="text-tiny-faint">{t.phone}</div>}
                      </td>
                      <td className="nowrap data-cell">
                        {t.status === 'trial' ? (
                          <>
                            <span className="inline-row rounded-full text-semibold bg-sky-50-sky-700 p-0-5x2-5 companies-trial-label-2">
                              Trial
                            </span>
                            <div className="text-11px text-muted mt-0-5">
                              {trial.daysRemaining}d left
                            </div>
                          </>
                        ) : (
                          <>
                            <span className="inline-row rounded-full text-semibold text-primary-dark bg-primary-50 companies-label">
                              {plan?.name || t.plan || 'Starter'}
                            </span>
                            {plan?.monthlyPrice > 0 && (
                              <div className="text-11px text-muted mt-0-5">
                                {formatINR(plan.monthlyPrice)}/mo
                              </div>
                            )}
                          </>
                        )}
                      </td>
                      <td className="text-11px nowrap data-cell-secondary">
                        <div>Start: {formatDate(planStart)}</div>
                        <div className="text-muted">End: {formatDate(planEnd)}</div>
                      </td>
                      <td className="text-11px nowrap data-cell-secondary">
                        <div className="medium text-title">
                          Agents: {agentCount}/{plan?.maxAgents || t.maxAgents || 15} · {managerCount} Mgr
                        </div>
                        <div className="text-muted">
                          {(plan?.enabledModules || []).length} modules enabled
                        </div>
                      </td>
                      <td className="nowrap data-cell">
                        {t.status === 'suspended' || trial.isExpired ? (
                          <span className="inline-row text-small rounded-full medium bg-danger-50 companies-suspended-label">
                            <Ban className="icon-xs" /> Non-Active
                          </span>
                        ) : (
                          <span className="inline-row text-small rounded-full medium text-success-700 companies-active-label">
                            <CheckCircle2 className="icon-xs" /> Active
                          </span>
                        )}
                      </td>
                      <td className="text-muted nowrap data-cell">
                        {formatDate(t.joinedAt || t.createdAt)}
                      </td>
                      <td className="text-right nowrap data-cell">
                        <Dropdown
                          trigger={
                            <button
                              type="button"
                              aria-label={`Actions for ${t.name}`}
                              className="p-1-5-rounded-2 text-muted clickable hover-bg-surface-subtle bg-surface companies-button"
                            >
                              <MoreVertical className="icon-md" />
                            </button>
                          }
                          items={[
                            {
                              label: 'View Details',
                              icon: <Eye className="icon-md" />,
                              onClick: () => setSearchParams({ tenant: t.id }),
                            },
                            {
                              label: 'Edit Details',
                              icon: <Edit3 className="icon-md" />,
                              onClick: () => {
                                setEditError('')
                                setEditTarget({ ...t })
                              },
                            },
                            {
                              label: 'Change Plan',
                              icon: <ArrowLeftRight className="icon-md" />,
                              onClick: () => {
                                setNextPlanId(t.planId || plans[0]?.id || 'plan-growth')
                                setChangePlanTarget(t)
                              },
                            },
                            { divider: true },
                            {
                              label: t.status === 'suspended' ? 'Reactivate Business' : 'Suspend Business',
                              icon:
                                t.status === 'suspended' ? (
                                  <CheckCircle2 className="icon-md" />
                                ) : (
                                  <Ban className="icon-md" />
                                ),
                              danger: t.status !== 'suspended',
                              onClick: () => setConfirmToggle(t),
                            },
                            {
                              label: 'Delete Business',
                              icon: <Trash2 className="icon-md" />,
                              danger: true,
                              onClick: () => setConfirmDelete(t),
                            },
                          ]}
                        />
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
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
      <Modal
        open={onboardOpen}
        onClose={() => setOnboardOpen(false)}
        title="Create Business / Tenant"
        size="lg"
      >
        <form onSubmit={handleOnboard} className="stack-lg">
          {onboardError && (
            <div className="text-small medium bg-danger-50 text-danger-700 rounded-3 companies-onboard-error-panel">
              {onboardError}
            </div>
          )}

          <div className="stack-sm">
            <div className="text-small text-muted bold caps">
              Business Information
            </div>
            <div className="grid-1 gap-3 form-grid">
              <Input
                label="Office Name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Acme Tech Pvt Ltd"
                required
              />
              <div className="field-stack anchor">
                <label className="text-small block text-semibold text-body-2">Industry</label>
                <button
                  type="button"
                  onClick={() => setIndustryDropdownOpen((o) => !o)}
                  className="row text-body rounded-3-border between full-width companies-industry-dropdown-open-button"
                >
                  <span className="ellipsis">{industry || 'Select industry'}</span>
                  <ChevronDown
                    className={`companies-chevron-down-icon ${
                      industryDropdownOpen ? 'flipped' : ''
                    }`}
                  />
                </button>
                {industryDropdownOpen && (
                  <div className="rounded-4-border overflow-hidden mt-1-5 bg-surface absolute companies-add-box">
                    <div className="stack-0-5 overflow-y-auto max-h-56 p-1-5">
                      {industries.map((item) => {
                        const selected = item === industry
                        return (
                          <button
                            key={item}
                            type="button"
                            onClick={() => {
                              setIndustry(item)
                              setIndustryDropdownOpen(false)
                            }}
                            className={`companies-item-button ${
                              selected
                                ? 'companies-item-button-selected'
                                : 'menu-idle'
                            }`}
                          >
                            {item}
                          </button>
                        )
                      })}
                    </div>
                    <div className="row bg-surface-muted-70 gap-2 border-top-light p-2">
                      <input
                        type="text"
                        value={newIndustry}
                        onChange={(e) => setNewIndustry(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault()
                            const trimmed = newIndustry.trim()
                            if (!trimmed) return
                            dispatch(addIndustry(trimmed))
                            setIndustry(trimmed)
                            setNewIndustry('')
                            setIndustryDropdownOpen(false)
                          }
                        }}
                        placeholder="Enter new item"
                        className="input input-sm fill-space"
                      />
                      <button
                        type="button"
                        disabled={!newIndustry.trim()}
                        onClick={() => {
                          const trimmed = newIndustry.trim()
                          if (!trimmed) return
                          dispatch(addIndustry(trimmed))
                          setIndustry(trimmed)
                          setNewIndustry('')
                          setIndustryDropdownOpen(false)
                        }}
                        className="btn btn-secondary btn-sm keep-size"
                      >
                        <Plus className="icon-sm" /> Add
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
            <div className="grid-1 gap-3 three-column-grid-tight">
              <Input
                label="GST IN"
                value={contactPerson}
                onChange={(e) => setContactPerson(e.target.value)}
                placeholder="27AAACR5055K1Z7 "
                required
              />
              <Input
                label="Office Email"
                type="email"
                value={contactEmail}
                onChange={(e) => setContactEmail(e.target.value)}
                placeholder="contact@company.in"
                required
              />
              <Input
                label="Office Number"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+91 98450 22101"
                required
              />
            </div>
          </div>

          <div className="stack-sm pt-2-border-top-light">
            <div className="text-small text-muted bold caps">
              Business Owner Account
            </div>
            <div className="grid-1 gap-3 form-grid">
              <Input
                label="Owner Name"
                value={ownerName}
                onChange={(e) => setOwnerName(e.target.value)}
                placeholder="Priya Sharma"
                required
              />
              <Input
                label="Login Email"
                type="email"
                value={ownerEmail}
                onChange={(e) => setOwnerEmail(e.target.value)}
                placeholder="owner@company.in"
                required
              />
            </div>
            <div className="grid-1 gap-3 form-grid">
              <div className="anchor">
                <Input
                  label="Create Password"
                  type={showPassword ? 'text' : 'password'}
                  value={ownerPassword}
                  onChange={(e) => setOwnerPassword(e.target.value)}
                  placeholder="Min 6 characters"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((s) => !s)}
                  aria-label="Toggle password visibility"
                  className="hover-body text-faint clickable absolute companies-toggle-password-visibility-button"
                >
                  {showPassword ? <EyeOff className="icon-md" /> : <Eye className="icon-md" />}
                </button>
              </div>
              <Input
                label="Confirm Password"
                type={showPassword ? 'text' : 'password'}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter password"
                required
              />
            </div>
          </div>

          <div className="stack-sm pt-2-border-top-light">
            <Select
              label="Initial Plan"
              value={initialSelection}
              onChange={(e) => setInitialSelection(e.target.value)}
              options={[
                { value: 'trial', label: '14 Days Free Trial (Full Eligible Access)' },
                ...plans.map((p) => ({
                  value: p.id,
                  label: `${p.name} (${formatINR(p.monthlyPrice)}/mo)`,
                })),
              ]}
            />
          </div>

          <div className="justify-end flex-gap-2 pt-2">
            <Button variant="secondary" type="button" onClick={() => setOnboardOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" type="submit">
              Create Business &amp; Owner Account
            </Button>
          </div>
        </form>
      </Modal>

      {/* Secure Creation Confirmation Modal */}
      <Modal
        open={Boolean(createdCredentials)}
        onClose={() => setCreatedCredentials(null)}
        title="Business & Owner Account Created"
        description="Save these initial credentials now. Passwords are never stored in plaintext or audit logs."
      >
        {createdCredentials && (
          <div className="stack-md text-small">
            <div className="stack-xs p-4 bg-success-50 rounded-3 border-success-200">
              <div><span className="text-muted">Business:</span> <strong>{createdCredentials.businessName}</strong> ({createdCredentials.slug})</div>
              <div><span className="text-muted">Plan:</span> <strong>{createdCredentials.planLabel}</strong></div>
              <div><span className="text-muted">Owner Name:</span> <strong>{createdCredentials.ownerName}</strong></div>
              <div><span className="text-muted">Login Email:</span> <strong className="code-text">{createdCredentials.loginEmail}</strong></div>
              <div><span className="text-muted">Initial Password:</span> <strong className="code-text">{createdCredentials.initialPassword}</strong></div>
            </div>
            <div className="justify-end flex">
              <Button variant="primary" onClick={() => setCreatedCredentials(null)}>
                Done
              </Button>
            </div>
          </div>
        )}
      </Modal>

      {/* Change Plan Modal */}
      <Modal
        open={Boolean(changePlanTarget)}
        onClose={() => setChangePlanTarget(null)}
        title={`Change Plan — ${changePlanTarget?.name || ''}`}
        size="md"
      >
        {changePlanTarget && (() => {
          const currentPlan = plans.find((p) => p.id === changePlanTarget.planId)
          const selectedPlan = plans.find((p) => p.id === nextPlanId) || plans[0]
          return (
            <form
              onSubmit={(e) => {
                e.preventDefault()
                dispatch(assignTenantPlan(changePlanTarget.id, nextPlanId))
                setChangePlanTarget(null)
              }}
              className="stack-md"
            >
              {/* Business & Owner Summary */}
              <div className="stack-tight text-small rounded-3-border p-3-5 bg-surface-muted">
                <div className="bold text-strong-2">
                  {changePlanTarget.name} <span className="text-muted normal">({changePlanTarget.industry})</span>
                </div>
                <div className="text-secondary">
                  Owner: <span className="text-semibold-title">{changePlanTarget.ownerName}</span> · {changePlanTarget.ownerEmail}
                </div>
                <div className="text-secondary">
                  Current Plan: <span className="text-semibold text-primary-dark">{currentPlan?.name || changePlanTarget.plan || 'Trial'}</span> · Status: <span className="text-semibold capitalize">{changePlanTarget.status}</span>
                </div>
              </div>

              <Select
                label="Select New Plan"
                value={nextPlanId}
                onChange={(e) => setNextPlanId(e.target.value)}
                options={plans.map((p) => ({
                  value: p.id,
                  label: `${p.name} (${formatINR(p.monthlyPrice)}/mo)`,
                }))}
              />

              {/* Selected Plan Details */}
              {selectedPlan && (
                <div className="text-small-stack-2-5 p-4 rounded-3 companies-name-panel-2">
                  <div className="row between">
                    <span className="bold text-strong-2">{selectedPlan.name} Plan Details</span>
                    <span className="text-bold-primary-dark">
                      {formatINR(selectedPlan.monthlyPrice)}/mo · {formatINR(selectedPlan.annualPrice || selectedPlan.monthlyPrice * 10)}/yr
                    </span>
                  </div>
                  <div className="text-11px half-grid-tight text-body-2 companies-max-agents-grid">
                    <div>Max Agents: <strong>{selectedPlan.maxAgents}</strong></div>
                    <div>Departments: <strong>{selectedPlan.maxDepartments}</strong></div>
                    <div>Queues: <strong>{selectedPlan.maxQueues}</strong></div>
                    <div>Tickets/mo: <strong>{selectedPlan.maxTicketsPerMonth}</strong></div>
                    <div>Messages/mo: <strong>{selectedPlan.maxMessagesPerMonth}</strong></div>
                    <div>Modules: <strong>{(selectedPlan.enabledModules || []).length}</strong></div>
                  </div>
                  {Array.isArray(selectedPlan.enabledModules) && selectedPlan.enabledModules.length > 0 && (
                    <div className="wrap-pt-1 flex gap-1">
                      {selectedPlan.enabledModules.slice(0, 6).map((mod) => (
                        <span
                          key={mod}
                          className="companies-mod-label"
                        >
                          {mod}
                        </span>
                      ))}
                      {selectedPlan.enabledModules.length > 6 && (
                        <span className="text-10px-muted p-0-5x2">
                          +{selectedPlan.enabledModules.length - 6} more
                        </span>
                      )}
                    </div>
                  )}
                </div>
              )}

              <div className="justify-end flex-gap-2 pt-2-border-top-light">
                <Button variant="secondary" type="button" onClick={() => setChangePlanTarget(null)}>
                  Cancel
                </Button>
                <Button variant="primary" type="submit">
                  Submit &amp; Update Plan
                </Button>
              </div>
            </form>
          )
        })()}
      </Modal>

      {/* Edit Business Modal */}
      <Modal
        open={Boolean(editTarget)}
        onClose={() => setEditTarget(null)}
        title="Edit Business Details"
      >
        {editTarget && (
          <form onSubmit={handleEditSave} className="stack-md">
            {editError && (
              <div className="text-small medium bg-danger-50 text-danger-700 rounded-3 companies-onboard-error-panel">
                {editError}
              </div>
            )}
            <Input
              label="Organization Name"
              value={editTarget.name}
              onChange={(e) => setEditTarget({ ...editTarget, name: e.target.value })}
              required
            />
            <div className="grid-1 gap-3 form-grid">
              <Select
                label="Industry"
                value={editTarget.industry}
                onChange={(e) => setEditTarget({ ...editTarget, industry: e.target.value })}
                options={industries.map((i) => ({ value: i, label: i }))}
              />
              <Select
                label="Plan"
                value={editTarget.planId}
                onChange={(e) => setEditTarget({ ...editTarget, planId: e.target.value })}
                options={plans.map((p) => ({ value: p.id, label: p.name }))}
              />
            </div>
            <div className="grid-1 gap-3 form-grid">
              <Input
                label="Business Owner Name"
                value={editTarget.ownerName}
                onChange={(e) => setEditTarget({ ...editTarget, ownerName: e.target.value })}
                required
              />
              <Input
                label="Phone"
                value={editTarget.phone || ''}
                onChange={(e) => setEditTarget({ ...editTarget, phone: e.target.value })}
              />
            </div>
            <Input
              label="Location"
              value={editTarget.location || ''}
              onChange={(e) => setEditTarget({ ...editTarget, location: e.target.value })}
            />
            <div className="justify-end flex-gap-2 pt-2">
              <Button variant="secondary" type="button" onClick={() => setEditTarget(null)}>
                Cancel
              </Button>
              <Button variant="primary" type="submit">
                Save Changes
              </Button>
            </div>
          </form>
        )}
      </Modal>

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
    </div>
  )
}
