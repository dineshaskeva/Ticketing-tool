import { useMemo, useState } from 'react'
import {
  Check,
  Eye,
  EyeOff,
  KeyRound,
  Plus,
  Search,
  ShieldCheck,
  UserCheck,
  UserX,
} from 'lucide-react'
import { Avatar, Badge, Button, Input, Modal, Select } from '@/components/ui'
import { hashPassword } from '@/services/authService'
import { normalizeRole } from '@/utils/domain/permissions'
import { useAuthStore } from '@/store/authStore'
import { usePermissionStore } from '@/store/permissionStore'
import { useTicketStore } from '@/store/ticketStore'
import { useToastStore } from '@/store/toastStore'
import { useUserStore } from '@/store/userStore'
import { cn } from '@/utils/helpers/cn'

const MATRIX_STORAGE_KEY = 'askeva-role-matrix-v1'

const CAPABILITIES = [
  { key: 'tickets.manage', label: 'View, create, assign & manage support tickets' },
  { key: 'tickets.escalate', label: 'Approve & process L1 / L2 escalation requests' },
  { key: 'team.manage', label: 'Manage team members, tiers & availability' },
  { key: 'customers.manage', label: 'View customer directory & edit customer profiles' },
  { key: 'notes.internal', label: 'View & author internal team notes (@mentions)' },
  { key: 'settings.manage', label: 'Configure ticket settings, SLA & business policies' },
  { key: 'subscription.manage', label: 'Manage subscription plan & payment proofs' },
  { key: 'reports.view', label: 'View activity history, reports & SLA analytics' },
]

const MATRIX_ROLES = [
  { key: 'BUSINESS_OWNER', label: 'Business Owner', locked: true },
  { key: 'MANAGER', label: 'Manager', locked: false },
  { key: 'L1_AGENT', label: 'L1 Agent', locked: false },
  { key: 'L2_AGENT', label: 'L2 Agent', locked: false },
  { key: 'CUSTOMER', label: 'Customer', locked: false },
]

const DEFAULT_MATRIX = {
  BUSINESS_OWNER: {
    'tickets.manage': true,
    'tickets.escalate': true,
    'team.manage': true,
    'customers.manage': true,
    'notes.internal': true,
    'settings.manage': true,
    'subscription.manage': true,
    'reports.view': true,
  },
  MANAGER: {
    'tickets.manage': true,
    'tickets.escalate': true,
    'team.manage': true,
    'customers.manage': true,
    'notes.internal': true,
    'settings.manage': true,
    'subscription.manage': false,
    'reports.view': true,
  },
  L1_AGENT: {
    'tickets.manage': true,
    'tickets.escalate': false,
    'team.manage': false,
    'customers.manage': true,
    'notes.internal': true,
    'settings.manage': false,
    'subscription.manage': false,
    'reports.view': false,
  },
  L2_AGENT: {
    'tickets.manage': true,
    'tickets.escalate': false,
    'team.manage': false,
    'customers.manage': false,
    'notes.internal': true,
    'settings.manage': false,
    'subscription.manage': false,
    'reports.view': false,
  },
  CUSTOMER: {
    'tickets.manage': true,
    'tickets.escalate': false,
    'team.manage': false,
    'customers.manage': false,
    'notes.internal': false,
    'settings.manage': false,
    'subscription.manage': false,
    'reports.view': false,
  },
}

function loadMatrix(companyId) {
  try {
    const raw = localStorage.getItem(`${MATRIX_STORAGE_KEY}-${companyId}`)
    if (!raw) return DEFAULT_MATRIX
    return { ...DEFAULT_MATRIX, ...JSON.parse(raw) }
  } catch {
    return DEFAULT_MATRIX
  }
}

