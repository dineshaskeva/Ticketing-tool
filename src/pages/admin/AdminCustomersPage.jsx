import { useEffect, useMemo, useState } from 'react'
import { Building2, Edit3, Eye, KeyRound, Mail, MoreVertical, Phone, Plus, Star, Ticket, Trash2 } from 'lucide-react'
import {
  Avatar,
  Badge,
  Button,
  ConfirmDialog,
  DataTable,
  Drawer,
  Dropdown,
  EmptyState,
  Input,
  Modal,
  PriorityBadge,
  RequirePermission,
  Select,
  StatusBadge,
  Tabs,
} from '@/components/ui'
import { normalizeRole } from '@/utils/domain/permissions'
import { useAuthStore } from '@/store/authStore'
import { useTicketStore } from '@/store/ticketStore'
import { useUserStore } from '@/store/userStore'
import { formatDate, formatRelativeTime } from '@/utils/helpers/formatters'

function generateTempPassword() {
  return `AskEva#${Math.floor(1000 + Math.random() * 9000)}`
}

export default function AdminCustomersPage() {
  const currentUser = useAuthStore((s) => s.currentUser)
  const users = useUserStore((s) => s.users)
  const accounts = useUserStore((s) => s.accounts)
  const createUser = useUserStore((s) => s.createUser)
  const updateUser = useUserStore((s) => s.updateUser)
  const createAccount = useUserStore((s) => s.createAccount)
  const deleteUser = useUserStore((s) => s.deleteUser)
  const tickets = useTicketStore((s) => s.tickets)

  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState('customer')
  const [customerViewFilter, setCustomerViewFilter] = useState('all')
  const [companyFilter, setCompanyFilter] = useState('all')
  const [statusFilter, setStatusFilter] = useState('all')
  const [slaFilter, setSlaFilter] = useState('all')
  const [createOpen, setCreateOpen] = useState(false)
  const [createAccountOpen, setCreateAccountOpen] = useState(false)
  const [selectedCustomer, setSelectedCustomer] = useState(null)
  const [editCustomerTarget, setEditCustomerTarget] = useState(null)
  const [confirmDeleteCustomer, setConfirmDeleteCustomer] = useState(null)
  const [highlightedId, setHighlightedId] = useState(null)

  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [accountId, setAccountId] = useState('')
  const [organization, setOrganization] = useState('')
  const [phone, setPhone] = useState('')
  const [tempPassword, setTempPassword] = useState(() => generateTempPassword())
  const [error, setError] = useState('')

  const [acctName, setAcctName] = useState('')
  const [acctPlan, setAcctPlan] = useState('Standard')
  const [acctSlaTier, setAcctSlaTier] = useState('Standard')
  const [acctError, setAcctError] = useState('')

  useEffect(() => {
    const timer = setTimeout(() => setLoading(false), 400)
    return () => clearTimeout(timer)
  }, [])

  const companyAccounts = useMemo(
    () => accounts.filter((a) => a.companyId === currentUser?.companyId),
    [accounts, currentUser?.companyId]
  )

  const getAccountById = (id) => companyAccounts.find((a) => a.id === id) || null

  const customers = useMemo(
    () =>
      users.filter(
        (u) =>
          u.companyId === currentUser?.companyId &&
          normalizeRole(u.role, u.tier) === 'CUSTOMER'
      ),
    [users, currentUser?.companyId]
  )

  const getCustomerTickets = (customerId) =>
    tickets.filter(
      (t) => t.companyId === currentUser?.companyId && t.customerId === customerId
    )

  const getAccountContactCount = (acctId) =>
    customers.filter((c) => c.accountId === acctId).length

  const getAccountOpenTicketCount = (acctId) => {
    const contactIds = new Set(
      customers.filter((c) => c.accountId === acctId).map((c) => c.id)
    )
    return tickets.filter(
      (t) =>
        t.companyId === currentUser?.companyId &&
        contactIds.has(t.customerId) &&
        !['resolved', 'closed'].includes(t.status)
    ).length
  }

  const handleCreateAccount = (e) => {
    e.preventDefault()
    if (!acctName.trim()) {
      setAcctError('Organization name is required.')
      return
    }
    createAccount({
      companyId: currentUser.companyId,
      name: acctName.trim(),
      plan: acctPlan,
      slaTier: acctSlaTier,
    })
    setCreateAccountOpen(false)
    setAcctName('')
    setAcctPlan('Standard')
    setAcctSlaTier('Standard')
    setAcctError('')
  }

  const handleCreate = (e) => {
    e.preventDefault()
    let resolvedAccountId = accountId || null
    let resolvedOrg = organization.trim()
    if (!resolvedAccountId && resolvedOrg) {
      const acct = createAccount({
        companyId: currentUser.companyId,
        name: resolvedOrg,
        plan: 'Standard',
        slaTier: 'Standard',
      })
      resolvedAccountId = acct.id
    } else if (resolvedAccountId && !resolvedOrg) {
      resolvedOrg = getAccountById(resolvedAccountId)?.name || ''
    }

    const res = createUser(
      {
        name,
        email,
        phone,
        password: tempPassword,
        organization: resolvedOrg,
        accountId: resolvedAccountId,
        role: 'customer',
        companyId: currentUser.companyId,
      },
      currentUser
    )
    if (!res.ok) {
      setError(res.error)
      return
    }
    setCreateOpen(false)
    setName('')
    setEmail('')
    setAccountId('')
    setOrganization('')
    setPhone('')
    setError('')
    setHighlightedId(res.user.id)
    setTimeout(() => setHighlightedId(null), 2400)
  }

  const selectedTickets = selectedCustomer ? getCustomerTickets(selectedCustomer.id) : []

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold text-ink-900">Customers &amp; Accounts</h1>
          <p className="text-sm text-slate-600 mt-0.5">
            Manage customer organizations (accounts) and individual portal contacts.
          </p>
        </div>

        <RequirePermission permission="user.createCustomer">
          {activeTab === 'accounts' ? (
            <Button
              leftIcon={<Plus className="w-4 h-4" />}
              onClick={() => {
                setAcctName('')
                setAcctPlan('Standard')
                setAcctSlaTier('Standard')
                setAcctError('')
                setCreateAccountOpen(true)
              }}
            >
              Add Account
            </Button>
          ) : (
            <Button
              leftIcon={<Plus className="w-4 h-4" />}
              onClick={() => {
                setTempPassword(generateTempPassword())
                setError('')
                setCreateOpen(true)
              }}
            >
              Create Customer
            </Button>
          )}
        </RequirePermission>
      </div>

      <Tabs
        activeKey={activeTab}
        onChange={setActiveTab}
        tabs={[
          { key: 'customer', label: 'Customer', count: customers.length },
          {
            key: 'feedback',
            label: 'Customer Feedback',
            count: tickets.filter(
              (t) => t.companyId === currentUser?.companyId && (t.rating > 0 || t.feedback)
            ).length,
          },
        ]}
      />

      {activeTab === 'feedback' ? (
        <DataTable
          loading={loading}
          data={tickets.filter(
            (t) => t.companyId === currentUser?.companyId && (t.rating > 0 || t.feedback)
          )}
          searchKeys={['id', 'title', 'feedback']}
          searchPlaceholder="Search feedback by ticket ID, subject, or comment..."
          emptyTitle="No customer feedback yet"
          emptyDescription="CSAT ratings and feedback submitted by customers will appear here."
          columns={[
            {
              key: 'id',
              label: 'Ticket',
              sortable: true,
              render: (t) => (
                <div>
                  <div className="font-mono text-xs font-bold text-brand-700">{t.id}</div>
                  <div className="text-xs text-slate-700 truncate max-w-[220px]">{t.title}</div>
                </div>
              ),
            },
            {
              key: 'customerId',
              label: 'Customer',
              render: (t) => {
                const cust = customers.find((c) => c.id === t.customerId)
                return (
                  <div>
                    <div className="text-xs font-semibold text-slate-900">
                      {cust?.name || t.customerName || 'Customer'}
                    </div>
                    {cust?.email && <div className="text-[11px] text-slate-500">{cust.email}</div>}
                  </div>
                )
              },
            },
            {
              key: 'rating',
              label: 'Rating',
              sortable: true,
              render: (t) => (
                <div className="inline-flex items-center gap-1">
                  {Array.from({ length: 5 }, (_, i) => (
                    <Star
                      key={i}
                      className={`w-3.5 h-3.5 ${
                        i < (t.rating || 0)
                          ? 'fill-amber-400 text-amber-400'
                          : 'text-slate-200'
                      }`}
                    />
                  ))}
                  <span className="text-xs font-semibold text-slate-700 ml-1">
                    {t.rating || 0}/5
                  </span>
                </div>
              ),
            },
            {
              key: 'feedback',
              label: 'Feedback Comment',
              render: (t) => (
                <span className="text-xs text-slate-700">
                  {t.feedback || <span className="text-slate-400 italic">No comment</span>}
                </span>
              ),
            },
            {
              key: 'updatedAt',
              label: 'Submitted',
              sortable: true,
              render: (t) => (
                <span className="text-xs text-slate-500">
                  {formatDate(t.feedbackAt || t.updatedAt || t.createdAt)}
                </span>
              ),
            },
          ]}
        />
      ) : activeTab === 'accounts' ? (
        <DataTable
          loading={loading}
          data={companyAccounts}
          searchKeys={['name', 'plan', 'slaTier']}
          searchPlaceholder="Search organizations by name, plan, or SLA tier..."
          emptyTitle="No customer accounts yet"
          emptyDescription="Group customer contacts under an organization account to track SLAs and ticket volume."
          columns={[
            {
              key: 'name',
              label: 'Organization',
              sortable: true,
              render: (a) => (
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-brand-50 text-brand-700 flex items-center justify-center shrink-0">
                    <Building2 className="w-4 h-4" />
                  </div>
                  <div className="font-medium text-ink-900">{a.name}</div>
                </div>
              ),
            },
            {
              key: 'plan',
              label: 'Plan',
              sortable: true,
              render: (a) => <Badge tone="indigo">{a.plan || 'Standard'}</Badge>,
            },
            {
              key: 'slaTier',
              label: 'SLA Tier',
              sortable: true,
              render: (a) => (
                <Badge tone={(a.slaTier === 'Priority' || a.slaId === 'sla-gold') ? 'amber' : 'slate'}>
                  {a.slaTier || (a.slaId === 'sla-gold' ? 'Priority' : 'Standard')} SLA
                </Badge>
              ),
            },
            {
              key: 'contacts',
              label: 'Contacts',
              sortable: true,
              sortValue: (a) => getAccountContactCount(a.id),
              render: (a) => (
                <span className="text-sm text-slate-700">{getAccountContactCount(a.id)}</span>
              ),
            },
            {
              key: 'openTickets',
              label: 'Open Tickets',
              sortable: true,
              sortValue: (a) => getAccountOpenTicketCount(a.id),
              render: (a) => {
                const count = getAccountOpenTicketCount(a.id)
                return <Badge tone={count > 0 ? 'amber' : 'emerald'}>{count} open</Badge>
              },
            },
          ]}
        />
      ) : (
      <DataTable
        loading={loading}
        data={customers.filter((c) => {
          const acct = getAccountById(c.accountId)
          if (statusFilter !== 'all' && (c.status || 'active') !== statusFilter) return false
          if (companyFilter !== 'all' && c.accountId !== companyFilter) return false
          if (slaFilter !== 'all') {
            const sla = acct?.slaTier || acct?.slaId || 'Standard'
            const normalizedSla = String(sla).toLowerCase().includes('gold') || String(sla).toLowerCase().includes('priority') ? 'Priority' : 'Standard'
            if (normalizedSla !== slaFilter) return false
          }
          if (customerViewFilter === 'active') return c.status === 'active'
          if (customerViewFilter === 'inactive') return c.status !== 'active'
          if (customerViewFilter === 'anonymous') return !c.organization && !c.accountId
          if (customerViewFilter === 'new_today') {
            return c.createdAt && new Date(c.createdAt).toISOString().slice(0, 10) === new Date().toISOString().slice(0, 10)
          }
          if (customerViewFilter === 'last_30') {
            return c.createdAt && Date.now() - new Date(c.createdAt).getTime() <= 30 * 86400000
          }
          return true
        })}
        highlightedId={highlightedId}
        searchKeys={['name', 'email', 'organization', 'phone']}
        searchPlaceholder="Search customers by name, org, or email..."
        filtersSlot={
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={companyFilter}
              onChange={(e) => setCompanyFilter(e.target.value)}
              aria-label="Filter by company"
              className="h-9 px-3 rounded-xl border border-slate-200 bg-white text-xs font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-brand-500"
            >
              <option value="all">All Companies</option>
              {companyAccounts.map((a) => (
                <option key={a.id} value={a.id}>{a.name}</option>
              ))}
            </select>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              aria-label="Filter by status"
              className="h-9 px-3 rounded-xl border border-slate-200 bg-white text-xs font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-brand-500"
            >
              <option value="all">All Status</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>
            <select
              value={slaFilter}
              onChange={(e) => setSlaFilter(e.target.value)}
              aria-label="Filter by Priority SLA"
              className="h-9 px-3 rounded-xl border border-slate-200 bg-white text-xs font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-brand-500"
            >
              <option value="all">All Priority SLA</option>
              <option value="Priority">Priority SLA</option>
              <option value="Standard">Standard SLA</option>
            </select>
            <select
              value={customerViewFilter}
              onChange={(e) => setCustomerViewFilter(e.target.value)}
              aria-label="Filter customers"
              className="h-9 px-3 rounded-xl border border-slate-200 bg-white text-xs font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-brand-500"
            >
              <option value="all">All Contacts</option>
              <option value="active">Active Contacts</option>
              <option value="inactive">Inactive Contacts</option>
              <option value="anonymous">Anonymous Contacts</option>
              <option value="last_30">Last 30 days</option>
              <option value="new_today">New Today</option>
            </select>
          </div>
        }
        onRowClick={(c) => setSelectedCustomer(c)}
        emptyTitle="No customers added yet"
        emptyDescription="Create a customer account so they can raise and track support tickets."
        columns={[
          {
            key: 'name',
            label: 'Customer',
            sortable: true,
            render: (c) => {
              const acct = getAccountById(c.accountId)
              return (
                <div className="flex items-center gap-3">
                  <Avatar name={c.name} size="sm" />
                  <div>
                    <div className="font-medium text-ink-900">{c.name}</div>
                    <div className="flex items-center gap-1.5 text-xs text-slate-500">
                      <span>{acct?.name || c.organization || 'Individual'}</span>
                      {(acct?.slaTier || acct?.slaId) && (
                        <Badge tone={(acct.slaTier === 'Priority' || acct.slaId === 'sla-gold') ? 'amber' : 'slate'}>
                          {acct.slaTier || (acct.slaId === 'sla-gold' ? 'Priority' : 'Standard')} SLA
                        </Badge>
                      )}
                    </div>
                  </div>
                </div>
              )
            },
          },
          { key: 'email', label: 'Email', sortable: true },
          { key: 'phone', label: 'Phone' },
          {
            key: 'tickets',
            label: 'Tickets',
            sortable: true,
            sortValue: (c) => getCustomerTickets(c.id).length,
            render: (c) => (
              <Badge tone="indigo">{getCustomerTickets(c.id).length} tickets</Badge>
            ),
          },
          {
            key: 'status',
            label: 'Status',
            render: (c) => (
              <Badge tone={c.status === 'active' ? 'emerald' : 'slate'} dot>
                {c.status === 'active' ? 'Active' : 'Inactive'}
              </Badge>
            ),
          },
          {
            key: 'createdAt',
            label: 'Added',
            sortable: true,
            render: (c) => <span className="text-xs text-slate-500">{formatDate(c.createdAt)}</span>,
          },
          {
            key: 'actions',
            label: 'Actions',
            render: (c) => (
              <div className="flex items-center justify-end" onClick={(e) => e.stopPropagation()}>
                <Dropdown
                  align="right"
                  trigger={
                    <button
                      type="button"
                      aria-label={`Actions for ${c.name}`}
                      title="Actions"
                      className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer"
                    >
                      <MoreVertical className="w-4 h-4" />
                    </button>
                  }
                  items={[
                    {
                      key: 'history',
                      label: 'View Ticket History',
                      icon: <Eye className="w-3.5 h-3.5" />,
                      onClick: () => setSelectedCustomer(c),
                    },
                    {
                      key: 'edit',
                      label: 'Edit Customer',
                      icon: <Edit3 className="w-3.5 h-3.5" />,
                      onClick: () =>
                        setEditCustomerTarget({
                          id: c.id,
                          name: c.name || '',
                          email: c.email || '',
                          phone: c.phone || '',
                          organization: c.organization || '',
                          status: c.status || 'active',
                        }),
                    },
                    { divider: true },
                    {
                      key: 'delete',
                      label: 'Delete Customer',
                      icon: <Trash2 className="w-3.5 h-3.5" />,
                      danger: true,
                      onClick: () => setConfirmDeleteCustomer(c),
                    },
                  ]}
                />
              </div>
            ),
          },
        ]}
      />
      )}

      {/* Add Account Drawer */}
      <Drawer
        open={createAccountOpen}
        onClose={() => setCreateAccountOpen(false)}
        title="Add Customer Account"
        subtitle="Create a client organization to group contacts and assign SLA tiers."
        size="md"
        footer={
          <>
            <Button variant="secondary" onClick={() => setCreateAccountOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" form="create-account-form">
              Save Account
            </Button>
          </>
        }
      >
        <form id="create-account-form" onSubmit={handleCreateAccount} className="space-y-4">
          {acctError && (
            <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-700">
              {acctError}
            </div>
          )}
          <Input
            label="Organization Name"
            placeholder="e.g., BrightRetail India"
            value={acctName}
            onChange={(e) => setAcctName(e.target.value)}
            required
          />
          <Select
            label="Account Plan"
            value={acctPlan}
            onChange={(e) => setAcctPlan(e.target.value)}
            options={[
              { value: 'Standard', label: 'Standard' },
              { value: 'Growth', label: 'Growth' },
              { value: 'Enterprise', label: 'Enterprise' },
            ]}
          />
          <Select
            label="SLA Tier"
            value={acctSlaTier}
            onChange={(e) => setAcctSlaTier(e.target.value)}
            options={[
              { value: 'Standard', label: 'Standard SLA' },
              { value: 'Priority', label: 'Priority SLA' },
            ]}
          />
        </form>
      </Drawer>

      {/* Create Customer Modal (Centered Popup, no Temporary Password) */}
      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Create Customer Account"
        description="Customers receive portal access linked to your organization."
        size="md"
        footer={
          <>
            <Button variant="secondary" onClick={() => setCreateOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" form="create-customer-form">
              Create Customer
            </Button>
          </>
        }
      >
        <form id="create-customer-form" onSubmit={handleCreate} className="space-y-4">
          <Input
            label="Full Name"
            placeholder="e.g., Kavita Nair"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />
          <div>
            <Input
              label="Email Address"
              type="email"
              placeholder="kavita@clientorg.in"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
            {email.trim() &&
              users.some((u) => (u.email || '').toLowerCase() === email.trim().toLowerCase()) && (
                <p className="mt-1 text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-2.5 py-1.5">
                  Duplicate email warning: This email address is already registered.
                </p>
              )}
          </div>
          <Input
            label="Organization Name"
            placeholder="e.g., BrightRetail India"
            value={organization}
            onChange={(e) => setOrganization(e.target.value)}
          />
          <Input
            label="Phone Number"
            placeholder="+91 98300 11223"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
          />
          <Input
            label="Status"
            value="Active"
            readOnly
            disabled
            tabIndex={-1}
            className="bg-slate-100 text-slate-600 cursor-not-allowed"
          />
          {error && (
            <p className="text-xs text-rose-600 bg-rose-50 border border-rose-200 px-3 py-2 rounded-lg">
              {error}
            </p>
          )}
        </form>
      </Modal>

      {/* Customer History Drawer */}
      <Drawer
        open={Boolean(selectedCustomer)}
        onClose={() => setSelectedCustomer(null)}
        title={selectedCustomer?.name || 'Customer Profile'}
        subtitle={selectedCustomer?.organization || 'Customer Account'}
        size="lg"
      >
        {selectedCustomer && (
          <div className="space-y-6">
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
              <div className="flex items-center gap-2 text-slate-700">
                <Mail className="w-4 h-4 text-slate-400 shrink-0" />
                <span className="truncate">{selectedCustomer.email}</span>
              </div>
              <div className="flex items-center gap-2 text-slate-700">
                <Phone className="w-4 h-4 text-slate-400 shrink-0" />
                <span>{selectedCustomer.phone || '—'}</span>
              </div>
              <div className="flex items-center gap-2 text-slate-700">
                <Building2 className="w-4 h-4 text-slate-400 shrink-0" />
                <span>{selectedCustomer.organization || 'Individual'}</span>
              </div>
            </div>

            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-ink-900">
                  Ticket History ({selectedTickets.length})
                </h3>
              </div>

              {selectedTickets.length === 0 ? (
                <EmptyState
                  icon={<Ticket className="w-5 h-5" />}
                  title="No tickets raised yet"
                  description="Tickets submitted by or for this customer will appear here."
                />
              ) : (
                <div className="divide-y divide-slate-200 border border-slate-200 rounded-xl bg-white">
                  {selectedTickets.map((t) => (
                    <div key={t.id} className="p-4 space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-xs font-semibold text-brand-600">
                            {t.id}
                          </span>
                          <StatusBadge status={t.status} />
                          <PriorityBadge priority={t.priority} />
                        </div>
                        <span className="text-xs text-slate-400">
                          {formatRelativeTime(t.createdAt)}
                        </span>
                      </div>
                      <p className="text-sm font-medium text-ink-900">{t.title}</p>
                      <p className="text-xs text-slate-500">
                        {t.category} • Source: {t.source}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </Drawer>

      <Drawer
        open={Boolean(editCustomerTarget)}
        onClose={() => setEditCustomerTarget(null)}
        title={`Edit ${editCustomerTarget?.name || 'Customer'}`}
        subtitle="Update customer contact details and portal status."
        size="md"
        footer={
          <>
            <Button variant="secondary" onClick={() => setEditCustomerTarget(null)}>
              Cancel
            </Button>
            <Button type="submit" form="edit-customer-form">
              Save Changes
            </Button>
          </>
        }
      >
        {editCustomerTarget && (
          <form
            id="edit-customer-form"
            onSubmit={(e) => {
              e.preventDefault()
              if (!editCustomerTarget.name.trim() || !editCustomerTarget.email.trim()) return
              updateUser(editCustomerTarget.id, {
                name: editCustomerTarget.name.trim(),
                email: editCustomerTarget.email.trim(),
                phone: editCustomerTarget.phone.trim(),
                organization: editCustomerTarget.organization.trim(),
                status: editCustomerTarget.status,
              })
              setEditCustomerTarget(null)
            }}
            className="space-y-4"
          >
            <Input
              label="Full Name"
              value={editCustomerTarget.name}
              onChange={(e) =>
                setEditCustomerTarget({ ...editCustomerTarget, name: e.target.value })
              }
              required
            />
            <Input
              label="Email Address"
              type="email"
              value={editCustomerTarget.email}
              onChange={(e) =>
                setEditCustomerTarget({ ...editCustomerTarget, email: e.target.value })
              }
              required
            />
            <Input
              label="Organization Name"
              value={editCustomerTarget.organization}
              onChange={(e) =>
                setEditCustomerTarget({ ...editCustomerTarget, organization: e.target.value })
              }
            />
            <Input
              label="Phone Number"
              value={editCustomerTarget.phone}
              onChange={(e) =>
                setEditCustomerTarget({ ...editCustomerTarget, phone: e.target.value })
              }
            />
            <Select
              label="Status"
              value={editCustomerTarget.status}
              onChange={(e) =>
                setEditCustomerTarget({ ...editCustomerTarget, status: e.target.value })
              }
              options={[
                { value: 'active', label: 'Active' },
                { value: 'inactive', label: 'Inactive' },
              ]}
            />
          </form>
        )}
      </Drawer>

      <ConfirmDialog
        open={Boolean(confirmDeleteCustomer)}
        onClose={() => setConfirmDeleteCustomer(null)}
        onConfirm={() => {
          if (confirmDeleteCustomer) {
            deleteUser(confirmDeleteCustomer.id)
            if (selectedCustomer?.id === confirmDeleteCustomer.id) setSelectedCustomer(null)
          }
          setConfirmDeleteCustomer(null)
        }}
        variant="danger"
        title={`Delete ${confirmDeleteCustomer?.name}?`}
        description="Removes this customer account from the portal directory."
        confirmLabel="Delete"
      />
    </div>
  )
}
