import { useEffect, useMemo, useState } from 'react'
import { Building2, Calendar, Plus, Power, Shield } from 'lucide-react'
import {
  Avatar,
  Badge,
  Button,
  ConfirmDialog,
  DataTable,
  Drawer,
  Input,
  Select,
} from '@/components/ui'
import { useTicketStore } from '@/store/ticketStore'
import { useUserStore } from '@/store/userStore'
import { formatDate, formatINR } from '@/utils/formatters'

const PLAN_TONE = {
  Basic: 'slate',
  Pro: 'indigo',
  Enterprise: 'purple',
}

export default function CompaniesPage() {
  const companies = useUserStore((s) => s.companies)
  const users = useUserStore((s) => s.users)
  const createCompany = useUserStore((s) => s.createCompany)
  const updateCompany = useUserStore((s) => s.updateCompany)
  const toggleCompanyStatus = useUserStore((s) => s.toggleCompanyStatus)
  const tickets = useTicketStore((s) => s.tickets)

  const [loading, setLoading] = useState(true)
  const [addOpen, setAddOpen] = useState(false)
  const [selectedId, setSelectedId] = useState(null)
  const [confirmCompany, setConfirmCompany] = useState(null)

  // Add company form
  const [compName, setCompName] = useState('')
  const [industry, setIndustry] = useState('SaaS & Technology')
  const [plan, setPlan] = useState('Pro')
  const [adminName, setAdminName] = useState('')
  const [adminEmail, setAdminEmail] = useState('')
  const [purchaseAmount, setPurchaseAmount] = useState('149000')
  const [startDate, setStartDate] = useState(() => new Date().toISOString().slice(0, 10))
  const [formError, setFormError] = useState('')

  // Detail edit state
  const [detailPlan, setDetailPlan] = useState('Pro')
  const [detailAmount, setDetailAmount] = useState('')

  useEffect(() => {
    const timer = setTimeout(() => setLoading(false), 400)
    return () => clearTimeout(timer)
  }, [])

  const selectedCompany = useMemo(
    () => companies.find((c) => c.id === selectedId) || null,
    [companies, selectedId]
  )

  const openCompanyDrawer = (comp) => {
    setSelectedId(comp.id)
    setDetailPlan(comp.plan)
    setDetailAmount(String(comp.purchaseAmount))
  }

  const getAgentCount = (companyId) =>
    users.filter(
      (u) => u.companyId === companyId && u.role === 'agent' && u.status === 'active'
    ).length

  const getCompanyAdmins = (companyId) =>
    users.filter((u) => u.companyId === companyId && u.role === 'admin')

  const getCompanyTicketCount = (companyId) =>
    tickets.filter((t) => t.companyId === companyId).length

  const handlePlanSelect = (nextPlan) => {
    setPlan(nextPlan)
    setPurchaseAmount(
      nextPlan === 'Enterprise' ? '360000' : nextPlan === 'Pro' ? '149000' : '54000'
    )
  }

  const handleCreateCompany = (e) => {
    e.preventDefault()
    const res = createCompany({
      name: compName,
      industry,
      plan,
      adminName,
      adminEmail,
      purchaseAmount,
      startDate,
    })
    if (!res.ok) {
      setFormError(res.error)
      return
    }
    setAddOpen(false)
    setCompName('')
    setAdminName('')
    setAdminEmail('')
    setFormError('')
  }

  const handleExtendRenewal = () => {
    if (!selectedCompany) return
    const next = new Date(selectedCompany.renewalDate || Date.now())
    next.setFullYear(next.getFullYear() + 1)
    updateCompany(selectedCompany.id, { renewalDate: next.toISOString().slice(0, 10) })
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold text-slate-900">Client Companies</h1>
          <p className="text-sm text-slate-600 mt-0.5">
            Manage SaaS tenant subscriptions, seat allowances, renewals, and purchase revenue.
          </p>
        </div>
        <Button leftIcon={<Plus className="w-4 h-4" />} onClick={() => setAddOpen(true)}>
          Add Company
        </Button>
      </div>

      <DataTable
        loading={loading}
        data={companies}
        searchKeys={['name', 'industry', 'plan']}
        searchPlaceholder="Search companies..."
        onRowClick={openCompanyDrawer}
        columns={[
          {
            key: 'name',
            label: 'Company',
            sortable: true,
            render: (c) => (
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-lg bg-brand-50 text-brand-600 flex items-center justify-center shrink-0">
                  <Building2 className="w-4 h-4" />
                </div>
                <div>
                  <div className="font-semibold text-slate-900">{c.name}</div>
                  <div className="text-xs text-slate-500">{c.industry}</div>
                </div>
              </div>
            ),
          },
          {
            key: 'plan',
            label: 'Plan',
            sortable: true,
            render: (c) => <Badge tone={PLAN_TONE[c.plan] || 'slate'}>{c.plan}</Badge>,
          },
          {
            key: 'status',
            label: 'Status',
            sortable: true,
            render: (c) => (
              <Badge tone={c.status === 'active' ? 'emerald' : 'rose'} dot>
                {c.status === 'active' ? 'Active' : 'Suspended'}
              </Badge>
            ),
          },
          {
            key: 'agents',
            label: 'Agents Used / Limit',
            render: (c) => (
              <span className="text-xs font-medium text-slate-700 tabular-nums">
                {getAgentCount(c.id)} / {c.maxAgents}
              </span>
            ),
          },
          {
            key: 'renewalDate',
            label: 'Renewal',
            sortable: true,
            render: (c) => <span className="text-xs text-slate-600">{formatDate(c.renewalDate)}</span>,
          },
          {
            key: 'purchaseAmount',
            label: 'Purchase Amount',
            sortable: true,
            render: (c) => (
              <span className="font-semibold text-slate-900 tabular-nums">
                {formatINR(c.purchaseAmount)}
              </span>
            ),
          },
          {
            key: 'actions',
            label: 'Actions',
            render: (c) => (
              <div className="flex items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
                <Button size="sm" variant="secondary" onClick={() => openCompanyDrawer(c)}>
                  Manage
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => setConfirmCompany(c)}
                  className={c.status === 'active' ? 'text-rose-600' : 'text-emerald-600'}
                >
                  <Power className="w-3.5 h-3.5" />
                </Button>
              </div>
            ),
          },
        ]}
      />

      {/* Add Company Drawer */}
      <Drawer
        open={addOpen}
        onClose={() => setAddOpen(false)}
        title="Onboard New Company"
        subtitle="Creates a multi-tenant workspace and provisions its primary Company Admin."
        size="md"
        footer={
          <>
            <Button variant="secondary" onClick={() => setAddOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" form="add-company-form">
              Create Company
            </Button>
          </>
        }
      >
        <form id="add-company-form" onSubmit={handleCreateCompany} className="space-y-4">
          <Input
            label="Company Name"
            placeholder="e.g., BharatPay Systems"
            value={compName}
            onChange={(e) => setCompName(e.target.value)}
            required
          />
          <Input
            label="Industry"
            value={industry}
            onChange={(e) => setIndustry(e.target.value)}
          />
          <div className="grid grid-cols-2 gap-4">
            <Select
              label="Subscription Plan"
              value={plan}
              onChange={(e) => handlePlanSelect(e.target.value)}
              options={['Basic', 'Pro', 'Enterprise']}
            />
            <Input
              label="Purchase Amount (INR)"
              type="number"
              value={purchaseAmount}
              onChange={(e) => setPurchaseAmount(e.target.value)}
              required
            />
          </div>
          <Input
            label="Start Date"
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            required
          />
          <div className="pt-3 border-t border-slate-100 space-y-4">
            <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Primary Company Admin
            </div>
            <Input
              label="Admin Name"
              placeholder="e.g., Siddharth Malhotra"
              value={adminName}
              onChange={(e) => setAdminName(e.target.value)}
              required
            />
            <Input
              label="Admin Email"
              type="email"
              placeholder="admin@company.in"
              value={adminEmail}
              onChange={(e) => setAdminEmail(e.target.value)}
              required
            />
          </div>
          {formError && (
            <p className="text-xs text-rose-600 bg-rose-50 border border-rose-200 px-3 py-2 rounded-lg">
              {formError}
            </p>
          )}
        </form>
      </Drawer>

      {/* Company Detail & Subscription Management Drawer */}
      <Drawer
        open={Boolean(selectedCompany)}
        onClose={() => setSelectedId(null)}
        title={selectedCompany?.name || 'Company'}
        subtitle={selectedCompany?.industry}
        size="lg"
      >
        {selectedCompany && (
          <div className="space-y-6">
            {/* Overview & Usage */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                <span className="text-xs text-slate-500 block">Purchase Value</span>
                <span className="text-lg font-semibold text-slate-900">
                  {formatINR(selectedCompany.purchaseAmount)}
                </span>
              </div>
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                <span className="text-xs text-slate-500 block">Agents Used</span>
                <span className="text-lg font-semibold text-slate-900">
                  {getAgentCount(selectedCompany.id)} / {selectedCompany.maxAgents}
                </span>
              </div>
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                <span className="text-xs text-slate-500 block">Tickets Logged</span>
                <span className="text-lg font-semibold text-slate-900">
                  {getCompanyTicketCount(selectedCompany.id)} / {selectedCompany.maxTickets}
                </span>
              </div>
            </div>

            {/* Plan & Renewal Controls */}
            <div className="p-5 rounded-xl border border-slate-200 space-y-4">
              <h3 className="text-sm font-semibold text-slate-900">Plan & Renewal Controls</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Select
                  label="Subscription Tier"
                  value={detailPlan}
                  onChange={(e) => setDetailPlan(e.target.value)}
                  options={['Basic', 'Pro', 'Enterprise']}
                />
                <Input
                  label="Annual Purchase Amount (INR)"
                  type="number"
                  value={detailAmount}
                  onChange={(e) => setDetailAmount(e.target.value)}
                />
              </div>
              <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100">
                <div className="flex items-center gap-2 text-xs text-slate-600">
                  <Calendar className="w-4 h-4 text-slate-400" />
                  <span>Renewal: <strong>{formatDate(selectedCompany.renewalDate)}</strong></span>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <Button size="sm" variant="secondary" onClick={handleExtendRenewal}>
                    Extend +1 Year
                  </Button>
                  <Button
                    size="sm"
                    onClick={() =>
                      updateCompany(selectedCompany.id, {
                        plan: detailPlan,
                        purchaseAmount: Number(detailAmount) || selectedCompany.purchaseAmount,
                      })
                    }
                  >
                    Save Plan
                  </Button>
                  <Button
                    size="sm"
                    variant={selectedCompany.status === 'active' ? 'danger' : 'secondary'}
                    onClick={() => setConfirmCompany(selectedCompany)}
                  >
                    {selectedCompany.status === 'active' ? 'Suspend' : 'Activate'}
                  </Button>
                </div>
              </div>
            </div>

            {/* Company Admins */}
            <div className="space-y-3">
              <h3 className="text-sm font-semibold text-slate-900 flex items-center gap-1.5">
                <Shield className="w-4 h-4 text-brand-600" /> Company Admins
              </h3>
              <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl bg-white">
                {getCompanyAdmins(selectedCompany.id).map((adm) => (
                  <div key={adm.id} className="p-3.5 flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <Avatar name={adm.name} size="sm" />
                      <div>
                        <div className="text-sm font-medium text-slate-900">{adm.name}</div>
                        <div className="text-xs text-slate-500">{adm.email}</div>
                      </div>
                    </div>
                    <Badge tone={adm.status === 'active' ? 'emerald' : 'slate'} dot>
                      {adm.status}
                    </Badge>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </Drawer>

      <ConfirmDialog
        open={Boolean(confirmCompany)}
        onClose={() => setConfirmCompany(null)}
        onConfirm={() => {
          if (confirmCompany) toggleCompanyStatus(confirmCompany.id)
          setConfirmCompany(null)
        }}
        variant={confirmCompany?.status === 'active' ? 'danger' : 'primary'}
        title={
          confirmCompany?.status === 'active'
            ? `Suspend ${confirmCompany?.name}?`
            : `Activate ${confirmCompany?.name}?`
        }
        description={
          confirmCompany?.status === 'active'
            ? 'All tenant staff and customer portal access will be paused until reactivated.'
            : 'Tenant workspace and portal access will be restored immediately.'
        }
        confirmLabel={confirmCompany?.status === 'active' ? 'Suspend Company' : 'Activate Company'}
      />
    </div>
  )
}
