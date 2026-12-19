import { useEffect, useMemo, useState } from 'react'
import { Edit2, KeyRound, Plus, Power, ShieldAlert, UserPlus } from 'lucide-react'
import {
  Avatar,
  Badge,
  Button,
  ConfirmDialog,
  DataTable,
  Drawer,
  Input,
  Modal,
  Select,
  Tabs,
  Tooltip,
} from '@/components/ui'
import { usePermission } from '@/hooks/usePermission'
import { useAuthStore } from '@/store/authStore'
import { useTicketStore } from '@/store/ticketStore'
import { useToastStore } from '@/store/toastStore'
import { useUserStore } from '@/store/userStore'
import { formatDate } from '@/utils/formatters'

const TAB_TO_ROLE = {
  managers: 'manager',
  tls: 'tl',
  agents: 'agent',
}

function generateTempPassword() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789!@#'
  let out = ''
  for (let i = 0; i < 10; i++) {
    out += chars[Math.floor(Math.random() * chars.length)]
  }
  return out
}

export default function AdminTeamPage() {
  const currentUser = useAuthStore((s) => s.currentUser)
  const { can } = usePermission()

  const users = useUserStore((s) => s.users)
  const companies = useUserStore((s) => s.companies)
  const createUser = useUserStore((s) => s.createUser)
  const updateUser = useUserStore((s) => s.updateUser)
  const toggleStatus = useUserStore((s) => s.toggleStatus)
  const tickets = useTicketStore((s) => s.tickets)
  const addToast = useToastStore((s) => s.addToast)

  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState(
    can('user.createManager') ? 'managers' : 'agents'
  )
  const [createOpen, setCreateOpen] = useState(false)
  const [highlightedId, setHighlightedId] = useState(null)

  // Create form state
  const [newRole, setNewRole] = useState('agent')
  const [newName, setNewName] = useState('')
  const [newEmail, setNewEmail] = useState('')
  const [newPhone, setNewPhone] = useState('')
  const [tempPassword, setTempPassword] = useState(() => generateTempPassword())
  const [formError, setFormError] = useState('')

  // Edit & Confirm state
  const [editingUser, setEditingUser] = useState(null)
  const [editName, setEditName] = useState('')
  const [editPhone, setEditPhone] = useState('')
  const [confirmUser, setConfirmUser] = useState(null)

  useEffect(() => {
    const timer = setTimeout(() => setLoading(false), 400)
    return () => clearTimeout(timer)
  }, [])

  const company = useMemo(
    () => companies.find((c) => c.id === currentUser?.companyId) || null,
    [companies, currentUser?.companyId]
  )

  const companyUsers = useMemo(
    () => users.filter((u) => u.companyId === currentUser?.companyId),
    [users, currentUser?.companyId]
  )

  const managers = companyUsers.filter((u) => u.role === 'manager')
  const tls = companyUsers.filter((u) => u.role === 'tl')
  const agents = companyUsers.filter((u) => u.role === 'agent')
  const activeAgentsCount = agents.filter((u) => u.status === 'active').length
  const maxAgents = company?.maxAgents || 10
  const atAgentLimit = activeAgentsCount >= maxAgents

  const activeRole = TAB_TO_ROLE[activeTab] || 'agent'
  const displayedUsers =
    activeTab === 'managers' ? managers : activeTab === 'tls' ? tls : agents

  const ticketsHandledCount = (userId) =>
    tickets.filter(
      (t) =>
        t.companyId === currentUser?.companyId &&
        (t.assigneeId === userId || t.createdBy === userId)
    ).length

  const allowedCreateRoles = useMemo(() => {
    const opts = []
    if (can('user.createManager')) opts.push({ value: 'manager', label: 'Manager' })
    if (can('user.createTL')) opts.push({ value: 'tl', label: 'Team Lead' })
    if (can('user.createAgent') && !atAgentLimit) opts.push({ value: 'agent', label: 'Support Agent' })
    return opts
  }, [can, atAgentLimit])

  const canCreateForActiveTab = useMemo(() => {
    if (activeRole === 'manager') return can('user.createManager')
    if (activeRole === 'tl') return can('user.createTL')
    if (activeRole === 'agent') return can('user.createAgent')
    return false
  }, [activeRole, can])

  const openCreateDrawer = () => {
    const preferred =
      allowedCreateRoles.find((r) => r.value === activeRole)?.value ||
      allowedCreateRoles[0]?.value ||
      'agent'
    setNewRole(preferred)
    setNewName('')
    setNewEmail('')
    setNewPhone('')
    setTempPassword(generateTempPassword())
    setFormError('')
    setCreateOpen(true)
  }

  const handleCreateSubmit = (e) => {
    e.preventDefault()
    const res = createUser(
      {
        name: newName,
        email: newEmail,
        phone: newPhone,
        role: newRole,
        companyId: currentUser.companyId,
      },
      currentUser
    )
    if (!res.ok) {
      setFormError(res.error)
      return
    }
    setCreateOpen(false)
    const tabKey = newRole === 'manager' ? 'managers' : newRole === 'tl' ? 'tls' : 'agents'
    setActiveTab(tabKey)
    setHighlightedId(res.user.id)
    setTimeout(() => setHighlightedId(null), 2400)
  }

  const handleSaveEdit = (e) => {
    e.preventDefault()
    if (!editingUser || !editName.trim()) return
    updateUser(editingUser.id, { name: editName.trim(), phone: editPhone.trim() })
    addToast({ title: 'Team member updated', message: editName.trim(), type: 'success' })
    setEditingUser(null)
  }

  const agentPct = Math.min(100, Math.round((activeAgentsCount / maxAgents) * 100))

  return (
    <div className="space-y-6">
      {/* Header + Plan Limit Bar */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-xl font-semibold text-slate-900">Team Directory</h1>
          <p className="text-sm text-slate-600">
            Manage support managers, team leads, and frontline agents for {company?.name || 'your company'}.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center gap-4">
          <div className="min-w-[220px] space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-slate-600">Agent Seat Usage</span>
              <span className="font-semibold text-slate-900">
                {activeAgentsCount} of {maxAgents} agents used
              </span>
            </div>
            <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
              <div
                className={`h-full rounded-full transition-all ${
                  atAgentLimit ? 'bg-rose-500' : 'bg-brand-600'
                }`}
                style={{ width: `${agentPct}%` }}
              />
            </div>
          </div>

          {canCreateForActiveTab && (
            activeRole === 'agent' && atAgentLimit ? (
              <Tooltip content={`Agent limit reached (${activeAgentsCount}/${maxAgents} on ${company?.plan} plan)`}>
                <span>
                  <Button disabled leftIcon={<UserPlus className="w-4 h-4" />}>
                    Create Agent
                  </Button>
                </span>
              </Tooltip>
            ) : (
              <Button leftIcon={<Plus className="w-4 h-4" />} onClick={openCreateDrawer}>
                Create {activeRole === 'manager' ? 'Manager' : activeRole === 'tl' ? 'Team Lead' : 'Agent'}
              </Button>
            )
          )}
        </div>
      </div>

      {/* Tabs + Table */}
      <div className="space-y-4">
        <Tabs
          activeTab={activeTab}
          onChange={setActiveTab}
          tabs={[
            { key: 'managers', label: 'Managers', count: managers.length },
            { key: 'tls', label: 'Team Leads', count: tls.length },
            { key: 'agents', label: 'Agents', count: agents.length },
          ]}
        />

        <DataTable
          loading={loading}
          data={displayedUsers}
          highlightedId={highlightedId}
          searchKeys={['name', 'email', 'phone']}
          searchPlaceholder={`Search ${activeTab}...`}
          emptyTitle={`No ${activeTab} found`}
          emptyDescription="Add team members to start routing and resolving customer tickets."
          columns={[
            {
              key: 'name',
              label: 'Member',
              sortable: true,
              render: (u) => (
                <div className="flex items-center gap-3">
                  <Avatar name={u.name} size="sm" online={u.status === 'active'} />
                  <div>
                    <div className="font-medium text-slate-900">{u.name}</div>
                    <div className="text-xs text-slate-500">{u.phone}</div>
                  </div>
                </div>
              ),
            },
            { key: 'email', label: 'Email', sortable: true },
            {
              key: 'status',
              label: 'Status',
              sortable: true,
              render: (u) => (
                <Badge tone={u.status === 'active' ? 'emerald' : 'slate'} dot>
                  {u.status === 'active' ? 'Active' : 'Inactive'}
                </Badge>
              ),
            },
            {
              key: 'handled',
              label: 'Tickets Handled',
              sortable: true,
              sortValue: (u) => ticketsHandledCount(u.id),
              render: (u) => (
                <span className="font-medium text-slate-900 tabular-nums">
                  {ticketsHandledCount(u.id)}
                </span>
              ),
            },
            {
              key: 'createdAt',
              label: 'Created',
              sortable: true,
              render: (u) => <span className="text-xs text-slate-500">{formatDate(u.createdAt)}</span>,
            },
            {
              key: 'actions',
              label: 'Actions',
              render: (u) => (
                <div className="flex items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
                  <Button
                    size="sm"
                    variant="ghost"
                    leftIcon={<Edit2 className="w-3.5 h-3.5" />}
                    onClick={() => {
                      setEditingUser(u)
                      setEditName(u.name)
                      setEditPhone(u.phone || '')
                    }}
                  >
                    Edit
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    leftIcon={<Power className="w-3.5 h-3.5" />}
                    onClick={() => setConfirmUser(u)}
                    className={u.status === 'active' ? 'text-rose-600 hover:bg-rose-50' : 'text-emerald-600 hover:bg-emerald-50'}
                  >
                    {u.status === 'active' ? 'Deactivate' : 'Activate'}
                  </Button>
                </div>
              ),
            },
          ]}
        />
      </div>

      {/* Create Team Member Drawer */}
      <Drawer
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Add Team Member"
        subtitle={`Create a new account inside ${company?.name || 'your company'}`}
        size="md"
        footer={
          <>
            <Button variant="secondary" onClick={() => setCreateOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" form="create-team-form">
              Create Account
            </Button>
          </>
        }
      >
        <form id="create-team-form" onSubmit={handleCreateSubmit} className="space-y-4">
          <Select
            label="Role"
            value={newRole}
            onChange={(e) => setNewRole(e.target.value)}
            options={allowedCreateRoles}
            required
          />
          <Input
            label="Full Name"
            placeholder="e.g., Siddharth Menon"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            required
          />
          <Input
            label="Work Email"
            type="email"
            placeholder="siddharth@nexoratech.in"
            value={newEmail}
            onChange={(e) => setNewEmail(e.target.value)}
            required
          />
          <Input
            label="Phone Number"
            placeholder="+91 98450 12345"
            value={newPhone}
            onChange={(e) => setNewPhone(e.target.value)}
          />

          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-700 flex items-center gap-1.5">
                <KeyRound className="w-3.5 h-3.5 text-brand-600" />
                Temporary Password
              </span>
              <button
                type="button"
                onClick={() => setTempPassword(generateTempPassword())}
                className="text-xs font-medium text-brand-600 hover:text-brand-700"
              >
                Regenerate
              </button>
            </div>
            <Input
              value={tempPassword}
              onChange={(e) => setTempPassword(e.target.value)}
              className="font-mono text-xs"
            />
            <p className="text-[11px] text-slate-500">
              User will be prompted to set a personal password on first sign-in.
            </p>
          </div>

          {formError && (
            <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-700">
              <ShieldAlert className="w-4 h-4 shrink-0" />
              <span>{formError}</span>
            </div>
          )}
        </form>
      </Drawer>

      {/* Edit Modal */}
      <Modal
        open={Boolean(editingUser)}
        onClose={() => setEditingUser(null)}
        title="Edit Team Member"
        size="sm"
        footer={
          <>
            <Button variant="secondary" onClick={() => setEditingUser(null)}>
              Cancel
            </Button>
            <Button type="submit" form="edit-team-form">
              Save Changes
            </Button>
          </>
        }
      >
        <form id="edit-team-form" onSubmit={handleSaveEdit} className="space-y-4">
          <Input
            label="Full Name"
            value={editName}
            onChange={(e) => setEditName(e.target.value)}
            required
          />
          <Input
            label="Phone Number"
            value={editPhone}
            onChange={(e) => setEditPhone(e.target.value)}
          />
        </form>
      </Modal>

      {/* Activate / Deactivate Confirm */}
      <ConfirmDialog
        open={Boolean(confirmUser)}
        onClose={() => setConfirmUser(null)}
        onConfirm={() => {
          if (confirmUser) toggleStatus(confirmUser.id)
          setConfirmUser(null)
        }}
        variant={confirmUser?.status === 'active' ? 'danger' : 'primary'}
        title={
          confirmUser?.status === 'active'
            ? `Deactivate ${confirmUser?.name}?`
            : `Activate ${confirmUser?.name}?`
        }
        description={
          confirmUser?.status === 'active'
            ? 'They will lose access to the workspace until reactivated.'
            : 'They will immediately regain access to their assigned queues.'
        }
        confirmLabel={confirmUser?.status === 'active' ? 'Deactivate' : 'Activate'}
      />
    </div>
  )
}
