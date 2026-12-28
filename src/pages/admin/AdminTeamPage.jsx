import { useEffect, useMemo, useState } from 'react'
import { Edit2, KeyRound, MoreVertical, Plus, Power, ShieldAlert, Trash2 } from 'lucide-react'
import {
  Avatar,
  Badge,
  Button,
  ConfirmDialog,
  DataTable,
  Drawer,
  Dropdown,
  Input,
  Modal,
  Select,
  Tabs,
} from '@/components/ui'
import { usePermission } from '@/hooks/usePermission'
import { isAgentRole, normalizeRole } from '@/services/permissions'
import { useAuthStore } from '@/store/authStore'
import { useTicketStore } from '@/store/ticketStore'
import { useToastStore } from '@/store/toastStore'
import { useUserStore } from '@/store/userStore'
import { formatDate } from '@/utils/formatters'

const TAB_TO_ROLE = {
  managers: 'MANAGER',
  tls: 'L1_AGENT',
  agents: 'L2_AGENT',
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
  const deleteUser = useUserStore((s) => s.deleteUser)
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
  const [newTier, setNewTier] = useState('L2')
  const [newSkills, setNewSkills] = useState('')
  const [newName, setNewName] = useState('')
  const [newEmail, setNewEmail] = useState('')
  const [newPhone, setNewPhone] = useState('')
  const [tempPassword, setTempPassword] = useState(() => generateTempPassword())
  const [formError, setFormError] = useState('')

  // Edit & Confirm state
  const [editingUser, setEditingUser] = useState(null)
  const [editName, setEditName] = useState('')
  const [editPhone, setEditPhone] = useState('')
  const [editTier, setEditTier] = useState('L2')
  const [editSkills, setEditSkills] = useState('')
  const [confirmUser, setConfirmUser] = useState(null)
  const [confirmDeleteUser, setConfirmDeleteUser] = useState(null)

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

  const managers = companyUsers.filter((u) => normalizeRole(u.role, u.tier) === 'MANAGER')
  const tls = companyUsers.filter((u) => normalizeRole(u.role, u.tier) === 'L1_AGENT')
  const agents = companyUsers.filter((u) => normalizeRole(u.role, u.tier) === 'L2_AGENT')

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
    if (can('user.createManager')) opts.push({ value: 'MANAGER', label: 'Manager' })
    if (can('user.createAgent')) {
      opts.push({ value: 'L1_AGENT', label: 'L1 Support Agent' })
      opts.push({ value: 'L2_AGENT', label: 'L2 Support Agent' })
    }
    return opts
  }, [can])

  const canCreateForActiveTab = useMemo(() => {
    if (activeRole === 'MANAGER') return can('user.createManager')
    if (isAgentRole(activeRole)) return can('user.createAgent')
    return false
  }, [activeRole, can])

  const openCreateDrawer = () => {
    const preferred =
      allowedCreateRoles.find((r) => r.value === activeRole)?.value ||
      allowedCreateRoles[0]?.value ||
      'agent'
    setNewRole(preferred)
    setNewTier('L2')
    setNewSkills('')
    setNewName('')
    setNewEmail('')
    setNewPhone('')
    setTempPassword(generateTempPassword())
    setFormError('')
    setCreateOpen(true)
  }

  const handleCreateSubmit = (e) => {
    e.preventDefault()
    const parsedSkills = newSkills
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
    const res = createUser(
      {
        name: newName,
        email: newEmail,
        phone: newPhone,
        role: newRole,
        tier: newRole === 'agent' ? newTier : null,
        skills: newRole === 'agent' ? parsedSkills : [],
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
    const parsedSkills = editSkills
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
    updateUser(editingUser.id, {
      name: editName.trim(),
      phone: editPhone.trim(),
      ...(editingUser.role === 'agent' ? { tier: editTier, skills: parsedSkills } : {}),
    })
    addToast({ title: 'Team member updated', message: editName.trim(), type: 'success' })
    setEditingUser(null)
  }

  return (
    <div className="space-y-6">
      {/* Header (Business Owner Team & Agents reference) */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <div className="text-xs text-slate-500 mb-1">
            Business <span className="mx-1.5 text-slate-300">/</span>{' '}
            <span className="text-slate-800 font-medium">Agents</span>
          </div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Team &amp; Agents</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Create ticketing agents, manage roles &amp; departments, and monitor workload
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          {canCreateForActiveTab && (
            <Button leftIcon={<Plus className="w-4 h-4" />} onClick={openCreateDrawer}>
              Add {activeRole === 'manager' ? 'Manager' : activeRole === 'tl' ? 'Team Lead' : 'Agent'}
            </Button>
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
            { key: 'tls', label: 'Agents (High Perm)', count: tls.length },
            { key: 'agents', label: 'Support Agents (L1/L2)', count: agents.length },
          ]}
        />

        <DataTable
          loading={loading}
          data={displayedUsers}
          highlightedId={highlightedId}
          searchKeys={['name', 'email', 'phone', 'tier']}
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
                  <Avatar name={u.name} size="sm" online={u.availability === 'online' || u.status === 'active'} />
                  <div>
                    <div className="flex items-center gap-2 font-medium text-slate-900">
                      <span>{u.name}</span>
                      {u.role === 'agent' && (
                        <Badge tone={u.tier === 'L1' ? 'rose' : 'sky'}>
                          {u.tier || 'L2'}
                        </Badge>
                      )}
                    </div>
                    <div className="text-xs text-slate-500">
                      {u.phone}
                      {u.availability && (
                        <span className="ml-2 capitalize text-[11px] font-medium text-slate-600">
                          • {u.availability}
                        </span>
                      )}
                    </div>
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
              label: 'Assigned Tickets',
              sortable: true,
              sortValue: (u) => ticketsHandledCount(u.id),
              render: (u) => (
                <span className="font-medium text-slate-900 tabular-nums text-xs">
                  {ticketsHandledCount(u.id)} tickets
                </span>
              ),
            },
            {
              key: 'utilisation',
              label: 'Utilisation',
              sortable: true,
              sortValue: (u) => ticketsHandledCount(u.id),
              render: (u) => {
                const count = ticketsHandledCount(u.id)
                const pct = Math.min(100, Math.max(count > 0 ? 12 : 0, Math.round((count / 10) * 100)))
                return (
                  <div className="flex items-center gap-2.5 min-w-[130px]">
                    <div className="flex-1 h-2 rounded-full bg-slate-100 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[#28a735]"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <span className="text-xs font-semibold text-slate-600 tabular-nums w-8 text-right">
                      {pct}%
                    </span>
                  </div>
                )
              },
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
                <div className="flex items-center justify-end" onClick={(e) => e.stopPropagation()}>
                  <Dropdown
                    align="right"
                    trigger={
                      <button
                        type="button"
                        aria-label={`Actions for ${u.name}`}
                        title="Actions"
                        className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer"
                      >
                        <MoreVertical className="w-4 h-4" />
                      </button>
                    }
                    items={[
                      {
                        key: 'edit',
                        label: 'Edit Member',
                        icon: <Edit2 className="w-3.5 h-3.5" />,
                        onClick: () => {
                          setEditingUser(u)
                          setEditName(u.name)
                          setEditPhone(u.phone || '')
                          setEditTier(u.tier || 'L2')
                          setEditSkills((u.skills || []).join(', '))
                        },
                      },
                      {
                        key: 'toggle',
                        label: u.status === 'active' ? 'Deactivate' : 'Activate',
                        icon: <Power className="w-3.5 h-3.5" />,
                        onClick: () => setConfirmUser(u),
                      },
                      ...(u.id !== currentUser?.id
                        ? [
                            { divider: true },
                            {
                              key: 'delete',
                              label: 'Delete Member',
                              icon: <Trash2 className="w-3.5 h-3.5" />,
                              danger: true,
                              onClick: () => setConfirmDeleteUser(u),
                            },
                          ]
                        : []),
                    ]}
                  />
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
          {newRole === 'agent' && (
            <>
              <Select
                label="Agent Tier"
                value={newTier}
                onChange={(e) => setNewTier(e.target.value)}
                options={[
                  { value: 'L1', label: 'Agent L1 (Handles High Priority)' },
                  { value: 'L2', label: 'Agent L2 (Handles Medium & Low Priority)' },
                ]}
              />
              <Input
                label="Skills (comma-separated)"
                placeholder="e.g., Auth, Billing, Jira API"
                value={newSkills}
                onChange={(e) => setNewSkills(e.target.value)}
              />
            </>
          )}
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
          {editingUser?.role === 'agent' && (
            <>
              <Select
                label="Agent Tier"
                value={editTier}
                onChange={(e) => setEditTier(e.target.value)}
                options={[
                  { value: 'L1', label: 'Agent L1 (High Priority)' },
                  { value: 'L2', label: 'Agent L2 (Medium / Low Priority)' },
                ]}
              />
              <Input
                label="Skills (comma-separated)"
                value={editSkills}
                onChange={(e) => setEditSkills(e.target.value)}
              />
            </>
          )}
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

      {/* Delete Confirm */}
      <ConfirmDialog
        open={Boolean(confirmDeleteUser)}
        onClose={() => setConfirmDeleteUser(null)}
        onConfirm={() => {
          if (confirmDeleteUser) deleteUser(confirmDeleteUser.id)
          setConfirmDeleteUser(null)
        }}
        variant="danger"
        title={`Delete ${confirmDeleteUser?.name}?`}
        description="This removes the user account permanently from the workspace directory."
        confirmLabel="Delete"
      />
    </div>
  )
}
