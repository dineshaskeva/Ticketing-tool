import { useMemo, useState } from 'react'
import { Check, KeyRound, Plus, Search, ShieldCheck, UserCheck, UserX } from 'lucide-react'
import { Avatar, Badge, Button, Checkbox, Input, Select, Table } from '@/components/elements'
import { hashPassword } from '@/services/authService'
import { normalizeRole } from '@/utils/domain/permissions'
import { useDispatch, useSelector } from 'react-redux'
import { updateCurrentUser } from '@/redux/slices/authSlice'
import { toggleCompanyPermission } from '@/redux/slices/permissionsSlice'
import { addAuditEntry } from '@/redux/slices/ticketsSlice'
import { addToast } from '@/redux/slices/toastsSlice'
import { createUser, toggleStatus, updateUser } from '@/redux/slices/usersSlice'
import { safeRead, safeWrite, STORAGE_KEYS } from '@/store/storageService'
import { cn } from '@/utils/helpers/cn'
import {
  getDefaultRoleMatrix,
  getMatrixRoles,
  getRoleCapabilities,
} from '@/utils/entities/userUtils'
import { AddUserLoginModal } from '@/components/modals/usermanagement/AddUserLoginModal'
import { UserCredentialsModal } from '@/components/modals/usermanagement/UserCredentialsModal'
import { CustomRolesModal } from '@/components/modals/usermanagement/CustomRolesModal'

const matrixKey = (companyId) => `${STORAGE_KEYS.ROLE_MATRIX}-${companyId}`

const CAPABILITIES = getRoleCapabilities()

const MATRIX_ROLES = getMatrixRoles()

const DEFAULT_MATRIX = getDefaultRoleMatrix()

