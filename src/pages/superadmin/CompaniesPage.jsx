import { useMemo, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import {
  ArrowLeft,
  ArrowLeftRight,
  Ban,
  CheckCircle2,
  Clock,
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
import { normalizeRole } from '@/services/permissions'
import { getTrialStatus } from '@/services/tenantService'
import { usePlatformStore } from '@/store/platformStore'
import { useUserStore } from '@/store/userStore'
import { formatDate, formatINR } from '@/utils/formatters'

function TenantStatusBadge({ status, isExpired }) {
  if (isExpired) {
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200 text-xs font-medium">
        <Clock className="w-3 h-3" /> Expired Trial
      </span>
    )
  }
  if (status === 'trial') {
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-sky-50 text-sky-700 border border-sky-200 text-xs font-medium">
        <Clock className="w-3 h-3" /> Trial
      </span>
    )
  }
  if (status === 'suspended') {
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200 text-xs font-medium">
        <Ban className="w-3 h-3" /> Suspended
      </span>
    )
  }
  return (
    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-medium">
      <CheckCircle2 className="w-3 h-3" /> Active
    </span>
  )
}

const PAGE_SIZE = 6

export default function CompaniesPage() {
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()

  const tenants = usePlatformStore((s) => s.tenants)
  const plans = usePlatformStore((s) => s.plans)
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
      if (statusFilter !== 'all' && t.status !== statusFilter) return false
      if (planFilter !== 'all' && t.planId !== planFilter) return false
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
      <div className="space-y-5">
        <div className="flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => setSearchParams({})}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" /> Back to Businesses &amp; Tenants
          </button>
          <div className="flex items-center gap-2">
            <Button
              variant="secondary"
              size="sm"
              leftIcon={<Edit3 className="w-3.5 h-3.5" />}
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

        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-6 space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <div className="flex items-center gap-2.5">
                <h1 className="text-xl font-bold text-slate-900">{selectedTenant.name}</h1>
                <TenantStatusBadge status={selectedTenant.status} isExpired={trial.isExpired} />
              </div>
              <p className="text-xs text-slate-500 mt-1">
                {selectedTenant.industry} · {selectedTenant.location} · ID: {selectedTenant.id}
              </p>
            </div>
            <div className="text-right text-xs">
              <div className="font-semibold text-slate-800">{plan?.name || selectedTenant.plan} Plan</div>
              <div className="text-slate-500">
                {trial.isTrial
                  ? `14-Day Trial (${trial.daysRemaining} days left)`
                  : `Active · ${formatINR(plan?.monthlyPrice || 0)}/mo`}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-3 border-t border-slate-100 text-xs">
            <div>
              <div className="text-slate-400">Business Owner</div>
              <div className="font-semibold text-slate-900 mt-0.5">{selectedTenant.ownerName}</div>
              <div className="text-slate-600">{selectedTenant.ownerEmail}</div>
            </div>
            <div>
              <div className="text-slate-400">Support Team Quota</div>
              <div className="font-semibold text-slate-900 mt-0.5 flex items-center gap-1.5">
                <Users className="w-3.5 h-3.5 text-brand-600" />
                {managerCount} Manager · {l1Count} L1 · {l2Count} L2
              </div>
            </div>
            <div>
              <div className="text-slate-400">Enabled Plan Modules</div>
              <div className="font-semibold text-slate-900 mt-0.5 flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-brand-600" />
                {(plan?.enabledModules || []).length} modules enabled
              </div>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-6 space-y-3">
          <div className="text-sm font-bold text-slate-900">Plan Entitlements &amp; Privacy</div>
          <p className="text-xs text-slate-500">
            Internal customer tickets and agent conversations are private to {selectedTenant.name} and are not exposed to Super Admin.
          </p>
          <div className="flex flex-wrap gap-2 pt-1">
            {(plan?.enabledModules || []).map((mod) => (
              <span
                key={mod}
                className="px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200/70 text-xs font-medium"
              >
                {mod}
              </span>
            ))}
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <div className="text-xs text-slate-500 mb-1">
            Super Admin <span className="mx-1.5 text-slate-300">/</span>{' '}
            <span className="text-slate-800 font-medium">Businesses &amp; Tenants</span>
          </div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            Businesses &amp; Tenants
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Onboard customer organizations, create Business Owner logins, and initialize 14-day trials
          </p>
        </div>

        <Button
          leftIcon={<Plus className="w-4 h-4" />}
          onClick={() => {
            setOnboardError('')
            setOnboardOpen(true)
          }}
        >
          Create Business / Tenant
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
            placeholder="Search organization, owner, or email..."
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
          <option value="trial">Trial</option>
          <option value="active">Active</option>
          <option value="suspended">Suspended</option>
        </select>
        <select
          value={planFilter}
          onChange={(e) => {
            setPlanFilter(e.target.value)
            setPage(1)
          }}
          className="h-9 px-3 rounded-xl border border-slate-200 text-xs bg-white"
        >
          <option value="all">All Plans</option>
          {plans.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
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
                <th className="py-3.5 px-5">Organization</th>
                <th className="py-3.5 px-5">Business Owner</th>
                <th className="py-3.5 px-5">Plan</th>
                <th className="py-3.5 px-5">14-Day Trial / Status</th>
                <th className="py-3.5 px-5">Created</th>
                <th className="py-3.5 px-5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {paged.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-xs text-slate-500">
                    No organizations match your filters.
                  </td>
                </tr>
              ) : (
                paged.map((t) => {
                  const plan = plans.find((p) => p.id === t.planId)
                  const trial = getTrialStatus(t)
                  return (
                    <tr key={t.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3.5 px-5">
                        <div className="flex items-center gap-2.5">
                          <div className="w-8 h-8 rounded-lg bg-emerald-50 border border-emerald-200/70 flex items-center justify-center text-emerald-700 shrink-0">
                            <Store className="w-4 h-4" />
                          </div>
                          <div>
                            <div className="font-semibold text-slate-900">{t.name}</div>
                            <div className="text-xs text-slate-500">{t.industry}</div>
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 px-5">
                        <div className="font-medium text-slate-900 text-xs">{t.ownerName}</div>
                        <div className="text-xs text-slate-500">{t.ownerEmail}</div>
                      </td>
                      <td className="py-3.5 px-5 whitespace-nowrap">
                        {t.status === 'trial' ? (
                          <span className="text-xs font-semibold text-slate-400">-</span>
                        ) : (
                          <span className="inline-flex px-2.5 py-1 rounded-lg bg-lime-50 text-emerald-700 border border-emerald-200/70 text-xs font-semibold">
                            {plan?.name || t.plan || '-'}
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 px-5 whitespace-nowrap">
                        {t.status === 'active' ? (
                          <span className="text-xs font-semibold text-slate-400">-</span>
                        ) : (
                          <>
                            <TenantStatusBadge status={t.status} isExpired={trial.isExpired} />
                            {trial.isTrial && (
                              <div className="text-[11px] text-slate-500 mt-0.5">
                                {trial.daysRemaining}d left (ends {formatDate(trial.trialEndsAt)})
                              </div>
                            )}
                          </>
                        )}
                      </td>
                      <td className="py-3.5 px-5 text-xs text-slate-500 whitespace-nowrap">
                        {formatDate(t.joinedAt || t.createdAt)}
                      </td>
                      <td className="py-3.5 px-5 text-right whitespace-nowrap">
                        <Dropdown
                          trigger={
                            <button
                              type="button"
                              aria-label={`Actions for ${t.name}`}
                              className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500 hover:text-slate-900 cursor-pointer"
                            >
                              <MoreVertical className="w-4 h-4" />
                            </button>
                          }
                          items={[
                            {
                              label: 'View Details',
                              icon: <Eye className="w-4 h-4" />,
                              onClick: () => setSearchParams({ tenant: t.id }),
                            },
                            {
                              label: 'Edit Details',
                              icon: <Edit3 className="w-4 h-4" />,
                              onClick: () => {
                                setEditError('')
                                setEditTarget({ ...t })
                              },
                            },
                            {
                              label: 'Change Plan',
                              icon: <ArrowLeftRight className="w-4 h-4" />,
                              onClick: () => {
                                setNextPlanId(t.planId)
                                setChangePlanTarget(t)
                              },
                            },
                            {
                              label: 'Manage Business Owner',
                              icon: <Users className="w-4 h-4" />,
                              onClick: () => navigate('/superadmin/owners'),
                            },
                            { divider: true },
                            {
                              label: t.status === 'suspended' ? 'Reactivate Business' : 'Suspend Business',
                              icon:
                                t.status === 'suspended' ? (
                                  <CheckCircle2 className="w-4 h-4" />
                                ) : (
                                  <Ban className="w-4 h-4" />
                                ),
                              danger: t.status !== 'suspended',
                              onClick: () => setConfirmToggle(t),
                            },
                            {
                              label: 'Delete Business',
                              icon: <Trash2 className="w-4 h-4" />,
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
        <div className="px-5 py-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
          <span>
            Showing {paged.length} of {filtered.length} organization(s)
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

      {/* Create Business / Tenant Modal */}
      <Modal
        open={onboardOpen}
        onClose={() => setOnboardOpen(false)}
        title="Create Business / Tenant"
        size="lg"
      >
        <form onSubmit={handleOnboard} className="space-y-5">
          {onboardError && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 font-medium">
              {onboardError}
            </div>
          )}

          <div className="space-y-3">
            <div className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Business Information
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Input
                label="Office Name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Acme Tech Pvt Ltd"
                required
              />
              <div className="space-y-2">
                <Select
                  label="Industry"
                  value={industry}
                  onChange={(e) => setIndustry(e.target.value)}
                  options={industries.map((i) => ({ value: i, label: i }))}
                />
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={newIndustry}
                    onChange={(e) => setNewIndustry(e.target.value)}
                    placeholder="Add custom industry..."
                    className="flex-1 h-9 px-3 rounded-lg border border-slate-200 text-xs bg-white focus:outline-none focus:ring-2 focus:ring-brand-500"
                  />
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    onClick={() => {
                      const trimmed = newIndustry.trim()
                      if (!trimmed) return
                      addIndustry(trimmed)
                      setIndustry(trimmed)
                      setNewIndustry('')
                    }}
                  >
                    Add
                  </Button>
                </div>
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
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

          <div className="space-y-3 pt-2 border-t border-slate-100">
            <div className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Business Owner Account
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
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
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="relative">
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
                  className="absolute right-3 top-8 text-slate-400 hover:text-slate-700 cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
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

          <div className="space-y-3 pt-2 border-t border-slate-100">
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

          <div className="flex justify-end gap-2 pt-2">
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
          <div className="space-y-4 text-xs">
            <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 space-y-2">
              <div><span className="text-slate-500">Business:</span> <strong>{createdCredentials.businessName}</strong> ({createdCredentials.slug})</div>
              <div><span className="text-slate-500">Plan:</span> <strong>{createdCredentials.planLabel}</strong></div>
              <div><span className="text-slate-500">Owner Name:</span> <strong>{createdCredentials.ownerName}</strong></div>
              <div><span className="text-slate-500">Login Email:</span> <strong className="font-mono">{createdCredentials.loginEmail}</strong></div>
              <div><span className="text-slate-500">Initial Password:</span> <strong className="font-mono">{createdCredentials.initialPassword}</strong></div>
            </div>
            <div className="flex justify-end">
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
      >
        {changePlanTarget && (
          <form
            onSubmit={(e) => {
              e.preventDefault()
              assignTenantPlan(changePlanTarget.id, nextPlanId)
              setChangePlanTarget(null)
            }}
            className="space-y-4"
          >
            <Select
              label="Select Plan"
              value={nextPlanId}
              onChange={(e) => setNextPlanId(e.target.value)}
              options={plans.map((p) => ({
                value: p.id,
                label: `${p.name} (${formatINR(p.monthlyPrice)}/mo)`,
              }))}
            />
            <div className="flex justify-end gap-2">
              <Button variant="secondary" type="button" onClick={() => setChangePlanTarget(null)}>
                Cancel
              </Button>
              <Button variant="primary" type="submit">
                Update Tenant Plan
              </Button>
            </div>
          </form>
        )}
      </Modal>

      {/* Edit Business Modal */}
      <Modal
        open={Boolean(editTarget)}
        onClose={() => setEditTarget(null)}
        title="Edit Business Details"
      >
        {editTarget && (
          <form onSubmit={handleEditSave} className="space-y-4">
            {editError && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 font-medium">
                {editError}
              </div>
            )}
            <Input
              label="Organization Name"
              value={editTarget.name}
              onChange={(e) => setEditTarget({ ...editTarget, name: e.target.value })}
              required
            />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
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
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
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
            <div className="flex justify-end gap-2 pt-2">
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