export default function UserManagementPage() {
  const currentUser = useAuthStore((s) => s.currentUser)
  const updateCurrentUser = useAuthStore((s) => s.updateCurrentUser)
  const users = useUserStore((s) => s.users)
  const customRoles = useUserStore((s) => s.customRoles) || []
  const createUser = useUserStore((s) => s.createUser)
  const createCustomRole = useUserStore((s) => s.createCustomRole)
  const deleteCustomRole = useUserStore((s) => s.deleteCustomRole)
  const updateUser = useUserStore((s) => s.updateUser)
  const toggleStatus = useUserStore((s) => s.toggleStatus)
  const toggleCompanyPermission = usePermissionStore((s) => s.toggleCompanyPermission)
  const addAuditEntry = useTicketStore((s) => s.addAuditEntry)
  const addToast = useToastStore((s) => s.addToast)

  const companyId = currentUser?.companyId || 'comp-nexora'
  const [activeTab, setActiveTab] = useState('matrix') // 'matrix' | 'credentials'
  const [matrix, setMatrix] = useState(() => loadMatrix(companyId))
  const [search, setSearch] = useState('')
  const [roleFilter, setRoleFilter] = useState('all')

  // Add User Login Modal
  const [addOpen, setAddOpen] = useState(false)
  const [roleModalOpen, setRoleModalOpen] = useState(false)
  const [customRoleName, setCustomRoleName] = useState('')
  const [customRoleScope, setCustomRoleScope] = useState('tenant')
  const [customRolePerms, setCustomRolePerms] = useState({ 'tickets.manage': true })
  const [newName, setNewName] = useState('')
  const [newEmail, setNewEmail] = useState('')
  const [newPhone, setNewPhone] = useState('')
  const [newRole, setNewRole] = useState('L1_AGENT')
  const [newPassword, setNewPassword] = useState('')
  const [newConfirmPassword, setNewConfirmPassword] = useState('')
  const [showNewPwd, setShowNewPwd] = useState(false)
  const [addError, setAddError] = useState('')

  // Edit Credentials Modal
  const [editTarget, setEditTarget] = useState(null)
  const [editEmail, setEditEmail] = useState('')
  const [editPassword, setEditPassword] = useState('')
  const [editConfirmPassword, setEditConfirmPassword] = useState('')
  const [showEditPwd, setShowEditPwd] = useState(false)
  const [editError, setEditError] = useState('')

  const tenantUsers = useMemo(
    () => users.filter((u) => u.companyId === companyId),
    [users, companyId]
  )

  const filteredUsers = useMemo(() => {
    const q = search.trim().toLowerCase()
    return tenantUsers.filter((u) => {
      const r = normalizeRole(u.role, u.tier)
      if (roleFilter !== 'all' && r !== roleFilter) return false
      if (!q) return true
      return (
        (u.name || '').toLowerCase().includes(q) ||
        (u.email || '').toLowerCase().includes(q) ||
        (u.phone || '').toLowerCase().includes(q)
      )
    })
  }, [tenantUsers, search, roleFilter])

  const handleToggleCap = (roleKey, capKey) => {
    if (roleKey === 'BUSINESS_OWNER') return
    const next = {
      ...matrix,
      [roleKey]: {
        ...(matrix[roleKey] || {}),
        [capKey]: !matrix[roleKey]?.[capKey],
      },
    }
    setMatrix(next)
    try {
      localStorage.setItem(`${MATRIX_STORAGE_KEY}-${companyId}`, JSON.stringify(next))
    } catch {
      // ignore
    }
    if (capKey === 'reports.view') {
      toggleCompanyPermission(companyId, 'reports.view')
    }
    addToast({ title: 'Permission updated', message: `${roleKey} capability saved.`, type: 'success' })
  }

  const handleAddUserSubmit = (e) => {
    e.preventDefault()
    setAddError('')
    const emailClean = newEmail.trim().toLowerCase()
    if (!newName.trim() || !emailClean) {
      setAddError('Name and login email are required.')
      return
    }
    if (users.some((u) => (u.email || '').toLowerCase() === emailClean)) {
      setAddError('An account with this email already exists.')
      return
    }
    if (newPassword.length < 6) {
      setAddError('Password must be at least 6 characters.')
      return
    }
    if (newPassword !== newConfirmPassword) {
      setAddError('Password and Confirm Password do not match.')
      return
    }

    const tier = newRole === 'L1_AGENT' ? 'L1' : newRole === 'L2_AGENT' ? 'L2' : null
    const res = createUser(
      {
        name: newName.trim(),
        email: emailClean,
        phone: newPhone.trim(),
        role: newRole,
        tier,
        companyId,
      },
      currentUser
    )
    if (!res?.ok) {
      setAddError(res?.error || 'Could not create user login.')
      return
    }
    updateUser(res.user.id, { passwordHash: hashPassword(newPassword) })
    addAuditEntry({
      companyId,
      actorId: currentUser?.id || 'system',
      actorName: currentUser?.name || 'Business Owner',
      action: 'user_login_created',
      detail: `Created user login for ${newName.trim()} (${emailClean})`,
    })
    setNewName('')
    setNewEmail('')
    setNewPhone('')
    setNewPassword('')
    setNewConfirmPassword('')
    setAddOpen(false)
    setActiveTab('credentials')
  }

  const openEditCredentials = (u) => {
    setEditTarget(u)
    setEditEmail(u.email || '')
    setEditPassword('')
    setEditConfirmPassword('')
    setShowEditPwd(false)
    setEditError('')
  }

  const handleSaveCredentials = (e) => {
    e.preventDefault()
    if (!editTarget) return
    setEditError('')
    const emailClean = editEmail.trim().toLowerCase()
    if (!emailClean || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailClean)) {
      setEditError('Please enter a valid login email.')
      return
    }
    if (users.some((u) => u.id !== editTarget.id && (u.email || '').toLowerCase() === emailClean)) {
      setEditError('Another user already uses this email.')
      return
    }
    if (editPassword) {
      if (editPassword.length < 6) {
        setEditError('New password must be at least 6 characters.')
        return
      }
      if (editPassword !== editConfirmPassword) {
        setEditError('New password and Confirm Password do not match.')
        return
      }
    }

    const patch = {
      email: emailClean,
      ...(editPassword ? { passwordHash: hashPassword(editPassword) } : {}),
    }
    updateUser(editTarget.id, patch)
    if (currentUser?.id === editTarget.id) {
      updateCurrentUser({ email: emailClean })
    }
    addAuditEntry({
      companyId,
      actorId: currentUser?.id || 'system',
      actorName: currentUser?.name || 'Business Owner',
      action: 'credentials_updated',
      detail: `Updated login credentials for ${editTarget.name} (${emailClean})`,
    })
    addToast({
      title: 'Credentials updated',
      message: `${editTarget.name}'s login credentials saved.`,
      type: 'success',
    })
    setEditTarget(null)
  }

  const roleBadge = (u) => {
    const r = normalizeRole(u.role, u.tier)
    if (r === 'BUSINESS_OWNER') return <Badge tone="emerald">Business Owner</Badge>
    if (r === 'MANAGER') return <Badge tone="purple">Manager</Badge>
    if (r === 'L1_AGENT') return <Badge tone="rose">L1 Agent</Badge>
    if (r === 'L2_AGENT') return <Badge tone="sky">L2 Agent</Badge>
    return <Badge tone="slate">Customer</Badge>
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <div className="text-xs text-slate-500 mb-1">
            Business <span className="mx-1.5 text-slate-300">/</span>{' '}
            <span className="text-slate-800 font-medium">Roles & Permissions</span>
          </div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            Roles & Permissions
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Portal capabilities, role permissions matrix, and user login credentials
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button variant="secondary" leftIcon={<ShieldCheck className="w-4 h-4" />} onClick={() => setRoleModalOpen(true)}>
            Custom Roles ({customRoles.filter((r) => r.companyId === companyId).length})
          </Button>
          <Button leftIcon={<Plus className="w-4 h-4" />} onClick={() => setAddOpen(true)}>
            Add User Login
          </Button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-6 border-b border-slate-200">
        <button
          type="button"
          onClick={() => setActiveTab('matrix')}
          className={cn(
            'pb-3 text-sm font-semibold border-b-2 transition-colors cursor-pointer',
            activeTab === 'matrix'
              ? 'border-brand-600 text-brand-700'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          )}
        >
          Permissions Matrix
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('credentials')}
          className={cn(
            'pb-3 text-sm font-semibold border-b-2 transition-colors cursor-pointer',
            activeTab === 'credentials'
              ? 'border-brand-600 text-brand-700'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          )}
        >
          User Login Credentials ({tenantUsers.length})
        </button>
      </div>

      {activeTab === 'matrix' ? (
        <div className="space-y-3">
          <div className="flex items-center gap-2 text-xs text-slate-600">
            <ShieldCheck className="w-4 h-4 text-slate-500" />
            <span>Business Owner access is always locked to prevent lockout.</span>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse min-w-[760px]">
                <thead>
                  <tr className="askeva-table-head text-xs font-semibold text-white">
                    <th className="py-3.5 px-5">Permission Capability</th>
                    {MATRIX_ROLES.map((r) => (
                      <th key={r.key} className="py-3.5 px-4 text-center">
                        {r.label}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {CAPABILITIES.map((cap) => (
                    <tr key={cap.key} className="hover:bg-slate-50/70">
                      <td className="py-3.5 px-5 font-semibold text-slate-900">{cap.label}</td>
                      {MATRIX_ROLES.map((r) => {
                        const checked = Boolean(matrix[r.key]?.[cap.key])
                        return (
                          <td key={r.key} className="py-3.5 px-4 text-center">
                            <button
                              type="button"
                              disabled={r.locked}
                              onClick={() => handleToggleCap(r.key, cap.key)}
                              aria-label={`${r.label} ${cap.label}`}
                              className={cn(
                                'w-5 h-5 rounded inline-flex items-center justify-center border transition-colors',
                                r.locked
                                  ? checked
                                    ? 'bg-slate-200 border-slate-300 text-slate-500 cursor-not-allowed'
                                    : 'bg-white border-slate-200 text-transparent cursor-not-allowed'
                                  : checked
                                  ? 'bg-brand-600 border-brand-600 text-white cursor-pointer hover:bg-brand-700'
                                  : 'bg-white border-slate-300 text-transparent cursor-pointer hover:border-brand-400'
                              )}
                            >
                              <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                            </button>
                          </td>
                        )
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-3.5 flex flex-wrap items-center gap-2.5">
            <div className="relative w-full sm:w-64">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5 pointer-events-none" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search user name, email..."
                className="w-full h-9 pl-8 pr-3 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-brand-500"
              />
            </div>
            <select
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
              className="h-9 px-3 rounded-xl border border-slate-200 text-xs bg-white text-slate-700"
            >
              <option value="all">All Roles</option>
              <option value="BUSINESS_OWNER">Business Owner</option>
              <option value="MANAGER">Manager</option>
              <option value="L1_AGENT">L1 Agent</option>
              <option value="L2_AGENT">L2 Agent</option>
              <option value="CUSTOMER">Customer</option>
            </select>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="askeva-table-head text-xs font-semibold text-white">
                    <th className="py-3.5 px-5">User</th>
                    <th className="py-3.5 px-4">Role / Tier</th>
                    <th className="py-3.5 px-4">Login Email</th>
                    <th className="py-3.5 px-4">Status</th>
                    <th className="py-3.5 px-5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {filteredUsers.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-10 text-center text-slate-500">
                        No users match your filters.
                      </td>
                    </tr>
                  ) : (
                    filteredUsers.map((u) => {
                      const isOwner = normalizeRole(u.role, u.tier) === 'BUSINESS_OWNER'
                      return (
                        <tr key={u.id} className="hover:bg-slate-50/70">
                          <td className="py-3.5 px-5">
                            <div className="flex items-center gap-2.5">
                              <Avatar name={u.name} size="sm" />
                              <div>
                                <div className="font-semibold text-slate-900">{u.name}</div>
                                {u.phone && <div className="text-[11px] text-slate-500">{u.phone}</div>}
                              </div>
                            </div>
                          </td>
                          <td className="py-3.5 px-4">{roleBadge(u)}</td>
                          <td className="py-3.5 px-4 font-mono text-slate-700">{u.email}</td>
                          <td className="py-3.5 px-4">
                            <Badge tone={u.status === 'active' ? 'emerald' : 'slate'} dot>
                              {u.status === 'active' ? 'Active' : 'Inactive'}
                            </Badge>
                          </td>
                          <td className="py-3.5 px-5 text-right whitespace-nowrap">
                            <div className="inline-flex items-center gap-2">
                              <Button
                                variant="secondary"
                                size="sm"
                                leftIcon={<KeyRound className="w-3.5 h-3.5" />}
                                onClick={() => openEditCredentials(u)}
                              >
                                Login Credentials
                              </Button>
                              {!isOwner && u.id !== currentUser?.id && (
                                <Button
                                  variant="secondary"
                                  size="sm"
                                  leftIcon={
                                    u.status === 'active' ? (
                                      <UserX className="w-3.5 h-3.5 text-rose-600" />
                                    ) : (
                                      <UserCheck className="w-3.5 h-3.5 text-emerald-600" />
                                    )
                                  }
                                  onClick={() => toggleStatus(u.id)}
                                >
                                  {u.status === 'active' ? 'Deactivate' : 'Activate'}
                                </Button>
                              )}
                            </div>
                          </td>
                        </tr>
                      )
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Add User Login Modal */}
      <Modal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        title="Add User Login"
        description="Create a new user login with role and password."
        size="md"
      >
        <form onSubmit={handleAddUserSubmit} className="space-y-4">
          {addError && (
            <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700">
              {addError}
            </div>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label="Full Name *"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="e.g., Rahul Verma"
              required
            />
            <Select
              label="Role *"
              value={newRole}
              onChange={(e) => setNewRole(e.target.value)}
              options={[
                { value: 'MANAGER', label: 'Manager' },
                { value: 'L1_AGENT', label: 'L1 Support Agent' },
                { value: 'L2_AGENT', label: 'L2 Support Agent' },
                { value: 'CUSTOMER', label: 'Customer Portal' },
              ]}
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label="Login Email *"
              type="email"
              value={newEmail}
              onChange={(e) => setNewEmail(e.target.value)}
              placeholder="user@company.com"
              required
            />
            <Input
              label="Phone"
              value={newPhone}
              onChange={(e) => setNewPhone(e.target.value)}
              placeholder="+91 98765 43210"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Password *
              </label>
              <div className="relative">
                <input
                  type={showNewPwd ? 'text' : 'password'}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Min 6 characters"
                  className="w-full h-10 px-3 pr-9 rounded-xl border border-slate-200 text-xs"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowNewPwd((v) => !v)}
                  className="absolute right-2.5 top-2.5 text-slate-400 hover:text-slate-700 cursor-pointer"
                >
                  {showNewPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Confirm Password *
              </label>
              <input
                type={showNewPwd ? 'text' : 'password'}
                value={newConfirmPassword}
                onChange={(e) => setNewConfirmPassword(e.target.value)}
                placeholder="Re-enter password"
                className="w-full h-10 px-3 rounded-xl border border-slate-200 text-xs"
                required
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
            <Button variant="secondary" type="button" onClick={() => setAddOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">Create Login</Button>
          </div>
        </form>
      </Modal>

      {/* Edit Credentials Modal (Email & Password Change) */}
      <Modal
        open={Boolean(editTarget)}
        onClose={() => setEditTarget(null)}
        title={`User Login Credentials — ${editTarget?.name || ''}`}
        description="Update login email or set a new password for this user."
        size="sm"
      >
        {editTarget && (
          <form onSubmit={handleSaveCredentials} className="space-y-4">
            {editError && (
              <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700">
                {editError}
              </div>
            )}
            <Input
              label="Login Email *"
              type="email"
              value={editEmail}
              onChange={(e) => setEditEmail(e.target.value)}
              required
            />
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Enter New Password
              </label>
              <div className="relative">
                <input
                  type={showEditPwd ? 'text' : 'password'}
                  value={editPassword}
                  onChange={(e) => setEditPassword(e.target.value)}
                  placeholder="Enter new password (min 6 chars)"
                  className="w-full h-10 px-3 pr-9 rounded-xl border border-slate-200 text-xs"
                />
                <button
                  type="button"
                  onClick={() => setShowEditPwd((v) => !v)}
                  className="absolute right-2.5 top-2.5 text-slate-400 hover:text-slate-700 cursor-pointer"
                >
                  {showEditPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>
            <Input
              label="Confirm Password"
              type={showEditPwd ? 'text' : 'password'}
              value={editConfirmPassword}
              onChange={(e) => setEditConfirmPassword(e.target.value)}
              placeholder="Re-enter new password"
            />
            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
              <Button variant="secondary" type="button" onClick={() => setEditTarget(null)}>
                Cancel
              </Button>
              <Button type="submit">Confirm</Button>
            </div>
          </form>
        )}
      </Modal>

      {/* Custom Roles Modal (Tenant / Branch / Department Scope) */}
      <Modal
        open={roleModalOpen}
        onClose={() => setRoleModalOpen(false)}
        title="Custom Roles & Scoped Permissions"
        size="lg"
      >
        <div className="space-y-5">
          <form
            onSubmit={(e) => {
              e.preventDefault()
              const res = createCustomRole({
                companyId,
                name: customRoleName,
                scope: customRoleScope,
                permissions: customRolePerms,
              })
              if (res?.ok) {
                setCustomRoleName('')
                setCustomRoleScope('tenant')
              }
            }}
            className="p-4 rounded-xl border border-slate-200 bg-slate-50/70 space-y-3"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Input
                label="Custom Role Name *"
                value={customRoleName}
                onChange={(e) => setCustomRoleName(e.target.value)}
                placeholder="e.g., Regional Branch Lead"
                required
              />
              <Select
                label="Permission Scope"
                value={customRoleScope}
                onChange={(e) => setCustomRoleScope(e.target.value)}
                options={[
                  { value: 'tenant', label: 'Tenant-wide Scope' },
                  { value: 'branch', label: 'Branch-level Scope' },
                  { value: 'department', label: 'Department-level Scope' },
                ]}
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {CAPABILITIES.map((cap) => (
                <label key={cap.key} className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(customRolePerms[cap.key])}
                    onChange={() =>
                      setCustomRolePerms((prev) => ({ ...prev, [cap.key]: !prev[cap.key] }))
                    }
                    className="accent-brand-600"
                  />
                  <span>{cap.label}</span>
                </label>
              ))}
            </div>
            <div className="flex justify-end">
              <Button type="submit" size="sm">Create Custom Role</Button>
            </div>
          </form>

          <div className="space-y-2">
            {customRoles.filter((r) => r.companyId === companyId).length === 0 ? (
              <div className="text-xs text-slate-500 text-center py-4">
                No custom roles created yet.
              </div>
            ) : (
              customRoles
                .filter((r) => r.companyId === companyId)
                .map((r) => (
                  <div key={r.id} className="p-3 rounded-xl border border-slate-200 flex items-center justify-between text-xs">
                    <div>
                      <span className="font-bold text-slate-900">{r.name}</span>
                      <Badge tone="sky" className="ml-2">{r.scope} scope</Badge>
                    </div>
                    <Button size="sm" variant="danger" onClick={() => deleteCustomRole(r.id)}>
                      Delete
                    </Button>
                  </div>
                ))
            )}
          </div>
        </div>
      </Modal>
    </div>
  )
}
