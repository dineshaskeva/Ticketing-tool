import { useEffect, useMemo, useState } from 'react'
import { KeyRound, Plus, Power } from 'lucide-react'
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
import { useAuthStore } from '@/store/authStore'
import { useUserStore } from '@/store/userStore'
import { formatDate } from '@/utils/formatters'

function genPass() {
  return `Adm#${Math.floor(10000 + Math.random() * 89999)}`
}

export default function ManageAdminsPage() {
  const currentUser = useAuthStore((s) => s.currentUser)
  const users = useUserStore((s) => s.users)
  const companies = useUserStore((s) => s.companies)
  const createUser = useUserStore((s) => s.createUser)
  const toggleStatus = useUserStore((s) => s.toggleStatus)

  const [loading, setLoading] = useState(true)
  const [createOpen, setCreateOpen] = useState(false)
  const [confirmAdmin, setConfirmAdmin] = useState(null)

  const [companyId, setCompanyId] = useState(companies[0]?.id || '')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [tempPass, setTempPass] = useState(() => genPass())
  const [error, setError] = useState('')

  useEffect(() => {
    const timer = setTimeout(() => setLoading(false), 400)
    return () => clearTimeout(timer)
  }, [])

  const admins = useMemo(() => users.filter((u) => u.role === 'admin'), [users])
  const getCompanyName = (cId) =>
    companies.find((c) => c.id === cId)?.name || 'Unknown Company'

  const handleCreate = (e) => {
    e.preventDefault()
    // Strictly role: 'admin' — Superadmin creation is never exposed in UI
    const res = createUser(
      { name, email, phone, role: 'admin', companyId },
      currentUser
    )
    if (!res.ok) {
      setError(res.error)
      return
    }
    setCreateOpen(false)
    setName('')
    setEmail('')
    setPhone('')
    setError('')
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold text-slate-900">Manage Company Admins</h1>
          <p className="text-sm text-slate-600 mt-0.5">
            Provision and manage tenant administrator accounts across all client companies.
          </p>
        </div>
        <Button
          leftIcon={<Plus className="w-4 h-4" />}
          onClick={() => {
            setTempPass(genPass())
            setError('')
            setCreateOpen(true)
          }}
        >
          Create Admin
        </Button>
      </div>

      <DataTable
        loading={loading}
        data={admins}
        searchKeys={['name', 'email']}
        searchPlaceholder="Search admins..."
        columns={[
          {
            key: 'name',
            label: 'Admin',
            sortable: true,
            render: (a) => (
              <div className="flex items-center gap-3">
                <Avatar name={a.name} size="sm" online={a.status === 'active'} />
                <div>
                  <div className="font-medium text-slate-900">{a.name}</div>
                  <div className="text-xs text-slate-500">{a.phone}</div>
                </div>
              </div>
            ),
          },
          { key: 'email', label: 'Email', sortable: true },
          {
            key: 'companyId',
            label: 'Company',
            sortable: true,
            render: (a) => <Badge tone="indigo">{getCompanyName(a.companyId)}</Badge>,
          },
          {
            key: 'status',
            label: 'Status',
            render: (a) => (
              <Badge tone={a.status === 'active' ? 'emerald' : 'slate'} dot>
                {a.status === 'active' ? 'Active' : 'Inactive'}
              </Badge>
            ),
          },
          {
            key: 'createdAt',
            label: 'Created',
            sortable: true,
            render: (a) => <span className="text-xs text-slate-500">{formatDate(a.createdAt)}</span>,
          },
          {
            key: 'actions',
            label: 'Actions',
            render: (a) => (
              <Button
                size="sm"
                variant="ghost"
                leftIcon={<Power className="w-3.5 h-3.5" />}
                onClick={() => setConfirmAdmin(a)}
                className={a.status === 'active' ? 'text-rose-600' : 'text-emerald-600'}
              >
                {a.status === 'active' ? 'Deactivate' : 'Activate'}
              </Button>
            ),
          },
        ]}
      />

      {/* Create Admin Drawer (never offers Superadmin role) */}
      <Drawer
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Create Company Admin"
        subtitle="Assign a new Company Admin to manage an onboarded tenant."
        size="md"
        footer={
          <>
            <Button variant="secondary" onClick={() => setCreateOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" form="create-admin-form">
              Create Admin
            </Button>
          </>
        }
      >
        <form id="create-admin-form" onSubmit={handleCreate} className="space-y-4">
          <Select
            label="Assign Company"
            value={companyId}
            onChange={(e) => setCompanyId(e.target.value)}
            options={companies.map((c) => ({ value: c.id, label: `${c.name} (${c.plan})` }))}
            required
          />
          <Input
            label="Full Name"
            placeholder="e.g., Arjun Kapoor"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />
          <Input
            label="Email Address"
            type="email"
            placeholder="admin@company.in"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
          <Input
            label="Phone"
            placeholder="+91 98200 11223"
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
                onClick={() => setTempPass(genPass())}
                className="text-brand-600 hover:text-brand-700"
              >
                Regenerate
              </button>
            </div>
            <Input value={tempPass} readOnly className="font-mono text-xs" />
          </div>
          {error && (
            <p className="text-xs text-rose-600 bg-rose-50 border border-rose-200 px-3 py-2 rounded-lg">
              {error}
            </p>
          )}
        </form>
      </Drawer>

      <ConfirmDialog
        open={Boolean(confirmAdmin)}
        onClose={() => setConfirmAdmin(null)}
        onConfirm={() => {
          if (confirmAdmin) toggleStatus(confirmAdmin.id)
          setConfirmAdmin(null)
        }}
        variant={confirmAdmin?.status === 'active' ? 'danger' : 'primary'}
        title={
          confirmAdmin?.status === 'active'
            ? `Deactivate ${confirmAdmin?.name}?`
            : `Activate ${confirmAdmin?.name}?`
        }
        description="Updates administrative portal access for this tenant."
        confirmLabel={confirmAdmin?.status === 'active' ? 'Deactivate' : 'Activate'}
      />
    </div>
  )
}
