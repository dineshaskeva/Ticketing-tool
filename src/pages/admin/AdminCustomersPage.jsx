import { useEffect, useMemo, useState } from 'react'
import { Building2, KeyRound, Mail, Phone, Plus, Ticket } from 'lucide-react'
import {
  Avatar,
  Badge,
  Button,
  DataTable,
  Drawer,
  EmptyState,
  Input,
  PriorityBadge,
  RequirePermission,
  StatusBadge,
} from '@/components/ui'
import { useAuthStore } from '@/store/authStore'
import { useTicketStore } from '@/store/ticketStore'
import { useUserStore } from '@/store/userStore'
import { formatDate, formatRelativeTime } from '@/utils/formatters'

function generateTempPassword() {
  return `AskEva#${Math.floor(1000 + Math.random() * 9000)}`
}

export default function AdminCustomersPage() {
  const currentUser = useAuthStore((s) => s.currentUser)
  const users = useUserStore((s) => s.users)
  const createUser = useUserStore((s) => s.createUser)
  const tickets = useTicketStore((s) => s.tickets)

  const [loading, setLoading] = useState(true)
  const [createOpen, setCreateOpen] = useState(false)
  const [selectedCustomer, setSelectedCustomer] = useState(null)
  const [highlightedId, setHighlightedId] = useState(null)

  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [organization, setOrganization] = useState('')
  const [phone, setPhone] = useState('')
  const [tempPassword, setTempPassword] = useState(() => generateTempPassword())
  const [error, setError] = useState('')

  useEffect(() => {
    const timer = setTimeout(() => setLoading(false), 400)
    return () => clearTimeout(timer)
  }, [])

  const customers = useMemo(
    () =>
      users.filter(
        (u) => u.companyId === currentUser?.companyId && u.role === 'customer'
      ),
    [users, currentUser?.companyId]
  )

  const getCustomerTickets = (customerId) =>
    tickets.filter(
      (t) => t.companyId === currentUser?.companyId && t.customerId === customerId
    )

  const handleCreate = (e) => {
    e.preventDefault()
    const res = createUser(
      {
        name,
        email,
        phone,
        organization,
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
          <h1 className="text-xl font-semibold text-ink-900">Customers</h1>
          <p className="text-sm text-slate-600 mt-0.5">
            Client accounts provisioned by your staff. Click any customer to inspect their ticket history.
          </p>
        </div>

        <RequirePermission permission="user.createCustomer">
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
        </RequirePermission>
      </div>

      <DataTable
        loading={loading}
        data={customers}
        highlightedId={highlightedId}
        searchKeys={['name', 'email', 'organization', 'phone']}
        searchPlaceholder="Search customers by name, org, or email..."
        onRowClick={(c) => setSelectedCustomer(c)}
        emptyTitle="No customers added yet"
        emptyDescription="Create a customer account so they can raise and track support tickets."
        columns={[
          {
            key: 'name',
            label: 'Customer',
            sortable: true,
            render: (c) => (
              <div className="flex items-center gap-3">
                <Avatar name={c.name} size="sm" />
                <div>
                  <div className="font-medium text-ink-900">{c.name}</div>
                  <div className="text-xs text-slate-500">{c.organization || 'Individual'}</div>
                </div>
              </div>
            ),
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
        ]}
      />

      {/* Create Customer Drawer */}
      <Drawer
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Create Customer Account"
        subtitle="Customers cannot self-register and receive portal credentials from staff."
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
          <Input
            label="Email Address"
            type="email"
            placeholder="kavita@clientorg.in"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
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
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
            <div className="flex items-center justify-between text-xs font-medium text-slate-700">
              <span className="flex items-center gap-1.5">
                <KeyRound className="w-3.5 h-3.5 text-brand-600" /> Temporary Password
              </span>
              <button
                type="button"
                onClick={() => setTempPassword(generateTempPassword())}
                className="text-brand-600 hover:text-brand-700"
              >
                Regenerate
              </button>
            </div>
            <Input value={tempPassword} readOnly className="font-mono text-xs" />
          </div>
          {error && (
            <p className="text-xs text-rose-600 bg-rose-50 border border-rose-200 px-3 py-2 rounded-lg">
              {error}
            </p>
          )}
        </form>
      </Drawer>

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
    </div>
  )
}
