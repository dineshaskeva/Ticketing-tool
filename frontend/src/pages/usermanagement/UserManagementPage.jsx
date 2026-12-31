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
import { Avatar, Badge, Button, Input, Modal, Select } from '@/components/elements'
import { hashPassword } from '@/services/authService'
import { normalizeRole } from '@/utils/domain/permissions'
import { useDispatch, useSelector } from 'react-redux'
import { updateCurrentUser } from '@/redux/slices/authSlice'
import { toggleCompanyPermission } from '@/redux/slices/permissionsSlice'
import { addAuditEntry } from '@/redux/slices/ticketsSlice'
import { addToast } from '@/redux/slices/toastsSlice'
import {
  createCustomRole,
  createUser,
  deleteCustomRole,
  toggleStatus,
  updateUser,
} from '@/redux/slices/usersSlice'
import { cn } from '@/utils/helpers/cn'
import {
  getDefaultRoleMatrix,
  getMatrixRoles,
  getRoleCapabilities,
} from '@/utils/entities/userUtils'

const MATRIX_STORAGE_KEY = 'askeva-role-matrix-v1'

const CAPABILITIES = getRoleCapabilities()

const MATRIX_ROLES = getMatrixRoles()

const DEFAULT_MATRIX = getDefaultRoleMatrix()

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
  const dispatch = useDispatch()
  const currentUser = useSelector((s) => s.auth.currentUser)
  const users = useSelector((s) => s.users.users)
  const customRoles = useSelector((s) => s.users.customRoles) || []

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
      dispatch(toggleCompanyPermission(companyId, 'reports.view'))
    }
    dispatch(addToast({ title: 'Permission updated', message: `${roleKey} capability saved.`, type: 'success' }))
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
    const res = dispatch(createUser(
      {
        name: newName.trim(),
        email: emailClean,
        phone: newPhone.trim(),
        role: newRole,
        tier,
        companyId,
      },
      currentUser
    ))
    if (!res?.ok) {
      setAddError(res?.error || 'Could not create user login.')
      return
    }
    dispatch(updateUser(res.user.id, { passwordHash: hashPassword(newPassword) }))
    dispatch(addAuditEntry({
      companyId,
      actorId: currentUser?.id || 'system',
      actorName: currentUser?.name || 'Business Owner',
      action: 'user_login_created',
      detail: `Created user login for ${newName.trim()} (${emailClean})`,
    }))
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
    dispatch(updateUser(editTarget.id, patch))
    if (currentUser?.id === editTarget.id) {
      dispatch(updateCurrentUser({ email: emailClean }))
    }
    dispatch(addAuditEntry({
      companyId,
      actorId: currentUser?.id || 'system',
      actorName: currentUser?.name || 'Business Owner',
      action: 'credentials_updated',
      detail: `Updated login credentials for ${editTarget.name} (${emailClean})`,
    }))
    dispatch(addToast({
      title: 'Credentials updated',
      message: `${editTarget.name}'s login credentials saved.`,
      type: 'success',
    }))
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
      <div className="stack-column-gap-4 between page-header">
        <div>
          <div className="text-small text-muted mb-1">
            Business <span className="text-pale dot-separator">/</span>{' '}
            <span className="medium text-title">Roles & Permissions</span>
          </div>
          <h1 className="page-title">
            Roles & Permissions
          </h1>
          <p className="text-body text-muted mt-0-5">
            Portal capabilities, role permissions matrix, and user login credentials
          </p>
        </div>

        <div className="row gap-2">
          <Button variant="secondary" leftIcon={<ShieldCheck className="icon-md" />} onClick={() => setRoleModalOpen(true)}>
            Custom Roles ({customRoles.filter((r) => r.companyId === companyId).length})
          </Button>
          <Button leftIcon={<Plus className="icon-md" />} onClick={() => setAddOpen(true)}>
            Add User Login
          </Button>
        </div>
      </div>

      {/* Tabs */}
      <div className="row border-bottom gap-6">
        <button
          type="button"
          onClick={() => setActiveTab('matrix')}
          className={cn(
            'text-body text-semibold clickable smooth pb-3 user-management-active-tab-button',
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
            'text-body text-semibold clickable smooth pb-3 user-management-active-tab-button',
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
          <div className="row text-small text-secondary gap-2">
            <ShieldCheck className="icon-md text-muted" />
            <span>Business Owner access is always locked to prevent lockout.</span>
          </div>

          <div className="table-card">
            <div className="table-scroll">
              <table className="data-table user-management-permission-capability-table">
                <thead>
                  <tr className="user-management-permission-capability-table-row askeva-table-head">
                    <th className="data-cell-wide">Permission Capability</th>
                    {MATRIX_ROLES.map((r) => (
                      <th key={r.key} className="data-cell text-center">
                        {r.label}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divided-list text-small">
                  {CAPABILITIES.map((cap) => (
                    <tr key={cap.key} className="hover-bg-surface-muted-70">
                      <td className="text-semibold text-strong-2 data-cell-wide">{cap.label}</td>
                      {MATRIX_ROLES.map((r) => {
                        const checked = Boolean(matrix[r.key]?.[cap.key])
                        return (
                          <td key={r.key} className="data-cell text-center">
                            <button
                              type="button"
                              disabled={r.locked}
                              onClick={() => handleToggleCap(r.key, cap.key)}
                              aria-label={`${r.label} ${cap.label}`}
                              className={cn(
                                'inline-row icon-lg smooth justify-center rounded-1 user-management-toggle-cap-button',
                                r.locked
                                  ? checked
                                    ? 'text-muted border-gray-300 bar-neutral user-management-toggle-cap-button-checked'
                                    : 'user-management-toggle-cap-button-not-checked'
                                  : checked
                                  ? 'clickable fill-primary-outlined hover-bg-primary-dark'
                                  : 'user-management-toggle-cap-button-not-checked-2'
                              )}
                            >
                              <Check className="icon-sm user-management-check-icon" />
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
          <div className="row toolbar-box wrap-gap-2-5">
            <div className="relative-full-width search-box-fixed">
              <Search className="icon-sm text-faint pointer-events-none absolute-left-3 top-2-5" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search user name, email..."
                className="input input-sm full-width-pl-8"
              />
            </div>
            <select
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
              className="input input-sm"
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
                    <th className="text-right data-cell-wide">Actions</th>
                  </tr>
                </thead>
                <tbody className="divided-list text-small">
                  {filteredUsers.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="text-center-muted pt-10-pb-10">
                        No users match your filters.
                      </td>
                    </tr>
                  ) : (
                    filteredUsers.map((u) => {
                      const isOwner = normalizeRole(u.role, u.tier) === 'BUSINESS_OWNER'
                      return (
                        <tr key={u.id} className="hover-bg-surface-muted-70">
                          <td className="data-cell-wide">
                            <div className="row gap-2-5">
                              <Avatar name={u.name} size="sm" />
                              <div>
                                <div className="text-semibold text-strong-2">{u.name}</div>
                                {u.phone && <div className="text-11px text-muted">{u.phone}</div>}
                              </div>
                            </div>
                          </td>
                          <td className="data-cell">{roleBadge(u)}</td>
                          <td className="data-cell text-body-2 code-text">{u.email}</td>
                          <td className="data-cell">
                            <Badge tone={u.status === 'active' ? 'emerald' : 'slate'} dot>
                              {u.status === 'active' ? 'Active' : 'Inactive'}
                            </Badge>
                          </td>
                          <td className="text-right nowrap data-cell-wide">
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
                                      <UserX className="icon-sm text-danger-600" />
                                    ) : (
                                      <UserCheck className="icon-sm text-success-600" />
                                    )
                                  }
                                  onClick={() => dispatch(toggleStatus(u.id))}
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
            <div className="text-small p-2-5 bg-danger-50 text-danger-700 rounded-3 user-management-add-error-panel">
              {addError}
            </div>
          )}
          <div className="grid-1 gap-3 form-grid">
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
          <div className="grid-1 gap-3 form-grid">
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
          <div className="grid-1 gap-3 form-grid">
            <div>
              <label className="text-small block text-semibold mb-1-5-body">
                Password *
              </label>
              <div className="anchor">
                <input
                  type={showNewPwd ? 'text' : 'password'}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Min 6 characters"
                  className="input full-width user-management-min-characters-input"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowNewPwd((v) => !v)}
                  className="hover-body text-faint clickable top-2-5 absolute user-management-show-new-pwd-button"
                >
                  {showNewPwd ? <EyeOff className="icon-md" /> : <Eye className="icon-md" />}
                </button>
              </div>
            </div>
            <div>
              <label className="text-small block text-semibold mb-1-5-body">
                Confirm Password *
              </label>
              <input
                type={showNewPwd ? 'text' : 'password'}
                value={newConfirmPassword}
                onChange={(e) => setNewConfirmPassword(e.target.value)}
                placeholder="Re-enter password"
                className="input full-width"
                required
              />
            </div>
          </div>
          <div className="justify-end flex-gap-2 pt-2-border-top-light">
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
              <div className="text-small p-2-5 bg-danger-50 text-danger-700 rounded-3 user-management-add-error-panel">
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
              <label className="text-small block text-semibold mb-1-5-body">
                Enter New Password
              </label>
              <div className="anchor">
                <input
                  type={showEditPwd ? 'text' : 'password'}
                  value={editPassword}
                  onChange={(e) => setEditPassword(e.target.value)}
                  placeholder="Enter new password (min 6 chars)"
                  className="input full-width user-management-min-characters-input"
                />
                <button
                  type="button"
                  onClick={() => setShowEditPwd((v) => !v)}
                  className="hover-body text-faint clickable top-2-5 absolute user-management-show-new-pwd-button"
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
            <div className="justify-end flex-gap-2 pt-2-border-top-light">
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
              const res = dispatch(createCustomRole({
                companyId,
                name: customRoleName,
                scope: customRoleScope,
                permissions: customRolePerms,
              }))
              if (res?.ok) {
                setCustomRoleName('')
                setCustomRoleScope('tenant')
              }
            }}
            className="stack-sm rounded-3-border p-4 bg-surface-muted-70"
          >
            <div className="grid-1 gap-3 form-grid">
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
            <div className="grid-1 gap-2 form-grid-tight">
              {CAPABILITIES.map((cap) => (
                <label key={cap.key} className="row text-small clickable text-body-2 gap-2">
                  <input
                    type="checkbox"
                    checked={Boolean(customRolePerms[cap.key])}
                    onChange={() =>
                      setCustomRolePerms((prev) => ({ ...prev, [cap.key]: !prev[cap.key] }))
                    }
                    className="accent-color-var-primary"
                  />
                  <span>{cap.label}</span>
                </label>
              ))}
            </div>
            <div className="justify-end flex">
              <Button type="submit" size="sm">Create Custom Role</Button>
            </div>
          </form>

          <div className="stack-xs">
            {customRoles.filter((r) => r.companyId === companyId).length === 0 ? (
              <div className="text-center-muted text-small pt-4 pb-4">
                No custom roles created yet.
              </div>
            ) : (
              customRoles
                .filter((r) => r.companyId === companyId)
                .map((r) => (
                  <div key={r.id} className="row text-small rounded-3-border between p-3">
                    <div>
                      <span className="bold text-strong-2">{r.name}</span>
                      <Badge tone="sky" className="user-management-scope-badge">{r.scope} scope</Badge>
                    </div>
                    <Button size="sm" variant="danger" onClick={() => dispatch(deleteCustomRole(r.id))}>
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
