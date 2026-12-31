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
    <div className="stack-xl">
      {/* Header */}
      <div className="page-header">
        <div>
          <div className="stat-label">
            Business <span className="dot-separator">/</span>{' '}
            <span className="text-medium-weight-title">Roles & Permissions</span>
          </div>
          <h1 className="page-title">
            Roles & Permissions
          </h1>
          <p className="page-subtitle">
            Portal capabilities, role permissions matrix, and user login credentials
          </p>
        </div>

        <div className="row">
          <Button variant="secondary" leftIcon={<ShieldCheck className="icon-md" />} onClick={() => setRoleModalOpen(true)}>
            Custom Roles ({customRoles.filter((r) => r.companyId === companyId).length})
          </Button>
          <Button leftIcon={<Plus className="icon-md" />} onClick={() => setAddOpen(true)}>
            Add User Login
          </Button>
        </div>
      </div>

      {/* Tabs */}
      <div className="tab-bar">
        <button
          type="button"
          onClick={() => setActiveTab('matrix')}
          className={cn(
            'user-management-active-tab-button',
            activeTab === 'matrix'
              ? 'tab-current'
              : 'tab-idle'
          )}
        >
          Permissions Matrix
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('credentials')}
          className={cn(
            'user-management-active-tab-button',
            activeTab === 'credentials'
              ? 'tab-current'
              : 'tab-idle'
          )}
        >
          User Login Credentials ({tenantUsers.length})
        </button>
      </div>

      {activeTab === 'matrix' ? (
        <div className="stack-sm">
          <div className="user-management-business-owner-access-row">
            <ShieldCheck className="user-management-shield-check-icon" />
            <span>Business Owner access is always locked to prevent lockout.</span>
          </div>

          <div className="table-card">
            <div className="table-scroll">
              <table className="user-management-permission-capability-table">
                <thead>
                  <tr className="user-management-permission-capability-table-row askeva-table-head">
                    <th className="data-cell-wide">Permission Capability</th>
                    {MATRIX_ROLES.map((r) => (
                      <th key={r.key} className="user-management-label-table-heading">
                        {r.label}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="table-body">
                  {CAPABILITIES.map((cap) => (
                    <tr key={cap.key} className="user-management-label-table-row">
                      <td className="user-management-label-table-cell">{cap.label}</td>
                      {MATRIX_ROLES.map((r) => {
                        const checked = Boolean(matrix[r.key]?.[cap.key])
                        return (
                          <td key={r.key} className="user-management-label-table-heading">
                            <button
                              type="button"
                              disabled={r.locked}
                              onClick={() => handleToggleCap(r.key, cap.key)}
                              aria-label={`${r.label} ${cap.label}`}
                              className={cn(
                                'user-management-toggle-cap-button',
                                r.locked
                                  ? checked
                                    ? 'user-management-toggle-cap-button-checked'
                                    : 'user-management-toggle-cap-button-not-checked'
                                  : checked
                                  ? 'user-management-toggle-cap-button-checked-2'
                                  : 'user-management-toggle-cap-button-not-checked-2'
                              )}
                            >
                              <Check className="user-management-check-icon" />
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
        <div className="stack-md">
          <div className="toolbar-compact">
            <div className="search-box-fixed">
              <Search className="search-icon-small" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search user name, email..."
                className="user-management-search-user-name-input"
              />
            </div>
            <select
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
              className="filter-select"
            >
              <option value="all">All Roles</option>
              <option value="BUSINESS_OWNER">Business Owner</option>
              <option value="MANAGER">Manager</option>
              <option value="L1_AGENT">L1 Agent</option>
              <option value="L2_AGENT">L2 Agent</option>
              <option value="CUSTOMER">Customer</option>
            </select>
          </div>

          <div className="table-card">
            <div className="table-scroll">
              <table className="data-table">
                <thead>
                  <tr className="user-management-permission-capability-table-row askeva-table-head">
                    <th className="data-cell-wide">User</th>
                    <th className="data-cell">Role / Tier</th>
                    <th className="data-cell">Login Email</th>
                    <th className="data-cell">Status</th>
                    <th className="data-cell-wide-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="table-body">
                  {filteredUsers.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="table-empty">
                        No users match your filters.
                      </td>
                    </tr>
                  ) : (
                    filteredUsers.map((u) => {
                      const isOwner = normalizeRole(u.role, u.tier) === 'BUSINESS_OWNER'
                      return (
                        <tr key={u.id} className="user-management-label-table-row">
                          <td className="data-cell-wide">
                            <div className="row-md">
                              <Avatar name={u.name} size="sm" />
                              <div>
                                <div className="text-semibold-strong">{u.name}</div>
                                {u.phone && <div className="text-tiny-muted">{u.phone}</div>}
                              </div>
                            </div>
                          </td>
                          <td className="data-cell">{roleBadge(u)}</td>
                          <td className="user-management-email-table-cell">{u.email}</td>
                          <td className="data-cell">
                            <Badge tone={u.status === 'active' ? 'emerald' : 'slate'} dot>
                              {u.status === 'active' ? 'Active' : 'Inactive'}
                            </Badge>
                          </td>
                          <td className="data-cell-wide-right-nowrap">
                            <div className="inline-row-wide">
                              <Button
                                variant="secondary"
                                size="sm"
                                leftIcon={<KeyRound className="icon-sm" />}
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
                                      <UserX className="user-management-user-x-icon" />
                                    ) : (
                                      <UserCheck className="icon-sm-success" />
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
        <form onSubmit={handleAddUserSubmit} className="stack-md">
          {addError && (
            <div className="user-management-add-error-panel">
              {addError}
            </div>
          )}
          <div className="form-grid">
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
          <div className="form-grid">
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
          <div className="form-grid">
            <div>
              <label className="field-label">
                Password *
              </label>
              <div className="anchor">
                <input
                  type={showNewPwd ? 'text' : 'password'}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Min 6 characters"
                  className="user-management-min-characters-input"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowNewPwd((v) => !v)}
                  className="user-management-show-new-pwd-button"
                >
                  {showNewPwd ? <EyeOff className="icon-md" /> : <Eye className="icon-md" />}
                </button>
              </div>
            </div>
            <div>
              <label className="field-label">
                Confirm Password *
              </label>
              <input
                type={showNewPwd ? 'text' : 'password'}
                value={newConfirmPassword}
                onChange={(e) => setNewConfirmPassword(e.target.value)}
                placeholder="Re-enter password"
                className="user-management-re-enter-password-input"
                required
              />
            </div>
          </div>
          <div className="form-actions-divided">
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
          <form onSubmit={handleSaveCredentials} className="stack-md">
            {editError && (
              <div className="user-management-add-error-panel">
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
              <label className="field-label">
                Enter New Password
              </label>
              <div className="anchor">
                <input
                  type={showEditPwd ? 'text' : 'password'}
                  value={editPassword}
                  onChange={(e) => setEditPassword(e.target.value)}
                  placeholder="Enter new password (min 6 chars)"
                  className="user-management-min-characters-input"
                />
                <button
                  type="button"
                  onClick={() => setShowEditPwd((v) => !v)}
                  className="user-management-show-new-pwd-button"
                >
                  {showEditPwd ? <EyeOff className="icon-md" /> : <Eye className="icon-md" />}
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
            <div className="form-actions-divided">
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
        <div className="stack-lg">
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
            className="user-management-create-custom-role-form"
          >
            <div className="form-grid">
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
            <div className="form-grid-tight">
              {CAPABILITIES.map((cap) => (
                <label key={cap.key} className="checkbox-label">
                  <input
                    type="checkbox"
                    checked={Boolean(customRolePerms[cap.key])}
                    onChange={() =>
                      setCustomRolePerms((prev) => ({ ...prev, [cap.key]: !prev[cap.key] }))
                    }
                    className="user-management-custom-role-perms-input"
                  />
                  <span>{cap.label}</span>
                </label>
              ))}
            </div>
            <div className="align-end">
              <Button type="submit" size="sm">Create Custom Role</Button>
            </div>
          </form>

          <div className="stack-xs">
            {customRoles.filter((r) => r.companyId === companyId).length === 0 ? (
              <div className="user-management-custom-roles-created-text">
                No custom roles created yet.
              </div>
            ) : (
              customRoles
                .filter((r) => r.companyId === companyId)
                .map((r) => (
                  <div key={r.id} className="user-management-name-panel">
                    <div>
                      <span className="text-bold-strong">{r.name}</span>
                      <Badge tone="sky" className="user-management-scope-badge">{r.scope} scope</Badge>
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
