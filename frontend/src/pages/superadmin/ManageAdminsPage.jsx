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
    <div className="stack-lg">
      {!embedded && (
        <div>
          <div className="stat-label">
            Super Admin <span className="dot-separator">/</span>{' '}
            <span className="text-medium-weight-title">Business Owners</span>
          </div>
          <h1 className="page-title">
            Business Owners
          </h1>
          <p className="page-subtitle">
            Manage Business Owner accounts, trial &amp; subscription lifecycles, usage, feedback, and plan approvals
          </p>
        </div>
      )}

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
            placeholder="Search owner, email..."
            className="manage-admins-search-owner-email-input"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value)
            setPage(1)
          }}
          className="manage-admins-status-select"
        >
          <option value="all">Status</option>
          <option value="active">Active</option>
          <option value="inactive">Inactive</option>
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

      {/* Table */}
      <div className="table-card">
        <div className="table-scroll">
          <table className="data-table">
            <thead>
              <tr className="text-small-semibold-body-2 askeva-table-head">
                <th className="data-cell">Business Owner &amp; Organization</th>
                <th className="data-cell">Plan</th>
                <th className="data-cell">Plan Start &amp; End Date</th>
                <th className="data-cell">Team &amp; Module Usage</th>
                <th className="data-cell">Status</th>
                <th className="data-cell-right">Actions</th>
              </tr>
            </thead>
            <tbody className="table-body">
              {paged.length === 0 ? (
                <tr>
                  <td colSpan={6} className="table-empty">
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
                    <tr key={owner.id} className="data-row">
                      <td className="data-cell">
                        <div className="row-md">
                          <Avatar name={owner.name} size="sm" />
                          <div>
                            <div className="card-title-soft">{owner.name}</div>
                            <div className="text-muted">{owner.email}</div>
                            <div className="manage-admins-text">
                              {tenant?.name || '—'}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="data-cell-nowrap">
                        <Badge tone="emerald">{plan?.name || tenant?.plan || 'Growth'}</Badge>
                      </td>
                      <td className="manage-admins-start-table-cell">
                        <div>Start: {formatDate(planStartDate)}</div>
                        <div>End: {formatDate(planEndDate)}</div>
                      </td>
                      <td className="data-cell-nowrap">
                        <div className="text-medium-weight-title">
                          Agents: {agentCount}/{maxAgents} · {managerCount} Mgr
                        </div>
                        <div className="text-muted">
                          {enabledModuleCount} modules enabled
                        </div>
                      </td>
                      <td className="data-cell-nowrap">
                        <Badge tone={isPlanActive ? 'emerald' : 'slate'}>
                          {isPlanActive ? 'Active' : 'Inactive'}
                        </Badge>
                        {pendingReq && (
                          <div className="manage-admins-plan-request-pending-text">
                            Plan request pending
                          </div>
                        )}
                      </td>
                      <td className="data-cell-right-nowrap">
                        <Dropdown
                          trigger={
                            <button
                              type="button"
                              aria-label={`Actions for ${owner.name}`}
                              className="icon-button"
                            >
                              <MoreVertical className="icon-md" />
                            </button>
                          }
                          items={[
                            {
                              label: 'View Profile',
                              icon: <Eye className="icon-md" />,
                              onClick: () => setDrawerState({ row, tab: 'profile' }),
                            },
                            {
                              label: 'Edit Profile',
                              icon: <Edit3 className="icon-md" />,
                              onClick: () => setEditTarget({ ...owner }),
                            },
                            {
                              label: 'Change Plan',
                              icon: <CreditCard className="icon-md" />,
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
                                  <Ban className="icon-md" />
                                ) : (
                                  <CheckCircle2 className="icon-md" />
                                ),
                              danger: owner.status === 'active',
                              onClick: () => setConfirmToggle(owner),
                            },
                            {
                              label: 'Delete Account',
                              icon: <Ban className="icon-md" />,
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
        <div className="table-footer">
          <span>
            Showing {paged.length} of {filtered.length} Business Owner(s)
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
            <div className="form-stack">
              <div className="manage-admins-row">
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
                    className={`manage-admins-drawer-state-button ${
                      tab === key
                        ? 'fill-primary'
                        : 'manage-admins-drawer-state-button-not-tab'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              {tab === 'profile' && (
                <div className="stack-sm-tight">
                  <div><span className="text-faint">Name:</span> <strong className="text-strong">{owner.name}</strong></div>
                  <div><span className="text-faint">Email:</span> <strong className="text-strong">{owner.email}</strong></div>
                  <div><span className="text-faint">Phone:</span> <strong className="text-strong">{owner.phone}</strong></div>
                  <div><span className="text-faint">Organization:</span> <strong className="text-strong">{tenant?.name}</strong></div>
                  <div><span className="text-faint">Account Status:</span> <strong className="text-strong">{owner.status}</strong></div>
                  <div><span className="text-faint">Created:</span> <strong className="text-strong">{formatDate(owner.createdAt)}</strong></div>
                </div>
              )}

              {tab === 'plan' && (
                <div className="stack-sm-tight">
                  <div><span className="text-faint">Plan:</span> <strong className="text-strong">{plan?.name || tenant?.plan}</strong></div>
                  <div><span className="text-faint">Price:</span> <strong className="text-strong">{formatINR(plan?.monthlyPrice || 0)}/mo</strong></div>
                  <div><span className="text-faint">Trial Window:</span> <strong className="text-strong">{formatDate(tenant?.trialStartedAt)} → {formatDate(trial.trialEndsAt)}</strong></div>
                  <div><span className="text-faint">Next Renewal/Due:</span> <strong className="text-strong">{formatDate(tenant?.renewalDate)}</strong></div>
                </div>
              )}

              {tab === 'usage' && (
                <div className="stack-sm">
                  <div className="info-panel">
                    <div className="text-semibold-title">Active Agents</div>
                    <div className="manage-admins-agent-count-text">{agentCount} / {maxAgents} ({managerCount} Manager)</div>
                  </div>
                  <div className="info-panel">
                    <div className="text-semibold-title">Enabled Plan Modules</div>
                    <div className="manage-admins-agent-count-text">{enabledModuleCount} modules</div>
                  </div>
                </div>
              )}

              {(tab === 'history' || tab === 'payments' || tab === 'invoices') && (
                <div className="stack-sm-tight">
                  {tenantInvoices.length === 0 ? (
                    <div className="text-muted">No records found for this tenant.</div>
                  ) : (
                    tenantInvoices.map((inv) => (
                      <div key={inv.id} className="setting-row">
                        <div>
                          <div className="text-semibold-strong">{inv.id} · {inv.plan}</div>
                          <div className="text-muted">{inv.cycle} · {inv.date}</div>
                        </div>
                        <div className="manage-admins-status-text">
                          <div className="text-semibold-strong">{formatINR(inv.amount)}</div>
                          <Badge tone={inv.status === 'Paid' ? 'emerald' : 'sky'}>{inv.status}</Badge>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}

              {tab === 'feedback' && (
                <div className="stack-sm-tight">
                  {tenantFeedbacks.length === 0 ? (
                    <div className="text-muted">No trial feedback submitted yet.</div>
                  ) : (
                    tenantFeedbacks.map((fb) => (
                      <div key={fb.id} className="outline-panel">
                        <div className="text-semibold-strong">
                          Rating: {fb.rating}/5 · {fb.submittedBy}
                        </div>
                        <div className="text-secondary">{fb.feedback}</div>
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
          <form onSubmit={handleSaveEdit} className="stack-md">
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
            <div className="form-actions">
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
            className="stack-md"
          >
            <div>
              <label className="field-label-tight">Select Plan</label>
              <select
                value={nextPlanId}
                onChange={(e) => setNextPlanId(e.target.value)}
                className="manage-admins-next-plan-id-select"
              >
                {plans.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} — ₹{p.monthlyPrice}/mo
                  </option>
                ))}
              </select>
            </div>
            <div className="form-actions">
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
