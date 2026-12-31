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
  PlanBadge,
  Button,
  ConfirmDialog,
  Drawer,
  Dropdown,
  Form,
  Input,
  Modal,
  Select,
  Table,
} from '@/components/elements'
import { isAgentRole, normalizeRole } from '@/utils/domain/permissions'
import { getTrialStatus } from '@/services/tenantService'
import { useDispatch, useSelector } from 'react-redux'
import { assignTenantPlan, deleteTenant, logAudit, updateTenant } from '@/redux/slices/platformSlice'
import { toggleStatus, updateUser } from '@/redux/slices/usersSlice'
import { formatDate, formatINR } from '@/utils/helpers/formatters'

const PAGE_SIZE = 6

export default function BusinessOwnersPage({ embedded = false }) {
  const dispatch = useDispatch()
  const users = useSelector((s) => s.users.users)

  const tenants = useSelector((s) => s.platform.tenants)
  const plans = useSelector((s) => s.platform.plans)
  const invoices = useSelector((s) => s.platform.invoices)
  const subscriptionRequests = useSelector((s) => s.platform.subscriptionRequests)
  const trialFeedbacks = useSelector((s) => s.platform.trialFeedbacks)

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
    dispatch(updateUser(editTarget.id, {
      name: editTarget.name.trim(),
      phone: editTarget.phone.trim(),
    }))
    if (editTarget.companyId) {
      dispatch(updateTenant(editTarget.companyId, {
        ownerName: editTarget.name.trim(),
        phone: editTarget.phone.trim(),
      }))
    }
    dispatch(logAudit(
      'Platform Super Admin',
      'SUPER_ADMIN',
      `Updated Business Owner profile (${editTarget.email})`,
      editTarget.name
    ))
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
          <div className="text-small text-muted mb-1">
            Super Admin <span className="text-pale dot-separator">/</span>{' '}
            <span className="medium text-title">Business Owners</span>
          </div>
          <h1 className="page-title">
            Business Owners
          </h1>
          <p className="text-body text-muted mt-0-5">
            Manage Business Owner accounts, trial &amp; subscription lifecycles, usage, feedback, and plan approvals
          </p>
        </div>
      )}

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
            placeholder="Search owner, email..."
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
          <option value="inactive">Inactive</option>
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

      {/* Table */}
      <div className="table-card">
        <div className="table-scroll">
          <Table
            columns={[
              {
                key: 'business_owner_organization',
                label: <>Business Owner &amp; Organization</>,
                headerClassName: 'data-cell',
                className: 'data-cell',
                render: (row) => {
                  const { owner, tenant } = row
                  return (
                    <div className="row gap-2-5">
                    <Avatar name={owner.name} size="sm" />
                    <div>
                      <div className="card-title-soft">{owner.name}</div>
                      <div className="text-muted">{owner.email}</div>
                      <div className="text-11px mt-0-5 text-semibold text-primary-dark">
                        {tenant?.name || '—'}
                      </div>
                    </div>
                  </div>
                  )
                },
              },
              {
                key: 'plan',
                label: 'Plan',
                headerClassName: 'data-cell',
                className: 'nowrap data-cell',
                render: (row) => {
                  const { tenant, plan } = row
                  return <PlanBadge name={plan?.name || tenant?.plan || 'Growth'} />
                },
              },
              {
                key: 'plan_start_end',
                label: <>Plan Start &amp; End Date</>,
                headerClassName: 'data-cell',
                className: 'stack-0-5 nowrap data-cell-secondary',
                render: (row) => {
                  const { planStartDate, planEndDate } = row
                  return (
                    <><div>Start: {formatDate(planStartDate)}</div>
                  <div>End: {formatDate(planEndDate)}</div></>
                  )
                },
              },
              {
                key: 'team_module_usage',
                label: <>Team &amp; Module Usage</>,
                headerClassName: 'data-cell',
                className: 'nowrap data-cell',
                render: (row) => {
                  const { agentCount, managerCount, maxAgents, enabledModuleCount } = row
                  return (
                    <><div className="medium text-title">
                    Agents: {agentCount}/{maxAgents} · {managerCount} Mgr
                  </div>
                  <div className="text-muted">
                    {enabledModuleCount} modules enabled
                  </div></>
                  )
                },
              },
              {
                key: 'status',
                label: 'Status',
                headerClassName: 'data-cell',
                className: 'nowrap data-cell',
                render: (row) => {
                  const { isPlanActive, pendingReq } = row
                  return (
                    <><Badge tone={isPlanActive ? 'emerald' : 'slate'}>
                    {isPlanActive ? 'Active' : 'Inactive'}
                  </Badge>
                  {pendingReq && (
                    <div className="text-10px text-semibold mt-1 text-warning-700">
                      Plan request pending
                    </div>
                  )}</>
                  )
                },
              },
              {
                key: 'actions',
                label: 'Actions',
                headerClassName: 'text-right data-cell',
                className: 'text-right nowrap data-cell',
                render: (row) => {
                  const { owner, tenant } = row
                  return (
                    <Dropdown
                    trigger={
                      <Button
                        variant="plain"
                        aria-label={`Actions for ${owner.name}`}
                        className="p-1-5-rounded-2 text-muted clickable hover-bg-surface-subtle hover-strong"
                      >
                        <MoreVertical className="icon-md" />
                      </Button>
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
                  )
                },
              },
            ]}
            data={paged}
            rowKey="id"
            emptyText="No Business Owners match your filters."
            headerRowClassName="text-small-semibold-body-2 askeva-table-head"
            className="text-small"
          />
        </div>

        {/* Pagination */}
        <div className="row text-small text-muted between p-3x5 table-footer">
          <span>
            Showing {paged.length} of {filtered.length} Business Owner(s)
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
            <div className="stack-md text-small">
              <div className="gap-1-5 border-bottom-light wrap flex pb-3">
                {[
                  ['profile', 'Profile'],
                  ['plan', 'Current Plan'],
                  ['usage', 'Usage'],
                  ['history', 'Sub History'],
                  ['feedback', 'Trial Feedback'],
                  ['payments', 'Payments'],
                  ['invoices', 'Invoices'],
                ].map(([key, label]) => (
                  <Button
                    key={key}
                    variant="plain"
                    onClick={() => setDrawerState({ row, tab: key })}
                    className={`manage-admins-drawer-state-button ${
                      tab === key
                        ? 'fill-primary'
                        : 'manage-admins-drawer-state-button-not-tab'
                    }`}
                  >
                    {label}
                  </Button>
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
                  <div className="rounded-3-border p-3-bg-surface-muted">
                    <div className="text-semibold-title">Active Agents</div>
                    <div className="mt-0-5-secondary">{agentCount} / {maxAgents} ({managerCount} Manager)</div>
                  </div>
                  <div className="rounded-3-border p-3-bg-surface-muted">
                    <div className="text-semibold-title">Enabled Plan Modules</div>
                    <div className="mt-0-5-secondary">{enabledModuleCount} modules</div>
                  </div>
                </div>
              )}

              {(tab === 'history' || tab === 'payments' || tab === 'invoices') && (
                <div className="stack-sm-tight">
                  {tenantInvoices.length === 0 ? (
                    <div className="text-muted">No records found for this tenant.</div>
                  ) : (
                    tenantInvoices.map((inv) => (
                      <div key={inv.id} className="row rounded-3-border between p-3">
                        <div>
                          <div className="text-semibold text-strong-2">{inv.id} · {inv.plan}</div>
                          <div className="text-muted">{inv.cycle} · {inv.date}</div>
                        </div>
                        <div className="text-right">
                          <div className="text-semibold text-strong-2">{formatINR(inv.amount)}</div>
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
                      <div key={fb.id} className="stack-tight rounded-3-border p-3">
                        <div className="text-semibold text-strong-2">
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
          <Form onSubmit={handleSaveEdit} className="stack-md">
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
            <div className="justify-end flex-gap-2">
              <Button variant="secondary" type="button" onClick={() => setEditTarget(null)}>
                Cancel
              </Button>
              <Button variant="primary" type="submit">
                Save Changes
              </Button>
            </div>
          </Form>
        )}
      </Modal>

      {/* Suspend / Reactivate Confirmation */}
      <ConfirmDialog
        open={Boolean(confirmToggle)}
        onClose={() => setConfirmToggle(null)}
        onConfirm={() => {
          if (confirmToggle) {
            dispatch(toggleStatus(confirmToggle.id))
            dispatch(logAudit(
              'Platform Super Admin',
              'SUPER_ADMIN',
              `${confirmToggle.status === 'active' ? 'Suspended' : 'Reactivated'} Business Owner ${confirmToggle.email}`,
              confirmToggle.name
            ))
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
            dispatch(assignTenantPlan(confirmApproveReq.req.tenantId, confirmApproveReq.req.requestedPlanId))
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
          <Form
            onSubmit={(e) => {
              e.preventDefault()
              if (changePlanRow.tenant?.id && nextPlanId) {
                dispatch(assignTenantPlan(changePlanRow.tenant.id, nextPlanId))
              }
              setChangePlanRow(null)
            }}
            className="stack-md"
          >
            <div>
              <label className="text-small block text-semibold text-body-2 mb-1">Select Plan</label>
              <Select
                bare
                value={nextPlanId}
                onChange={(e) => setNextPlanId(e.target.value)}
                className="full-width"
              >
                {plans.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} — ₹{p.monthlyPrice}/mo
                  </option>
                ))}
              </Select>
            </div>
            <div className="justify-end flex-gap-2">
              <Button variant="secondary" type="button" onClick={() => setChangePlanRow(null)}>
                Cancel
              </Button>
              <Button variant="primary" type="submit">
                Update Plan
              </Button>
            </div>
          </Form>
        )}
      </Modal>

      {/* Delete Account Confirmation */}
      <ConfirmDialog
        open={Boolean(confirmDelete)}
        onClose={() => setConfirmDelete(null)}
        onConfirm={() => {
          if (confirmDelete?.tenant?.id) {
            dispatch(deleteTenant(confirmDelete.tenant.id))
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