const loadMatrix = (companyId) => ({ ...DEFAULT_MATRIX, ...safeRead(matrixKey(companyId), {}) })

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
    safeWrite(matrixKey(companyId), next)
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
          <Button
            variant="secondary"
            leftIcon={<ShieldCheck className="icon-md" />}
            onClick={() => setRoleModalOpen(true)}
          >
            Custom Roles ({customRoles.filter((r) => r.companyId === companyId).length})
          </Button>
          <Button leftIcon={<Plus className="icon-md" />} onClick={() => setAddOpen(true)}>
            Add User Login
          </Button>
        </div>
      </div>

      {/* Tabs */}
      <div className="row border-bottom gap-6">
        <Button
          variant="plain"
          onClick={() => setActiveTab('matrix')}
          className={cn(
            'text-body text-semibold clickable smooth pb-3 user-management-active-tab-button',
            activeTab === 'matrix'
              ? 'tab-current'
              : 'tab-idle'
          )}
        >
          Permissions Matrix
        </Button>
        <Button
          variant="plain"
          onClick={() => setActiveTab('credentials')}
          className={cn(
            'text-body text-semibold clickable smooth pb-3 user-management-active-tab-button',
            activeTab === 'credentials'
              ? 'tab-current'
              : 'tab-idle'
          )}
        >
          User Login Credentials ({tenantUsers.length})
        </Button>
      </div>

      {activeTab === 'matrix' ? (
        <div className="stack-sm">
          <div className="row text-small text-secondary gap-2">
            <ShieldCheck className="icon-md text-muted" />
            <span>Business Owner access is always locked to prevent lockout.</span>
          </div>

          <div className="table-card">
            <div className="table-scroll">
              <Table
                columns={[
                  {
                    key: 'label',
                    label: 'Permission Capability',
                    headerClassName: 'data-cell-wide',
                    className: 'text-semibold text-strong-2 data-cell-wide',
                  },
                  ...MATRIX_ROLES.map((r) => ({
                    key: r.key,
                    label: r.label,
                    headerClassName: 'data-cell text-center',
                    className: 'data-cell text-center',
                    render: (cap) => (
                      <Checkbox
                        aria-label={`${r.label} ${cap.label}`}
                        disabled={r.locked}
                        checked={Boolean(matrix[r.key]?.[cap.key])}
                        onChange={() => handleToggleCap(r.key, cap.key)}
                      />
                    ),
                  })),
                ]}
                data={CAPABILITIES}
                rowKey="key"
                headerRowClassName="user-management-permission-capability-table-row askeva-table-head"
                className="text-small user-management-permission-capability-table"
              />
            </div>
          </div>
        </div>
      ) : (
        <div className="stack-md">
          <div className="row toolbar-box wrap-gap-2-5">
            <div className="relative-full-width search-box-fixed">
              <Search className="icon-sm text-faint pointer-events-none absolute-left-3 top-2-5" />
              <Input
                bare
                size="small"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search user name, email..."
                className="full-width-pl-8"
              />
            </div>
            <Select
              bare
              size="small"
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
            >
              <option value="all">All Roles</option>
              <option value="BUSINESS_OWNER">Business Owner</option>
              <option value="MANAGER">Manager</option>
              <option value="L1_AGENT">L1 Agent</option>
              <option value="L2_AGENT">L2 Agent</option>
              <option value="CUSTOMER">Customer</option>
            </Select>
          </div>

          <div className="table-card">
            <div className="table-scroll">
              <Table
                columns={[
                  {
                    key: 'user',
                    label: 'User',
                    headerClassName: 'data-cell-wide',
                    className: 'data-cell-wide',
                    render: (u) => (
                      <div className="row gap-2-5">
                        <Avatar name={u.name} size="sm" />
                        <div>
                          <div className="text-semibold text-strong-2">{u.name}</div>
                          {u.phone && <div className="text-11px text-muted">{u.phone}</div>}
                        </div>
                      </div>
                    ),
                  },
                  {
                    key: 'role_tier',
                    label: 'Role / Tier',
                    headerClassName: 'data-cell',
                    className: 'data-cell',
                    render: (u) => roleBadge(u),
                  },
                  {
                    key: 'login_email',
                    label: 'Login Email',
                    headerClassName: 'data-cell',
                    className: 'data-cell text-body-2 code-text',
                    render: (u) => u.email,
                  },
                  {
                    key: 'status',
                    label: 'Status',
                    headerClassName: 'data-cell',
                    className: 'data-cell',
                    render: (u) => (
                      <Badge tone={u.status === 'active' ? 'emerald' : 'slate'} dot>
                        {u.status === 'active' ? 'Active' : 'Inactive'}
                      </Badge>
                    ),
                  },
                  {
                    key: 'actions',
                    label: 'Actions',
                    headerClassName: 'text-right data-cell-wide',
                    className: 'text-right nowrap data-cell-wide',
                    render: (u) => {
                      const isOwner = normalizeRole(u.role, u.tier) === 'BUSINESS_OWNER'
                      return (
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
                      )
                    },
                  },
                ]}
                data={filteredUsers}
                rowKey="id"
                emptyText="No users match your filters."
                headerRowClassName="user-management-permission-capability-table-row askeva-table-head"
                className="text-small"
              />
            </div>
          </div>
        </div>
      )}

      {/* Add User Login Modal */}
      <AddUserLoginModal
        addOpen={addOpen}
        setAddOpen={setAddOpen}
        newName={newName}
        setNewName={setNewName}
        newEmail={newEmail}
        setNewEmail={setNewEmail}
        newPhone={newPhone}
        setNewPhone={setNewPhone}
        newRole={newRole}
        setNewRole={setNewRole}
        newPassword={newPassword}
        setNewPassword={setNewPassword}
        newConfirmPassword={newConfirmPassword}
        setNewConfirmPassword={setNewConfirmPassword}
        showNewPwd={showNewPwd}
        setShowNewPwd={setShowNewPwd}
        addError={addError}
        handleAddUserSubmit={handleAddUserSubmit}
      />

      {/* Edit Credentials Modal (Email & Password Change) */}
      <UserCredentialsModal
        editTarget={editTarget}
        setEditTarget={setEditTarget}
        editEmail={editEmail}
        setEditEmail={setEditEmail}
        editPassword={editPassword}
        setEditPassword={setEditPassword}
        editConfirmPassword={editConfirmPassword}
        setEditConfirmPassword={setEditConfirmPassword}
        showEditPwd={showEditPwd}
        setShowEditPwd={setShowEditPwd}
        editError={editError}
        handleSaveCredentials={handleSaveCredentials}
      />

      {/* Custom Roles Modal (Tenant / Branch / Department Scope) */}
      <CustomRolesModal
        dispatch={dispatch}
        customRoles={customRoles}
        companyId={companyId}
        roleModalOpen={roleModalOpen}
        setRoleModalOpen={setRoleModalOpen}
        customRoleName={customRoleName}
        setCustomRoleName={setCustomRoleName}
        customRoleScope={customRoleScope}
        setCustomRoleScope={setCustomRoleScope}
        customRolePerms={customRolePerms}
        setCustomRolePerms={setCustomRolePerms}
      />
    </div>
  )
}
