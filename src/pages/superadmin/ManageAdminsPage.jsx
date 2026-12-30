import { useMemo, useState } from 'react'
import {
  Activity,
  Ban,
  CheckCircle2,
  Clock,
  CreditCard,
  Download,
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
import { isAgentRole, normalizeRole } from '@/utils/domain/permissions'
import { getTrialStatus } from '@/services/tenantService'
import { usePlatformStore } from '@/store/platformStore'
import { useUserStore } from '@/store/userStore'
import { formatDate, formatINR } from '@/utils/helpers/formatters'

const PAGE_SIZE = 6

export default function ManageAdminsPage({ embedded = false }) {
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
  const deleteTenant = usePlatformStore((s) => s.deleteTenant)
  const logAudit = usePlatformStore((s) => s.logAudit)

  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [page, setPage] = useState(1)

  const [drawerState, setDrawerState] = useState(null) // { owner, tenant, tab }
  const [editTarget, setEditTarget] = useState(null)
  const [confirmToggle, setConfirmToggle] = useState(null)
  const [confirmDelete, setConfirmDelete] = useState(null)
  const [changePlanRow, setChangePlanRow] = useState(null)
  const [nextPlanId, setNextPlanId] = useState('')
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
      const isPlanActive =
        owner.status === 'active' &&
        tenant?.status !== 'suspended' &&
        !trial.isExpired &&
        (!tenant?.renewalDate || new Date(tenant.renewalDate).getTime() >= Date.now())
      const planStartDate =
        tenant?.subscriptionStartedAt || tenant?.joinedAt || tenant?.createdAt
      const planEndDate = tenant?.renewalDate || trial.trialEndsAt
      return {
        owner,
        tenant,
        plan,
        trial,
        isPlanActive,
        planStartDate,
        planEndDate,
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
      if (statusFilter === 'active' && !r.isPlanActive) return false
      if (statusFilter === 'inactive' && r.isPlanActive) return false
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

  const handleExportCsv = () => {
    const headers = ['Business Owner', 'Email', 'Organization', 'Plan', 'Plan Start', 'Plan End', 'Agents', 'Managers', 'Status']
    const csvRows = [
      headers.join(','),
      ...filtered.map((r) =>
        [
          `"${(r.owner.name || '').replace(/"/g, '""')}"`,
          `"${(r.owner.email || '').replace(/"/g, '""')}"`,
          `"${(r.tenant?.name || '').replace(/"/g, '""')}"`,
          `"${(r.plan?.name || r.tenant?.plan || '').replace(/"/g, '""')}"`,
          `"${formatDate(r.planStartDate)}"`,
          `"${formatDate(r.planEndDate)}"`,
          r.agentCount,
          r.managerCount,
          r.isPlanActive ? 'Active' : 'Inactive',
        ].join(',')
      ),
    ]
    const blob = new Blob([csvRows.join('\n')], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'business-owners-lifecycle.csv'
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="space-y-5">
      {!embedded && (
        <div>
          <div className="text-xs text-slate-500 mb-1">
            Super Admin <span className="mx-1.5 text-slate-300">/</span>{' '}
            <span className="text-slate-800 font-medium">Business Owners</span>
          </div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            Business Owners
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Manage Business Owner accounts, trial &amp; subscription lifecycles, usage, feedback, and plan approvals
          </p>
        </div>
      )}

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
            placeholder="Search owner, email..."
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
          <option value="inactive">Inactive</option>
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

      {/* Table */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="askeva-table-head text-xs font-semibold text-slate-700 border-b border-slate-200">
                <th className="py-3.5 px-4">Business Owner &amp; Organization</th>
                <th className="py-3.5 px-4">Plan</th>
                <th className="py-3.5 px-4">Plan Start &amp; End Date</th>
                <th className="py-3.5 px-4">Team &amp; Module Usage</th>
                <th className="py-3.5 px-4">Status</th>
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
                  const {
                    owner,
                    tenant,
                    plan,
                    isPlanActive,
                    planStartDate,
                    planEndDate,
                    agentCount,
                    managerCount,
                    maxAgents,
                    enabledModuleCount,
                    pendingReq,
                  } = row

                  return (
                    <tr key={owner.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-2.5">
                          <Avatar name={owner.name} size="sm" />
                          <div>
                            <div className="font-semibold text-slate-900 text-sm">{owner.name}</div>
                            <div className="text-slate-500">{owner.email}</div>
                            <div className="text-[11px] font-semibold text-brand-700 mt-0.5">
                              {tenant?.name || '—'}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <Badge tone="emerald">{plan?.name || tenant?.plan || 'Growth'}</Badge>
                      </td>
                      <td className="py-3.5 px-4 text-slate-600 space-y-0.5 whitespace-nowrap">
                        <div>Start: {formatDate(planStartDate)}</div>
                        <div>End: {formatDate(planEndDate)}</div>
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
                        <Badge tone={isPlanActive ? 'emerald' : 'slate'}>
                          {isPlanActive ? 'Active' : 'Inactive'}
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
                              label: 'View Profile',
                              icon: <Eye className="w-4 h-4" />,
                              onClick: () => setDrawerState({ row, tab: 'profile' }),
                            },
                            {
                              label: 'Edit Profile',
                              icon: <Edit3 className="w-4 h-4" />,
                              onClick: () => setEditTarget({ ...owner }),
                            },
                            {
                              label: 'Change Plan',
                              icon: <CreditCard className="w-4 h-4" />,
                              onClick: () => {
                                setNextPlanId(tenant?.planId || plans[1]?.id || '')
                                setChangePlanRow(row)
                              },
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
                            {
                              label: 'Delete Account',
                              icon: <Ban className="w-4 h-4" />,
                              danger: true,
                              onClick: () => setConfirmDelete(row),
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

      {/* Change Plan Modal */}
      <Modal
        open={Boolean(changePlanRow)}
        onClose={() => setChangePlanRow(null)}
        title={`Change Plan — ${changePlanRow?.tenant?.name || changePlanRow?.owner?.name || ''}`}
      >
        {changePlanRow && (
          <form
            onSubmit={(e) => {
              e.preventDefault()
              if (changePlanRow.tenant?.id && nextPlanId) {
                assignTenantPlan(changePlanRow.tenant.id, nextPlanId)
              }
              setChangePlanRow(null)
            }}
            className="space-y-4"
          >
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Select Plan</label>
              <select
                value={nextPlanId}
                onChange={(e) => setNextPlanId(e.target.value)}
                className="w-full h-10 px-3 rounded-xl border border-slate-200 text-xs bg-white"
              >
                {plans.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} — ₹{p.monthlyPrice}/mo
                  </option>
                ))}
              </select>
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="secondary" type="button" onClick={() => setChangePlanRow(null)}>
                Cancel
              </Button>
              <Button variant="primary" type="submit">
                Update Plan
              </Button>
            </div>
          </form>
        )}
      </Modal>

      {/* Delete Account Confirmation */}
      <ConfirmDialog
        open={Boolean(confirmDelete)}
        onClose={() => setConfirmDelete(null)}
        onConfirm={() => {
          if (confirmDelete?.tenant?.id) {
            deleteTenant(confirmDelete.tenant.id)
          }
          setConfirmDelete(null)
        }}
        title={`Delete ${confirmDelete?.owner?.name}?`}
        description="This permanently deletes this Business Owner account and its organization data."
        confirmLabel="Delete Account"
        variant="danger"
      />
    </div>
  )
}
