import { useMemo, useState } from 'react'
import {
  Activity,
  Ban,
  CheckCircle2,
  Clock,
  CreditCard,
  Edit3,
  Eye,
  FileText,
  History,
  MessageSquareQuote,
  MoreVertical,
  Receipt,
  Search,
  ShieldCheck,
} from 'lucide-react'
import {
  Avatar,
  Badge,
  Button,
  ConfirmDialog,
  Drawer,
  Dropdown,
  Input,
  Modal,
} from '@/components/ui'
import { isAgentRole, normalizeRole } from '@/services/permissions'
import { getTrialStatus } from '@/services/tenantService'
import { usePlatformStore } from '@/store/platformStore'
import { useUserStore } from '@/store/userStore'
import { formatDate, formatINR } from '@/utils/formatters'

const PAGE_SIZE = 6

export default function ManageAdminsPage() {
  const users = useUserStore((s) => s.users)
  const updateUser = useUserStore((s) => s.updateUser)
  const toggleStatus = useUserStore((s) => s.toggleStatus)

  const tenants = usePlatformStore((s) => s.tenants)
  const plans = usePlatformStore((s) => s.plans)
  const invoices = usePlatformStore((s) => s.invoices)
  const subscriptionRequests = usePlatformStore((s) => s.subscriptionRequests)
  const trialFeedbacks = usePlatformStore((s) => s.trialFeedbacks)
  const assignTenantPlan = usePlatformStore((s) => s.assignTenantPlan)
  const updateTenant = usePlatformStore((s) => s.updateTenant)
  const logAudit = usePlatformStore((s) => s.logAudit)

  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [page, setPage] = useState(1)

  const [drawerState, setDrawerState] = useState(null) // { owner, tenant, tab }
  const [editTarget, setEditTarget] = useState(null)
  const [confirmToggle, setConfirmToggle] = useState(null)
  const [confirmApproveReq, setConfirmApproveReq] = useState(null)

  const rows = useMemo(() => {
    const owners = users.filter((u) => normalizeRole(u.role, u.tier) === 'BUSINESS_OWNER')
    return owners.map((owner) => {
      const tenant = tenants.find((t) => t.id === owner.companyId) || null
      const plan = tenant ? plans.find((p) => p.id === tenant.planId) : null
      const trial = getTrialStatus(tenant)
      const agentCount = users.filter(
        (u) =>
          u.companyId === owner.companyId &&
          isAgentRole(normalizeRole(u.role, u.tier)) &&
          u.status === 'active'
      ).length
      const managerCount = users.filter(
        (u) =>
          u.companyId === owner.companyId &&
          normalizeRole(u.role, u.tier) === 'MANAGER' &&
          u.status === 'active'
      ).length
      const pendingReq = (subscriptionRequests || []).find(
        (r) => r.tenantId === owner.companyId && r.status === 'pending'
      )
      return {
        owner,
        tenant,
        plan,
        trial,
        agentCount,
        managerCount,
        maxAgents: plan?.maxAgents || tenant?.maxAgents || 15,
        enabledModuleCount: (plan?.enabledModules || []).length,
        pendingReq,
      }
    })
  }, [users, tenants, plans, subscriptionRequests])

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return rows.filter((r) => {
      if (statusFilter === 'active' && r.owner.status !== 'active') return false
      if (statusFilter === 'inactive' && r.owner.status !== 'inactive') return false
      if (statusFilter === 'trial' && !r.trial.isTrial) return false
      if (statusFilter === 'expired' && !r.trial.isExpired) return false
      if (!q) return true
      return (
        r.owner.name.toLowerCase().includes(q) ||
        r.owner.email.toLowerCase().includes(q) ||
        (r.tenant?.name || '').toLowerCase().includes(q)
      )
    })
  }, [rows, search, statusFilter])

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const safePage = Math.min(page, totalPages)
  const paged = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE)

  const handleSaveEdit = (e) => {
    e.preventDefault()
    if (!editTarget) return
    updateUser(editTarget.id, {
      name: editTarget.name.trim(),
      phone: editTarget.phone.trim(),
    })
    if (editTarget.companyId) {
      updateTenant(editTarget.companyId, {
        ownerName: editTarget.name.trim(),
        phone: editTarget.phone.trim(),
      })
    }
    logAudit(
      'Platform Super Admin',
      'SUPER_ADMIN',
      `Updated Business Owner profile (${editTarget.email})`,
      editTarget.name
    )
    setEditTarget(null)
  }

  return (
    <div className="space-y-5">
      <div>
        <div className="text-xs text-slate-500 mb-1">
          Super Admin <span className="mx-1.5 text-slate-300">/</span>{' '}
          <span className="text-slate-800 font-medium">Business Owner Management</span>
        </div>
        <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
          Business Owner Management
        </h1>
        <p className="text-sm text-slate-500 mt-0.5">
          Manage Business Owner accounts, trial &amp; subscription lifecycles, usage, feedback, and plan approvals
        </p>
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
            placeholder="Search Business Owner, email, or organization..."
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
          <option value="all">All Accounts</option>
          <option value="trial">In 14-Day Trial</option>
          <option value="expired">Expired Trials</option>
          <option value="active">Active Accounts</option>
          <option value="inactive">Suspended Accounts</option>
        </select>
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="askeva-table-head text-xs font-semibold text-slate-700 border-b border-slate-200">
                <th className="py-3.5 px-4">Business Owner</th>
                <th className="py-3.5 px-4">Organization &amp; Plan</th>
                <th className="py-3.5 px-4">Trial / Sub Dates</th>
                <th className="py-3.5 px-4">Team &amp; Module Usage</th>
                <th className="py-3.5 px-4">Account Status</th>
                <th className="py-3.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {paged.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-slate-500">
                    No Business Owners match your filters.
                  </td>
                </tr>
              ) : (
                paged.map((row) => {
                  const { owner, tenant, plan, trial, agentCount, managerCount, maxAgents, enabledModuleCount, pendingReq } = row
                  const lifecycleLabel = trial.isExpired
                    ? 'Expired'
                    : trial.isTrial
                    ? 'Trial'
                    : tenant?.status === 'active'
                    ? 'Active'
                    : 'Suspended'

                  return (
                    <tr key={owner.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-2.5">
                          <Avatar name={owner.name} size="sm" />
                          <div>
                            <div className="font-semibold text-slate-900 text-sm">{owner.name}</div>
                            <div className="text-slate-500">{owner.email}</div>
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="font-semibold text-slate-900">{tenant?.name || '—'}</div>
                        <div className="flex items-center gap-1.5 mt-0.5">
                          <Badge tone="emerald">{plan?.name || tenant?.plan || 'Growth'}</Badge>
                          <Badge tone={trial.isExpired ? 'amber' : trial.isTrial ? 'sky' : 'emerald'}>
                            {lifecycleLabel}
                          </Badge>
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-slate-600 space-y-0.5 whitespace-nowrap">
                        <div>
                          Trial: {formatDate(tenant?.trialStartedAt || tenant?.joinedAt)} →{' '}
                          {formatDate(trial.trialEndsAt)}
                        </div>
                        <div>
                          Sub: {tenant?.subscriptionStartedAt ? formatDate(tenant.subscriptionStartedAt) : 'Trial'} · Due:{' '}
                          {formatDate(tenant?.renewalDate)}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <div className="font-medium text-slate-800">
                          Agents: {agentCount}/{maxAgents} · {managerCount} Mgr
                        </div>
                        <div className="text-slate-500">
                          {enabledModuleCount} modules enabled
                        </div>
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <Badge tone={owner.status === 'active' ? 'emerald' : 'rose'}>
                          {owner.status === 'active' ? 'Active' : 'Suspended'}
                        </Badge>
                        {pendingReq && (
                          <div className="text-[10px] font-semibold text-amber-700 mt-1">
                            Plan request pending
                          </div>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <Dropdown
                          trigger={
                            <button
                              type="button"
                              aria-label={`Actions for ${owner.name}`}
                              className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500 hover:text-slate-900 cursor-pointer"
                            >
                              <MoreVertical className="w-4 h-4" />
                            </button>
                          }
                          items={[
                            {
                              label: 'View Complete Profile',
                              icon: <Eye className="w-4 h-4" />,
                              onClick: () => setDrawerState({ row, tab: 'profile' }),
                            },
                            {
                              label: 'Edit Details',
                              icon: <Edit3 className="w-4 h-4" />,
                              onClick: () => setEditTarget({ ...owner }),
                            },
                            {
                              label: 'View Current Plan',
                              icon: <CreditCard className="w-4 h-4" />,
                              onClick: () => setDrawerState({ row, tab: 'plan' }),
                            },
                            {
                              label: 'View Usage',
                              icon: <Activity className="w-4 h-4" />,
                              onClick: () => setDrawerState({ row, tab: 'usage' }),
                            },
                            {
                              label: 'View Subscription History',
                              icon: <History className="w-4 h-4" />,
                              onClick: () => setDrawerState({ row, tab: 'history' }),
                            },
                            {
                              label: 'View Trial Feedback',
                              icon: <MessageSquareQuote className="w-4 h-4" />,
                              onClick: () => setDrawerState({ row, tab: 'feedback' }),
                            },
                            {
                              label: 'View Payment History',
                              icon: <FileText className="w-4 h-4" />,
                              onClick: () => setDrawerState({ row, tab: 'payments' }),
                            },
                            {
                              label: 'View Invoices',
                              icon: <Receipt className="w-4 h-4" />,
                              onClick: () => setDrawerState({ row, tab: 'invoices' }),
                            },
                            pendingReq && {
                              label: `Approve Plan (${pendingReq.requestedPlanName})`,
                              icon: <ShieldCheck className="w-4 h-4" />,
                              onClick: () => setConfirmApproveReq({ row, req: pendingReq }),
                            },
                            { divider: true },
                            {
                              label: owner.status === 'active' ? 'Suspend Account' : 'Reactivate Account',
                              icon:
                                owner.status === 'active' ? (
                                  <Ban className="w-4 h-4" />
                                ) : (
                                  <CheckCircle2 className="w-4 h-4" />
                                ),
                              danger: owner.status === 'active',
                              onClick: () => setConfirmToggle(owner),
                            },
                          ].filter(Boolean)}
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
            Showing {paged.length} of {filtered.length} Business Owner(s)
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

      {/* Multi-View Detail Drawer */}
      <Drawer
        open={Boolean(drawerState)}
        onClose={() => setDrawerState(null)}
        title={drawerState ? `${drawerState.row.owner.name} — ${drawerState.row.tenant?.name || ''}` : ''}
      >
        {drawerState && (() => {
          const { row, tab } = drawerState
          const { owner, tenant, plan, trial, agentCount, managerCount, maxAgents, enabledModuleCount } = row
          const tenantInvoices = invoices.filter((i) => i.tenantId === tenant?.id)
          const tenantFeedbacks = (trialFeedbacks || []).filter((f) => f.tenantId === tenant?.id)

          return (
            <div className="space-y-4 text-xs">
              <div className="flex flex-wrap gap-1.5 pb-3 border-b border-slate-100">
                {[
                  ['profile', 'Profile'],
                  ['plan', 'Current Plan'],
                  ['usage', 'Usage'],
                  ['history', 'Sub History'],
                  ['feedback', 'Trial Feedback'],
                  ['payments', 'Payments'],
                  ['invoices', 'Invoices'],
                ].map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setDrawerState({ row, tab: key })}
                    className={`px-2.5 py-1 rounded-lg font-medium cursor-pointer ${
                      tab === key
                        ? 'bg-brand-600 text-white'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              {tab === 'profile' && (
                <div className="space-y-2.5">
                  <div><span className="text-slate-400">Name:</span> <strong className="text-slate-900">{owner.name}</strong></div>
                  <div><span className="text-slate-400">Email:</span> <strong className="text-slate-900">{owner.email}</strong></div>
                  <div><span className="text-slate-400">Phone:</span> <strong className="text-slate-900">{owner.phone}</strong></div>
                  <div><span className="text-slate-400">Organization:</span> <strong className="text-slate-900">{tenant?.name}</strong></div>
                  <div><span className="text-slate-400">Account Status:</span> <strong className="text-slate-900">{owner.status}</strong></div>
                  <div><span className="text-slate-400">Created:</span> <strong className="text-slate-900">{formatDate(owner.createdAt)}</strong></div>
                </div>
              )}

              {tab === 'plan' && (
                <div className="space-y-2.5">
                  <div><span className="text-slate-400">Plan:</span> <strong className="text-slate-900">{plan?.name || tenant?.plan}</strong></div>
                  <div><span className="text-slate-400">Price:</span> <strong className="text-slate-900">{formatINR(plan?.monthlyPrice || 0)}/mo</strong></div>
                  <div><span className="text-slate-400">Trial Window:</span> <strong className="text-slate-900">{formatDate(tenant?.trialStartedAt)} → {formatDate(trial.trialEndsAt)}</strong></div>
                  <div><span className="text-slate-400">Next Renewal/Due:</span> <strong className="text-slate-900">{formatDate(tenant?.renewalDate)}</strong></div>
                </div>
              )}

              {tab === 'usage' && (
                <div className="space-y-3">
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                    <div className="font-semibold text-slate-800">Active Agents</div>
                    <div className="text-slate-600 mt-0.5">{agentCount} / {maxAgents} ({managerCount} Manager)</div>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                    <div className="font-semibold text-slate-800">Enabled Plan Modules</div>
                    <div className="text-slate-600 mt-0.5">{enabledModuleCount} modules</div>
                  </div>
                </div>
              )}

              {(tab === 'history' || tab === 'payments' || tab === 'invoices') && (
                <div className="space-y-2.5">
                  {tenantInvoices.length === 0 ? (
                    <div className="text-slate-500">No records found for this tenant.</div>
                  ) : (
                    tenantInvoices.map((inv) => (
                      <div key={inv.id} className="p-3 rounded-xl border border-slate-200 flex items-center justify-between">
                        <div>
                          <div className="font-semibold text-slate-900">{inv.id} · {inv.plan}</div>
                          <div className="text-slate-500">{inv.cycle} · {inv.date}</div>
                        </div>
                        <div className="text-right">
                          <div className="font-semibold text-slate-900">{formatINR(inv.amount)}</div>
                          <Badge tone={inv.status === 'Paid' ? 'emerald' : 'sky'}>{inv.status}</Badge>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}

              {tab === 'feedback' && (
                <div className="space-y-2.5">
                  {tenantFeedbacks.length === 0 ? (
                    <div className="text-slate-500">No trial feedback submitted yet.</div>
                  ) : (
                    tenantFeedbacks.map((fb) => (
                      <div key={fb.id} className="p-3 rounded-xl border border-slate-200 space-y-1">
                        <div className="font-semibold text-slate-900">
                          Rating: {fb.rating}/5 · {fb.submittedBy}
                        </div>
                        <div className="text-slate-600">{fb.feedback}</div>
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>
          )
        })()}
      </Drawer>

      {/* Edit Business Owner Modal */}
      <Modal
        open={Boolean(editTarget)}
        onClose={() => setEditTarget(null)}
        title="Edit Business Owner Details"
      >
        {editTarget && (
          <form onSubmit={handleSaveEdit} className="space-y-4">
            <Input
              label="Full Name"
              value={editTarget.name}
              onChange={(e) => setEditTarget({ ...editTarget, name: e.target.value })}
              required
            />
            <Input
              label="Phone"
              value={editTarget.phone || ''}
              onChange={(e) => setEditTarget({ ...editTarget, phone: e.target.value })}
            />
            <div className="flex justify-end gap-2">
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
          if (confirmToggle) {
            toggleStatus(confirmToggle.id)
            logAudit(
              'Platform Super Admin',
              'SUPER_ADMIN',
              `${confirmToggle.status === 'active' ? 'Suspended' : 'Reactivated'} Business Owner ${confirmToggle.email}`,
              confirmToggle.name
            )
          }
          setConfirmToggle(null)
        }}
        title={
          confirmToggle?.status === 'active'
            ? `Suspend ${confirmToggle?.name}?`
            : `Reactivate ${confirmToggle?.name}?`
        }
        description="This controls login access for this Business Owner account."
        confirmLabel={confirmToggle?.status === 'active' ? 'Suspend' : 'Reactivate'}
        variant={confirmToggle?.status === 'active' ? 'danger' : 'primary'}
      />

      {/* Approve Plan Change Request */}
      <ConfirmDialog
        open={Boolean(confirmApproveReq)}
        onClose={() => setConfirmApproveReq(null)}
        onConfirm={() => {
          if (confirmApproveReq) {
            assignTenantPlan(confirmApproveReq.req.tenantId, confirmApproveReq.req.requestedPlanId)
          }
          setConfirmApproveReq(null)
        }}
        title="Approve Plan Change Request?"
        description={`Approve ${confirmApproveReq?.req.requestedPlanName} plan for ${confirmApproveReq?.row.tenant?.name}?`}
        confirmLabel="Approve Plan"
        variant="primary"
      />
    </div>
  )
}
