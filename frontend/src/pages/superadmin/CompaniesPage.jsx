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
} from '@/components/ui'
import { isAgentRole, normalizeRole } from '@/utils/domain/permissions'
import { getTrialStatus } from '@/services/tenantService'
import { usePlatformStore } from '@/store/platformStore'
import { useUserStore } from '@/store/userStore'
import { formatDate, formatINR } from '@/utils/helpers/formatters'

function TenantStatusBadge({ status, isExpired }) {
  if (isExpired) {
    return (
      <span className="companies-expired-trial-label">
        <Clock className="icon-xs" /> Expired Trial
      </span>
    )
  }
  if (status === 'trial') {
    return (
      <span className="companies-trial-label">
        <Clock className="icon-xs" /> Trial
      </span>
    )
  }
  if (status === 'suspended') {
    return (
      <span className="companies-suspended-label">
        <Ban className="icon-xs" /> Suspended
      </span>
    )
  }
  return (
    <span className="companies-active-label">
      <CheckCircle2 className="icon-xs" /> Active
    </span>
  )
}

const PAGE_SIZE = 6

export default function CompaniesPage() {
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()

  const tenants = usePlatformStore((s) => s.tenants)
  const plans = usePlatformStore((s) => s.plans)
  const invoices = usePlatformStore((s) => s.invoices)
  const supportTickets = usePlatformStore((s) => s.supportTickets)
  const industries = usePlatformStore((s) => s.industries)
  const addTenant = usePlatformStore((s) => s.addTenant)
  const updateTenant = usePlatformStore((s) => s.updateTenant)
  const assignTenantPlan = usePlatformStore((s) => s.assignTenantPlan)
  const toggleTenantStatus = usePlatformStore((s) => s.toggleTenantStatus)
  const deleteTenant = usePlatformStore((s) => s.deleteTenant)
  const addIndustry = usePlatformStore((s) => s.addIndustry)
  const allUsers = useUserStore((s) => s.users)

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
    const res = addTenant({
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
    })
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
    const res = updateTenant(editTarget.id, {
      name: editTarget.name,
      industry: editTarget.industry,
      ownerName: editTarget.ownerName,
      phone: editTarget.phone,
      location: editTarget.location,
      planId: editTarget.planId,
    })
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
        <div className="companies-super-admin-bar">
          <div>
            <div className="stat-label">
              Super Admin <span className="dot-separator">/</span> Business Owners{' '}
              <span className="dot-separator">/</span>{' '}
              <span className="text-medium-weight-title">{selectedTenant.name}</span>
            </div>
            <h1 className="page-title">{selectedTenant.name}</h1>
            <p className="text-small-muted-spaced">
              {selectedTenant.industry} · Tenant ID: {selectedTenant.id} · Slug: {selectedTenant.slug || `/${selectedTenant.id}`}
            </p>
          </div>
          <div className="row">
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
        <div className="companies-tenant-profile-isolation-grid">
          {/* 1. Tenant Profile & Isolation Summary */}
          <div className="card">
            <div className="card-title">
              Tenant Profile &amp; Isolation Summary
            </div>
            <div className="companies-status-text">
              <div className="companies-status-grid">
                <span className="text-muted">Status</span>
                <div className="span-two">
                  <TenantStatusBadge status={selectedTenant.status} isExpired={trial.isExpired} />
                </div>
              </div>
              <div className="companies-status-grid">
                <span className="text-muted">Owner</span>
                <span className="companies-owner-name-label">
                  {selectedTenant.ownerName} ({selectedTenant.ownerEmail})
                </span>
              </div>
              <div className="companies-status-grid">
                <span className="text-muted">Phone &amp; Location</span>
                <span className="companies-phone-label">
                  {selectedTenant.phone || '—'} · {selectedTenant.location || '—'}
                </span>
              </div>
              <div className="companies-status-grid">
                <span className="text-muted">Timezone &amp; Currency</span>
                <span className="companies-phone-label">
                  {selectedTenant.timezone || 'Asia/Kolkata'} · {selectedTenant.currency || 'INR'}
                  {selectedTenant.gstin ? ` · GSTIN: ${selectedTenant.gstin}` : ''}
                </span>
              </div>
              <div className="companies-status-grid">
                <span className="text-muted">Support Team</span>
                <span className="companies-owner-name-label">
                  {managerCount} Manager · {l1Count + l2Count} Agents
                </span>
              </div>
              <div className="companies-status-grid">
                <span className="text-muted">Industry</span>
                <span className="span-two">
                  <span className="companies-industry-label">
                    {selectedTenant.industry}
                  </span>
                </span>
              </div>
            </div>
          </div>

          {/* 2. Plan & Quota Consumption */}
          <div className="card">
            <div className="card-title">Plan &amp; Quota Consumption</div>
            <div>
              <div className="companies-assigned-subscription-plan-text">
                Assigned Subscription Plan
              </div>
              <div className="companies-panel">
                {trial.isTrial
                  ? `14-Day Free Trial (${trial.daysRemaining} days left)`
                  : `${plan?.name || selectedTenant.plan} — ${formatINR(plan?.monthlyPrice || 0)}/mo (${plan?.maxAgents || selectedTenant.maxAgents || 15} agents)`}
              </div>
            </div>

            <div className="companies-support-agents-stack">
              <div>
                <div className="companies-support-agents-bar">
                  <span className="text-secondary">Support Agents</span>
                  <strong className="text-strong">
                    {l1Count + l2Count} / {plan?.maxAgents || selectedTenant.maxAgents || 15}
                  </strong>
                </div>
                <div className="progress-track">
                  <div
                    className="progress-fill"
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
                <div className="companies-support-agents-bar">
                  <span className="text-secondary">Monthly Ticket Quota</span>
                  <strong className="text-strong">
                    {selectedTenant.monthlyTickets || 0} /{' '}
                    {plan?.maxTicketsPerMonth || selectedTenant.maxTicketsPerMonth || 1000}
                  </strong>
                </div>
                <div className="progress-track">
                  <div
                    className="progress-fill"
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
        <div className="companies-tenant-profile-isolation-grid">
          {/* 3. SaaS Subscription Invoices */}
          <div className="companies-saa-subscription-invoices-card">
            <div className="card-title">SaaS Subscription Invoices</div>
            {(() => {
              const tenantInvoices = invoices.filter(
                (inv) =>
                  inv.tenantId === selectedTenant.id &&
                  inv.status !== 'Trial' &&
                  !String(inv.id || '').startsWith('TRIAL-')
              )
              if (tenantInvoices.length === 0) {
                return (
                  <div className="companies-paid-subscription-invoices-text">
                    No paid subscription invoices recorded yet.
                  </div>
                )
              }
              return (
                <div className="companies-status-text">
                  {tenantInvoices.map((inv) => (
                    <div key={inv.id} className="companies-id-bar">
                      <div>
                        <span className="companies-id-label">{inv.id}</span> ·{' '}
                        <span className="text-secondary">{inv.plan} ({inv.cycle})</span>
                      </div>
                      <div className="row-lg">
                        <span className="text-semibold-strong">{formatINR(inv.amount)}</span>
                        <span className="companies-status-label">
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
          <div className="companies-saa-subscription-invoices-card">
            <div className="card-title">Support History</div>
            {(() => {
              const tenantSupport = supportTickets.filter(
                (tk) => tk.tenantId === selectedTenant.id
              )
              if (tenantSupport.length === 0) {
                return (
                  <div className="companies-paid-subscription-invoices-text">
                    No platform support tickets raised by this organization.
                  </div>
                )
              }
              return (
                <div className="companies-status-text">
                  {tenantSupport.map((tk) => (
                    <div key={tk.id} className="companies-id-bar-2">
                      <div>
                        <span className="companies-id-label-2">{tk.id}</span> ·{' '}
                        <span className="text-medium-weight-strong">{tk.subject}</span>
                      </div>
                      <span className="companies-status-label-2">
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
      <div className="page-header">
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
      <div className="toolbar-compact">
        <div className="search-box-narrow">
          <Search className="search-icon" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value)
              setPage(1)
            }}
            placeholder="Search org, owner, email..."
            className="companies-search-org-owner-input"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value)
            setPage(1)
          }}
          className="companies-status-select"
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
          className="companies-status-select"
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
          className="toolbar-button"
        >
          <Download className="icon-sm" />
          Export
        </button>
      </div>

      {/* Unified Business Owners & Lifecycle Table */}
      <div className="table-card">
        <div className="table-scroll">
          <table className="companies-organization-table">
            <thead>
              <tr className="companies-organization-table-row">
                <th className="data-cell">Organization</th>
                <th className="data-cell">Business Owner</th>
                <th className="data-cell">Plan</th>
                <th className="data-cell">Plan Start &amp; End</th>
                <th className="data-cell">Team &amp; Modules</th>
                <th className="data-cell">Status</th>
                <th className="data-cell">Created</th>
                <th className="data-cell-right">Action</th>
              </tr>
            </thead>
            <tbody className="table-body">
              {paged.length === 0 ? (
                <tr>
                  <td colSpan={8} className="companies-organizations-match-filters-table-cell">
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
                    <tr key={t.id} className="data-row">
                      <td className="data-cell">
                        <div className="row-md">
                          <div className="companies-icon-box">
                            <Store className="icon-md" />
                          </div>
                          <div>
                            <div className="text-semibold-strong">{t.name}</div>
                            <div className="text-tiny-muted">{t.industry}</div>
                          </div>
                        </div>
                      </td>
                      <td className="data-cell">
                        <div className="text-medium-weight-strong">{t.ownerName}</div>
                        <div className="text-tiny-muted">{t.ownerEmail}</div>
                        {t.phone && <div className="text-tiny-faint">{t.phone}</div>}
                      </td>
                      <td className="data-cell-nowrap">
                        {t.status === 'trial' ? (
                          <>
                            <span className="companies-trial-label-2">
                              Trial
                            </span>
                            <div className="text-tiny-muted-spaced">
                              {trial.daysRemaining}d left
                            </div>
                          </>
                        ) : (
                          <>
                            <span className="companies-label">
                              {plan?.name || t.plan || 'Starter'}
                            </span>
                            {plan?.monthlyPrice > 0 && (
                              <div className="text-tiny-muted-spaced">
                                {formatINR(plan.monthlyPrice)}/mo
                              </div>
                            )}
                          </>
                        )}
                      </td>
                      <td className="companies-start-table-cell">
                        <div>Start: {formatDate(planStart)}</div>
                        <div className="text-muted">End: {formatDate(planEnd)}</div>
                      </td>
                      <td className="companies-start-table-cell">
                        <div className="text-medium-weight-title">
                          Agents: {agentCount}/{plan?.maxAgents || t.maxAgents || 15} · {managerCount} Mgr
                        </div>
                        <div className="text-muted">
                          {(plan?.enabledModules || []).length} modules enabled
                        </div>
                      </td>
                      <td className="data-cell-nowrap">
                        {t.status === 'suspended' || trial.isExpired ? (
                          <span className="companies-suspended-label">
                            <Ban className="icon-xs" /> Non-Active
                          </span>
                        ) : (
                          <span className="companies-active-label">
                            <CheckCircle2 className="icon-xs" /> Active
                          </span>
                        )}
                      </td>
                      <td className="companies-table-cell">
                        {formatDate(t.joinedAt || t.createdAt)}
                      </td>
                      <td className="data-cell-right-nowrap">
                        <Dropdown
                          trigger={
                            <button
                              type="button"
                              aria-label={`Actions for ${t.name}`}
                              className="companies-button"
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
        <div className="table-footer">
          <span>
            Showing {paged.length} of {filtered.length} organization(s)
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

      {/* Create Business / Tenant Modal */}
      <Modal
        open={onboardOpen}
        onClose={() => setOnboardOpen(false)}
        title="Create Business / Tenant"
        size="lg"
      >
        <form onSubmit={handleOnboard} className="stack-lg">
          {onboardError && (
            <div className="companies-onboard-error-panel">
              {onboardError}
            </div>
          )}

          <div className="stack-sm">
            <div className="caps-label-bold">
              Business Information
            </div>
            <div className="form-grid">
              <Input
                label="Office Name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Acme Tech Pvt Ltd"
                required
              />
              <div className="companies-industry-stack">
                <label className="field-label-flat">Industry</label>
                <button
                  type="button"
                  onClick={() => setIndustryDropdownOpen((o) => !o)}
                  className="companies-industry-dropdown-open-button"
                >
                  <span className="ellipsis">{industry || 'Select industry'}</span>
                  <ChevronDown
                    className={`companies-chevron-down-icon ${
                      industryDropdownOpen ? 'flipped' : ''
                    }`}
                  />
                </button>
                {industryDropdownOpen && (
                  <div className="companies-add-box">
                    <div className="companies-stack">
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
                    <div className="companies-add-row">
                      <input
                        type="text"
                        value={newIndustry}
                        onChange={(e) => setNewIndustry(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault()
                            const trimmed = newIndustry.trim()
                            if (!trimmed) return
                            addIndustry(trimmed)
                            setIndustry(trimmed)
                            setNewIndustry('')
                            setIndustryDropdownOpen(false)
                          }
                        }}
                        placeholder="Enter new item"
                        className="companies-enter-new-item-input"
                      />
                      <button
                        type="button"
                        disabled={!newIndustry.trim()}
                        onClick={() => {
                          const trimmed = newIndustry.trim()
                          if (!trimmed) return
                          addIndustry(trimmed)
                          setIndustry(trimmed)
                          setNewIndustry('')
                          setIndustryDropdownOpen(false)
                        }}
                        className="companies-add-button"
                      >
                        <Plus className="icon-sm" /> Add
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
            <div className="three-column-grid-tight">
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

          <div className="companies-business-owner-account-stack">
            <div className="caps-label-bold">
              Business Owner Account
            </div>
            <div className="form-grid">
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
            <div className="form-grid">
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
                  className="companies-toggle-password-visibility-button"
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

          <div className="companies-business-owner-account-stack">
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

          <div className="companies-cancel-actions">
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
          <div className="form-stack">
            <div className="companies-slug-panel">
              <div><span className="text-muted">Business:</span> <strong>{createdCredentials.businessName}</strong> ({createdCredentials.slug})</div>
              <div><span className="text-muted">Plan:</span> <strong>{createdCredentials.planLabel}</strong></div>
              <div><span className="text-muted">Owner Name:</span> <strong>{createdCredentials.ownerName}</strong></div>
              <div><span className="text-muted">Login Email:</span> <strong className="code-text">{createdCredentials.loginEmail}</strong></div>
              <div><span className="text-muted">Initial Password:</span> <strong className="code-text">{createdCredentials.initialPassword}</strong></div>
            </div>
            <div className="align-end">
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
                assignTenantPlan(changePlanTarget.id, nextPlanId)
                setChangePlanTarget(null)
              }}
              className="stack-md"
            >
              {/* Business & Owner Summary */}
              <div className="companies-name-panel">
                <div className="text-bold-strong">
                  {changePlanTarget.name} <span className="companies-industry-label-2">({changePlanTarget.industry})</span>
                </div>
                <div className="text-secondary">
                  Owner: <span className="text-semibold-title">{changePlanTarget.ownerName}</span> · {changePlanTarget.ownerEmail}
                </div>
                <div className="text-secondary">
                  Current Plan: <span className="text-semibold-primary-dark">{currentPlan?.name || changePlanTarget.plan || 'Trial'}</span> · Status: <span className="companies-status-label-3">{changePlanTarget.status}</span>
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
                <div className="companies-name-panel-2">
                  <div className="bar">
                    <span className="text-bold-strong">{selectedPlan.name} Plan Details</span>
                    <span className="text-bold-primary-dark">
                      {formatINR(selectedPlan.monthlyPrice)}/mo · {formatINR(selectedPlan.annualPrice || selectedPlan.monthlyPrice * 10)}/yr
                    </span>
                  </div>
                  <div className="companies-max-agents-grid">
                    <div>Max Agents: <strong>{selectedPlan.maxAgents}</strong></div>
                    <div>Departments: <strong>{selectedPlan.maxDepartments}</strong></div>
                    <div>Queues: <strong>{selectedPlan.maxQueues}</strong></div>
                    <div>Tickets/mo: <strong>{selectedPlan.maxTicketsPerMonth}</strong></div>
                    <div>Messages/mo: <strong>{selectedPlan.maxMessagesPerMonth}</strong></div>
                    <div>Modules: <strong>{(selectedPlan.enabledModules || []).length}</strong></div>
                  </div>
                  {Array.isArray(selectedPlan.enabledModules) && selectedPlan.enabledModules.length > 0 && (
                    <div className="companies-row">
                      {selectedPlan.enabledModules.slice(0, 6).map((mod) => (
                        <span
                          key={mod}
                          className="companies-mod-label"
                        >
                          {mod}
                        </span>
                      ))}
                      {selectedPlan.enabledModules.length > 6 && (
                        <span className="companies-more-label">
                          +{selectedPlan.enabledModules.length - 6} more
                        </span>
                      )}
                    </div>
                  )}
                </div>
              )}

              <div className="form-actions-divided">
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
              <div className="companies-onboard-error-panel">
                {editError}
              </div>
            )}
            <Input
              label="Organization Name"
              value={editTarget.name}
              onChange={(e) => setEditTarget({ ...editTarget, name: e.target.value })}
              required
            />
            <div className="form-grid">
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
            <div className="form-grid">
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
            <div className="companies-cancel-actions">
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
          if (confirmToggle) toggleTenantStatus(confirmToggle.id)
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
          if (confirmDelete) deleteTenant(confirmDelete.id)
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
