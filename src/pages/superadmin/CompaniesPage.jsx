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
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="text-xs text-slate-500 mb-1">
              Super Admin <span className="mx-1.5 text-slate-300">/</span> Business Owners{' '}
              <span className="mx-1.5 text-slate-300">/</span>{' '}
              <span className="text-slate-800 font-medium">{selectedTenant.name}</span>
            </div>
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight">{selectedTenant.name}</h1>
            <p className="text-xs text-slate-500 mt-0.5">
              {selectedTenant.industry} · Tenant ID: {selectedTenant.id} · Slug: {selectedTenant.slug || `/${selectedTenant.id}`}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="secondary"
              size="sm"
              leftIcon={<ArrowLeft className="w-3.5 h-3.5" />}
              onClick={() => setSearchParams({})}
            >
              Back
            </Button>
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

        {/* Top 2-Column Grid (Image 2 style): Tenant Profile & Plan/Quota Consumption */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {/* 1. Tenant Profile & Isolation Summary */}
          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-6 space-y-4">
            <div className="text-sm font-bold text-slate-900">
              Tenant Profile &amp; Isolation Summary
            </div>
            <div className="rounded-xl border border-slate-200 divide-y divide-slate-100 text-xs overflow-hidden">
              <div className="grid grid-cols-3 px-4 py-2.5">
                <span className="text-slate-500">Status</span>
                <div className="col-span-2">
                  <TenantStatusBadge status={selectedTenant.status} isExpired={trial.isExpired} />
                </div>
              </div>
              <div className="grid grid-cols-3 px-4 py-2.5">
                <span className="text-slate-500">Owner</span>
                <span className="col-span-2 font-medium text-slate-900">
                  {selectedTenant.ownerName} ({selectedTenant.ownerEmail})
                </span>
              </div>
              <div className="grid grid-cols-3 px-4 py-2.5">
                <span className="text-slate-500">Phone &amp; Location</span>
                <span className="col-span-2 text-slate-800">
                  {selectedTenant.phone || '—'} · {selectedTenant.location || '—'}
                </span>
              </div>
              <div className="grid grid-cols-3 px-4 py-2.5">
                <span className="text-slate-500">Timezone &amp; Currency</span>
                <span className="col-span-2 text-slate-800">
                  {selectedTenant.timezone || 'Asia/Kolkata'} · {selectedTenant.currency || 'INR'}
                  {selectedTenant.gstin ? ` · GSTIN: ${selectedTenant.gstin}` : ''}
                </span>
              </div>
              <div className="grid grid-cols-3 px-4 py-2.5">
                <span className="text-slate-500">Support Team</span>
                <span className="col-span-2 font-medium text-slate-900">
                  {managerCount} Manager · {l1Count + l2Count} Agents
                </span>
              </div>
              <div className="grid grid-cols-3 px-4 py-2.5">
                <span className="text-slate-500">Industry</span>
                <span className="col-span-2">
                  <span className="px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 font-medium">
                    {selectedTenant.industry}
                  </span>
                </span>
              </div>
            </div>
          </div>

          {/* 2. Plan & Quota Consumption */}
          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-6 space-y-4">
            <div className="text-sm font-bold text-slate-900">Plan &amp; Quota Consumption</div>
            <div>
              <div className="text-xs font-medium text-slate-500 mb-1.5">
                Assigned Subscription Plan
              </div>
              <div className="px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs font-semibold text-slate-900">
                {trial.isTrial
                  ? `14-Day Free Trial (${trial.daysRemaining} days left)`
                  : `${plan?.name || selectedTenant.plan} — ${formatINR(plan?.monthlyPrice || 0)}/mo (${plan?.maxAgents || selectedTenant.maxAgents || 15} agents)`}
              </div>
            </div>

            <div className="space-y-3 pt-1 text-xs">
              <div>
                <div className="flex justify-between mb-1">
                  <span className="text-slate-600">Support Agents</span>
                  <strong className="text-slate-900">
                    {l1Count + l2Count} / {plan?.maxAgents || selectedTenant.maxAgents || 15}
                  </strong>
                </div>
                <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[#28a735]"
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
                <div className="flex justify-between mb-1">
                  <span className="text-slate-600">Monthly Ticket Quota</span>
                  <strong className="text-slate-900">
                    {selectedTenant.monthlyTickets || 0} /{' '}
                    {plan?.maxTicketsPerMonth || selectedTenant.maxTicketsPerMonth || 1000}
                  </strong>
                </div>
                <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[#28a735]"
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
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {/* 3. SaaS Subscription Invoices */}
          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-6 space-y-3">
            <div className="text-sm font-bold text-slate-900">SaaS Subscription Invoices</div>
            {(() => {
              const tenantInvoices = invoices.filter(
                (inv) =>
                  inv.tenantId === selectedTenant.id &&
                  inv.status !== 'Trial' &&
                  !String(inv.id || '').startsWith('TRIAL-')
              )
              if (tenantInvoices.length === 0) {
                return (
                  <div className="text-xs text-slate-500 py-2">
                    No paid subscription invoices recorded yet.
                  </div>
                )
              }
              return (
                <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden text-xs">
                  {tenantInvoices.map((inv) => (
                    <div key={inv.id} className="px-4 py-2.5 flex items-center justify-between">
                      <div>
                        <span className="font-mono font-bold text-slate-900">{inv.id}</span> ·{' '}
                        <span className="text-slate-600">{inv.plan} ({inv.cycle})</span>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="font-semibold text-slate-900">{formatINR(inv.amount)}</span>
                        <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 font-semibold">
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
          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-6 space-y-3">
            <div className="text-sm font-bold text-slate-900">Support History</div>
            {(() => {
              const tenantSupport = supportTickets.filter(
                (tk) => tk.tenantId === selectedTenant.id
              )
              if (tenantSupport.length === 0) {
                return (
                  <div className="text-xs text-slate-500 py-2">
                    No platform support tickets raised by this organization.
                  </div>
                )
              }
              return (
                <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden text-xs">
                  {tenantSupport.map((tk) => (
                    <div key={tk.id} className="px-4 py-2.5 flex items-center justify-between gap-3">
                      <div>
                        <span className="font-mono font-bold text-brand-700">{tk.id}</span> ·{' '}
                        <span className="font-medium text-slate-900">{tk.subject}</span>
                      </div>
                      <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 font-semibold">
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
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            Business Owners
          </h1>
        </div>

        <Button
          leftIcon={<Plus className="w-4 h-4" />}
          onClick={() => {
            setOnboardError('')
            setOnboardOpen(true)
          }}
        >
          Create Business Owner
        </Button>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-3.5 flex flex-wrap items-center gap-2.5">
        <div className="relative w-full sm:w-56">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value)
              setPage(1)
            }}
            placeholder="Search org, owner, email..."
            className="w-full h-9 pl-9 pr-3 rounded-xl border border-slate-200 text-xs text-slate-700 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-brand-500"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value)
            setPage(1)
          }}
          className="h-9 px-3 rounded-xl border border-slate-200 text-xs text-slate-600 bg-white focus:outline-none focus:ring-2 focus:ring-brand-500"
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
          className="h-9 px-3 rounded-xl border border-slate-200 text-xs text-slate-600 bg-white focus:outline-none focus:ring-2 focus:ring-brand-500"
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
          className="ml-auto inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 transition-colors cursor-pointer"
        >
          <Download className="w-3.5 h-3.5" />
          Export
        </button>
      </div>

      {/* Unified Business Owners & Lifecycle Table */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[1050px]">
            <thead>
              <tr className="bg-brand-600 text-white text-xs font-semibold">
                <th className="py-3.5 px-4">Organization</th>
                <th className="py-3.5 px-4">Business Owner</th>
                <th className="py-3.5 px-4">Plan</th>
                <th className="py-3.5 px-4">Plan Start &amp; End</th>
                <th className="py-3.5 px-4">Team &amp; Modules</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-4">Created</th>
                <th className="py-3.5 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {paged.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-10 text-center text-xs text-slate-500">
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
                    <tr key={t.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-2.5">
                          <div className="w-8 h-8 rounded-lg bg-emerald-50 border border-emerald-200/70 flex items-center justify-center text-emerald-700 shrink-0">
                            <Store className="w-4 h-4" />
                          </div>
                          <div>
                            <div className="font-semibold text-slate-900">{t.name}</div>
                            <div className="text-[11px] text-slate-500">{t.industry}</div>
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="font-medium text-slate-900">{t.ownerName}</div>
                        <div className="text-[11px] text-slate-500">{t.ownerEmail}</div>
                        {t.phone && <div className="text-[11px] text-slate-400">{t.phone}</div>}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        {t.status === 'trial' ? (
                          <>
                            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-sky-50 text-sky-700 border border-sky-200 font-semibold">
                              Trial
                            </span>
                            <div className="text-[11px] text-slate-500 mt-0.5">
                              {trial.daysRemaining}d left
                            </div>
                          </>
                        ) : (
                          <>
                            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-brand-50 text-brand-700 border border-brand-200 font-semibold">
                              {plan?.name || t.plan || 'Starter'}
                            </span>
                            {plan?.monthlyPrice > 0 && (
                              <div className="text-[11px] text-slate-500 mt-0.5">
                                {formatINR(plan.monthlyPrice)}/mo
                              </div>
                            )}
                          </>
                        )}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap text-[11px] text-slate-600">
                        <div>Start: {formatDate(planStart)}</div>
                        <div className="text-slate-500">End: {formatDate(planEnd)}</div>
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap text-[11px] text-slate-600">
                        <div className="font-medium text-slate-800">
                          Agents: {agentCount}/{plan?.maxAgents || t.maxAgents || 15} · {managerCount} Mgr
                        </div>
                        <div className="text-slate-500">
                          {(plan?.enabledModules || []).length} modules enabled
                        </div>
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        {t.status === 'suspended' || trial.isExpired ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200 text-xs font-medium">
                            <Ban className="w-3 h-3" /> Non-Active
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-medium">
                            <CheckCircle2 className="w-3 h-3" /> Active
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-slate-500 whitespace-nowrap">
                        {formatDate(t.joinedAt || t.createdAt)}
                      </td>
                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <Dropdown
                          trigger={
                            <button
                              type="button"
                              aria-label={`Actions for ${t.name}`}
                              className="p-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-slate-500 hover:text-slate-900 cursor-pointer"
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
                                setNextPlanId(t.planId || plans[0]?.id || 'plan-growth')
                                setChangePlanTarget(t)
                              },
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
              <div className="relative space-y-1.5">
                <label className="block text-xs font-semibold text-slate-700">Industry</label>
                <button
                  type="button"
                  onClick={() => setIndustryDropdownOpen((o) => !o)}
                  className="w-full h-10 px-3 rounded-xl border border-slate-200 bg-white text-sm text-slate-900 flex items-center justify-between gap-2 hover:border-slate-300 focus:outline-none focus:ring-2 focus:ring-brand-500"
                >
                  <span className="truncate">{industry || 'Select industry'}</span>
                  <ChevronDown
                    className={`w-4 h-4 text-slate-400 transition-transform ${
                      industryDropdownOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>
                {industryDropdownOpen && (
                  <div className="absolute left-0 right-0 top-full mt-1.5 z-50 rounded-2xl border border-slate-200 bg-white shadow-xl overflow-hidden">
                    <div className="max-h-56 overflow-y-auto p-1.5 space-y-0.5">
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
                            className={`w-full text-left px-3 py-2 rounded-xl text-xs font-medium transition-colors ${
                              selected
                                ? 'bg-slate-100 text-slate-900 font-semibold'
                                : 'text-slate-700 hover:bg-slate-50'
                            }`}
                          >
                            {item}
                          </button>
                        )
                      })}
                    </div>
                    <div className="border-t border-slate-100 p-2 bg-slate-50/70 flex items-center gap-2">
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
                        className="flex-1 h-9 px-3 rounded-xl border border-slate-200 text-xs bg-white text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-brand-500"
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
                        className="h-9 px-3 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-50 disabled:cursor-not-allowed inline-flex items-center gap-1 shrink-0"
                      >
                        <Plus className="w-3.5 h-3.5" /> Add
                      </button>
                    </div>
                  </div>
                )}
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
              className="space-y-4"
            >
              {/* Business & Owner Summary */}
              <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5 text-xs space-y-1">
                <div className="font-bold text-slate-900">
                  {changePlanTarget.name} <span className="font-normal text-slate-500">({changePlanTarget.industry})</span>
                </div>
                <div className="text-slate-600">
                  Owner: <span className="font-semibold text-slate-800">{changePlanTarget.ownerName}</span> · {changePlanTarget.ownerEmail}
                </div>
                <div className="text-slate-600">
                  Current Plan: <span className="font-semibold text-brand-700">{currentPlan?.name || changePlanTarget.plan || 'Trial'}</span> · Status: <span className="capitalize font-semibold">{changePlanTarget.status}</span>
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
                <div className="rounded-xl bg-emerald-50/60 border border-emerald-200/80 p-4 space-y-2.5 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-900">{selectedPlan.name} Plan Details</span>
                    <span className="font-bold text-brand-700">
                      {formatINR(selectedPlan.monthlyPrice)}/mo · {formatINR(selectedPlan.annualPrice || selectedPlan.monthlyPrice * 10)}/yr
                    </span>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-[11px] text-slate-700">
                    <div>Max Agents: <strong>{selectedPlan.maxAgents}</strong></div>
                    <div>Departments: <strong>{selectedPlan.maxDepartments}</strong></div>
                    <div>Queues: <strong>{selectedPlan.maxQueues}</strong></div>
                    <div>Tickets/mo: <strong>{selectedPlan.maxTicketsPerMonth}</strong></div>
                    <div>Messages/mo: <strong>{selectedPlan.maxMessagesPerMonth}</strong></div>
                    <div>Modules: <strong>{(selectedPlan.enabledModules || []).length}</strong></div>
                  </div>
                  {Array.isArray(selectedPlan.enabledModules) && selectedPlan.enabledModules.length > 0 && (
                    <div className="flex flex-wrap gap-1 pt-1">
                      {selectedPlan.enabledModules.slice(0, 6).map((mod) => (
                        <span
                          key={mod}
                          className="px-2 py-0.5 rounded bg-white border border-emerald-200 text-[10px] font-medium text-emerald-800"
                        >
                          {mod}
                        </span>
                      ))}
                      {selectedPlan.enabledModules.length > 6 && (
                        <span className="px-2 py-0.5 text-[10px] text-slate-500">
                          +{selectedPlan.enabledModules.length - 6} more
                        </span>
                      )}
                    </div>
                  )}
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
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
