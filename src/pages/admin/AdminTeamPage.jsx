import { useEffect, useMemo, useState } from 'react'
import {
  Activity,
  AlertTriangle,
  ArrowRightLeft,
  Check,
  Copy,
  Edit2,
  Eye,
  EyeOff,
  KeyRound,
  MoreVertical,
  Plus,
  Power,
  ShieldAlert,
  ShieldCheck,
  Ticket,
  Trash2,
} from 'lucide-react'
import { TicketDrawer } from '@/components/modals/TicketDrawer'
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
  PriorityBadge,
  Select,
  StatusBadge,
} from '@/components/ui'
import { usePermission } from '@/hooks/usePermission'
import { BASE_PERMISSIONS, isAgentRole, normalizeRole } from '@/utils/domain/permissions'
import { getSlaStatus } from '@/utils/domain/sla'
import { useAuthStore } from '@/store/authStore'
import { useTicketStore } from '@/store/ticketStore'
import { useToastStore } from '@/store/toastStore'
import { useUserStore } from '@/store/userStore'
import { formatDate, formatRelativeTime } from '@/utils/helpers/formatters'

const CAPACITY_LIMIT = 6
const NEAR_CAPACITY_THRESHOLD = 4
const DEPARTMENTS = ['Support', 'Technical', 'Billing', 'Escalations', 'Onboarding']

function getPermissionsForRole(roleKey) {
  return Object.entries(BASE_PERMISSIONS)
    .filter(([, roles]) => roles.includes(roleKey))
    .map(([perm]) => perm)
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
  const assignTicket = useTicketStore((s) => s.assignTicket)
  const addToast = useToastStore((s) => s.addToast)

  const [loading, setLoading] = useState(true)
  const [roleFilter, setRoleFilter] = useState('all')
  const [statusFilter, setStatusFilter] = useState('all')
  const [availabilityFilter, setAvailabilityFilter] = useState('all')
  const [workloadFilter, setWorkloadFilter] = useState('all')
  const [createOpen, setCreateOpen] = useState(false)
  const [highlightedId, setHighlightedId] = useState(null)

  // Quick-view, Assigned Tickets modal, Performance History modal
  const [quickViewUser, setQuickViewUser] = useState(null)
  const [assignedTicketsUser, setAssignedTicketsUser] = useState(null)
  const [perfHistoryUser, setPerfHistoryUser] = useState(null)
  const [activeTicketId, setActiveTicketId] = useState(null)

  // Create form state
  const [newRole, setNewRole] = useState('L2_AGENT')
  const [departmentList, setDepartmentList] = useState(DEPARTMENTS)
  const [newDepartment, setNewDepartment] = useState('Support')
  const [customDepartmentInput, setCustomDepartmentInput] = useState('')
  const [newSkills, setNewSkills] = useState('')
  const [newName, setNewName] = useState('')
  const [newEmail, setNewEmail] = useState('')
  const [newPhone, setNewPhone] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [newConfirmPassword, setNewConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [confirmCreateOpen, setConfirmCreateOpen] = useState(false)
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

  const allTeamMembers = useMemo(
    () =>
      companyUsers.filter((u) => {
        const r = normalizeRole(u.role, u.tier)
        return r === 'MANAGER' || isAgentRole(r)
      }),
    [companyUsers]
  )

  const getWorkloadStats = (userId) => {
    const memberTickets = tickets.filter(
      (t) => t.companyId === currentUser?.companyId && t.assigneeId === userId
    )
    const pending = memberTickets.filter((t) =>
      ['new', 'open', 'pending_customer', 'on_hold', 'reopened'].includes(t.status)
    ).length
    const inProgress = memberTickets.filter((t) => t.status === 'in_progress').length
    const completed = memberTickets.filter((t) => ['resolved', 'closed'].includes(t.status)).length
    const active = pending + inProgress
    const openTickets = memberTickets.filter((t) => !['resolved', 'closed'].includes(t.status))
    const capacityLevel =
      active >= CAPACITY_LIMIT ? 'over' : active >= NEAR_CAPACITY_THRESHOLD ? 'near' : 'normal'
    return { pending, inProgress, completed, active, total: memberTickets.length, openTickets, capacityLevel }
  }

  const capacityAlerts = useMemo(
    () =>
      allTeamMembers
        .map((u) => ({ user: u, stats: getWorkloadStats(u.id) }))
        .filter((item) => item.stats.capacityLevel !== 'normal'),
    [allTeamMembers, tickets, currentUser?.companyId]
  )

  const displayedUsers = useMemo(() => {
    return allTeamMembers.filter((u) => {
      if (roleFilter !== 'all' && normalizeRole(u.role, u.tier) !== roleFilter) return false
      if (statusFilter !== 'all' && u.status !== statusFilter) return false
      if (availabilityFilter !== 'all' && (u.availability || 'online') !== availabilityFilter) return false
      if (workloadFilter !== 'all') {
        const { capacityLevel } = getWorkloadStats(u.id)
        if (workloadFilter === 'available' && capacityLevel !== 'normal') return false
        if (workloadFilter === 'near' && capacityLevel !== 'near') return false
        if (workloadFilter === 'over' && capacityLevel !== 'over') return false
      }
      return true
    })
  }, [allTeamMembers, roleFilter, statusFilter, availabilityFilter, workloadFilter, tickets, currentUser?.companyId])

  const allowedCreateRoles = useMemo(() => {
    const opts = []
    if (can('user.createManager')) opts.push({ value: 'MANAGER', label: 'Manager' })
    if (can('user.createAgent')) {
      opts.push({ value: 'L1_AGENT', label: 'L1 Support Agent' })
      opts.push({ value: 'L2_AGENT', label: 'L2 Support Agent' })
    }
    return opts
  }, [can])

  const canCreateAny = can('user.createManager') || can('user.createAgent')

  // Real-time email & phone validation (Changes 29, 31, 32)
  const trimmedEmail = newEmail.trim().toLowerCase()
  const emailFormatValid = !trimmedEmail || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)
  const duplicateEmailUser = useMemo(
    () => (trimmedEmail ? users.find((u) => u.email.toLowerCase() === trimmedEmail) || null : null),
    [users, trimmedEmail]
  )
  const trimmedPhone = newPhone.trim()
  const phoneValid = !trimmedPhone || /^\+\d{1,4}[\s-]?\d{6,14}$/.test(trimmedPhone)

  const openCreateDrawer = () => {
    const preferred = allowedCreateRoles[0]?.value || 'L2_AGENT'
    setNewRole(preferred)
    setNewDepartment(departmentList[0] || 'Support')
    setCustomDepartmentInput('')
    setNewSkills('')
    setNewName('')
    setNewEmail('')
    setNewPhone('')
    setNewPassword('')
    setNewConfirmPassword('')
    setShowPassword(false)
    setConfirmCreateOpen(false)
    setFormError('')
    setCreateOpen(true)
  }

  const handleAddDepartment = () => {
    const val = customDepartmentInput.trim()
    if (!val) return
    if (!departmentList.some((d) => d.toLowerCase() === val.toLowerCase())) {
      setDepartmentList((prev) => [...prev, val])
    }
    setNewDepartment(val)
    setCustomDepartmentInput('')
  }

  const handleCreateValidateAndConfirm = (e) => {
    e.preventDefault()
    setFormError('')
    if (!newName.trim()) {
      setFormError('Full name is required.')
      return
    }
    if (!trimmedEmail || !emailFormatValid) {
      setFormError('Please enter a valid work email address.')
      return
    }
    if (duplicateEmailUser) {
      setFormError('An account with this work email already exists.')
      return
    }
    if (trimmedPhone && !phoneValid) {
      setFormError('Phone number must include country code (e.g., +91 98450 12345).')
      return
    }
    if (newPassword.length < 6) {
      setFormError('Password must be at least 6 characters.')
      return
    }
    if (newPassword !== newConfirmPassword) {
      setFormError('Password and Confirm Password do not match.')
      return
    }
    setConfirmCreateOpen(true)
  }

  const handleConfirmedCreate = () => {
    const parsedSkills = newSkills
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
    const isAgent = newRole === 'L1_AGENT' || newRole === 'L2_AGENT'
    const res = createUser(
      {
        name: newName,
        email: trimmedEmail,
        phone: trimmedPhone,
        role: newRole,
        tier: newRole === 'L1_AGENT' ? 'L1' : newRole === 'L2_AGENT' ? 'L2' : null,
        skills: isAgent ? parsedSkills : [],
        departments: [newDepartment],
        password: newPassword,
        companyId: currentUser.companyId,
      },
      currentUser
    )
    if (!res.ok) {
      setConfirmCreateOpen(false)
      setFormError(res.error)
      return
    }
    setConfirmCreateOpen(false)
    setCreateOpen(false)
    setRoleFilter('all')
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
    const isEditingAgent = isAgentRole(normalizeRole(editingUser.role, editingUser.tier))
    updateUser(editingUser.id, {
      name: editName.trim(),
      phone: editPhone.trim(),
      ...(isEditingAgent
        ? {
            role: editTier === 'L1' ? 'L1_AGENT' : 'L2_AGENT',
            tier: editTier,
            skills: parsedSkills,
          }
        : {}),
    })
    addToast({ title: 'Team member updated', message: editName.trim(), type: 'success' })
    setEditingUser(null)
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <div className="text-xs text-slate-500 mb-1">
            Business <span className="mx-1.5 text-slate-300">/</span>{' '}
            <span className="text-slate-800 font-medium">Team Management</span>
          </div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Team Management</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Create managers and support agents (L1/L2), manage roles, and monitor workload in one place
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          {canCreateAny && (
            <Button leftIcon={<Plus className="w-4 h-4" />} onClick={openCreateDrawer}>
              Add Team Member
            </Button>
          )}
        </div>
      </div>

      {/* Workload Capacity Alert Banner (Change 21) */}
      {capacityAlerts.length > 0 && (
        <div className="flex items-start gap-3 p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900">
          <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
          <div className="text-xs leading-relaxed">
            <span className="font-semibold">Workload Capacity Alert:</span>{' '}
            {capacityAlerts.map((a) => `${a.user.name} (${a.stats.active}/${CAPACITY_LIMIT} active)`).join(', ')}{' '}
            — consider reassigning tickets or balancing load.
          </div>
        </div>
      )}

      {/* Unified Team Management Table */}
      <div className="space-y-4">
        <DataTable
          loading={loading}
          data={displayedUsers}
          highlightedId={highlightedId}
          onRowClick={(u) => setQuickViewUser(u)}
          getRowTone={(u) => {
            const { capacityLevel } = getWorkloadStats(u.id)
            if (capacityLevel === 'over') return 'danger'
            if (capacityLevel === 'near') return 'warning'
            return null
          }}
          searchKeys={['name', 'email', 'phone', 'tier', 'role']}
          searchPlaceholder="Search team member, email, or phone..."
          emptyTitle="No team members found"
          emptyDescription="Add managers or L1/L2 support agents to start routing and resolving tickets."
          filtersSlot={
            <div className="flex flex-wrap items-center gap-2">
              <select
                aria-label="Filter by role"
                value={roleFilter}
                onChange={(e) => setRoleFilter(e.target.value)}
                className="h-9 px-3 rounded-xl border border-slate-200 bg-white text-xs text-slate-700 focus:outline-none focus:ring-2 focus:ring-brand-500"
              >
                <option value="all">All Roles ({allTeamMembers.length})</option>
                <option value="MANAGER">Managers</option>
                <option value="L1_AGENT">L1 Support Agents</option>
                <option value="L2_AGENT">L2 Support Agents</option>
              </select>
              <select
                aria-label="Filter by status"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="h-9 px-3 rounded-xl border border-slate-200 bg-white text-xs text-slate-700 focus:outline-none focus:ring-2 focus:ring-brand-500"
              >
                <option value="all">All Status</option>
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </select>
              <select
                aria-label="Filter by availability"
                value={availabilityFilter}
                onChange={(e) => setAvailabilityFilter(e.target.value)}
                className="h-9 px-3 rounded-xl border border-slate-200 bg-white text-xs text-slate-700 focus:outline-none focus:ring-2 focus:ring-brand-500"
              >
                <option value="all">All Availability</option>
                <option value="online">Online</option>
                <option value="away">Away</option>
                <option value="offline">Offline</option>
              </select>
              <select
                aria-label="Filter by workload"
                value={workloadFilter}
                onChange={(e) => setWorkloadFilter(e.target.value)}
                className="h-9 px-3 rounded-xl border border-slate-200 bg-white text-xs text-slate-700 focus:outline-none focus:ring-2 focus:ring-brand-500"
              >
                <option value="all">All Workloads</option>
                <option value="available">Within Capacity</option>
                <option value="near">Near Capacity</option>
                <option value="over">Over Capacity</option>
              </select>
            </div>
          }
          columns={[
            {
              key: 'name',
              label: 'Member',
              sortable: true,
              render: (u) => {
                const { capacityLevel } = getWorkloadStats(u.id)
                return (
                  <div className="flex items-center gap-3">
                    <Avatar name={u.name} size="sm" online={u.availability === 'online' || u.status === 'active'} />
                    <div>
                      <div className="font-medium text-slate-900 flex items-center gap-1.5">
                        {u.name}
                        {capacityLevel === 'over' && (
                          <Badge tone="rose">Over Capacity</Badge>
                        )}
                        {capacityLevel === 'near' && (
                          <Badge tone="amber">Near Capacity</Badge>
                        )}
                      </div>
                      <div className="text-xs text-slate-500">
                        {u.phone}
                        {u.departments?.[0] && (
                          <span className="ml-2 text-[11px] font-medium text-slate-600">
                            • {u.departments[0]}
                          </span>
                        )}
                        {u.availability && (
                          <span className="ml-2 capitalize text-[11px] font-medium text-slate-600">
                            • {u.availability}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                )
              },
            },
            {
              key: 'role',
              label: 'Role / Tier',
              sortable: true,
              render: (u) => {
                const r = normalizeRole(u.role, u.tier)
                if (r === 'MANAGER') return <Badge tone="purple">Manager</Badge>
                if (r === 'L1_AGENT') return <Badge tone="rose">L1 Agent</Badge>
                return <Badge tone="sky">L2 Agent</Badge>
              },
            },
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
              sortValue: (u) => getWorkloadStats(u.id).openTickets.length,
              render: (u) => {
                const stats = getWorkloadStats(u.id)
                return (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation()
                      setAssignedTicketsUser(u)
                    }}
                    className="inline-flex items-center gap-1.5 font-semibold text-brand-700 hover:text-brand-800 hover:underline tabular-nums text-xs cursor-pointer"
                  >
                    <Ticket className="w-3.5 h-3.5" />
                    {stats.openTickets.length} open ({stats.total} total)
                  </button>
                )
              },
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
                        key: 'quickview',
                        label: 'Quick View',
                        icon: <Eye className="w-3.5 h-3.5" />,
                        onClick: () => setQuickViewUser(u),
                      },
                      {
                        key: 'perf',
                        label: 'Performance History',
                        icon: <Activity className="w-3.5 h-3.5" />,
                        onClick: () => setPerfHistoryUser(u),
                      },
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

      {/* Create Team Member Drawer (Changes 29-34) */}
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
        <form id="create-team-form" onSubmit={handleCreateValidateAndConfirm} className="space-y-4">
          <Select
            label="Role"
            value={newRole}
            onChange={(e) => setNewRole(e.target.value)}
            options={allowedCreateRoles}
            required
          />

          <div className="space-y-2">
            <Select
              label="Department"
              value={newDepartment}
              onChange={(e) => setNewDepartment(e.target.value)}
              options={departmentList.map((d) => ({ value: d, label: d }))}
            />
            <div className="flex items-center gap-2">
              <input
                type="text"
                placeholder="Add new department..."
                value={customDepartmentInput}
                onChange={(e) => setCustomDepartmentInput(e.target.value)}
                className="flex-1 h-9 px-3 rounded-xl border border-slate-200 bg-white text-xs text-slate-700 focus:outline-none focus:ring-2 focus:ring-brand-500"
              />
              <Button
                type="button"
                size="sm"
                variant="secondary"
                disabled={!customDepartmentInput.trim()}
                onClick={handleAddDepartment}
              >
                Add
              </Button>
            </div>
          </div>

          {(newRole === 'L1_AGENT' || newRole === 'L2_AGENT') && (
            <Input
              label="Skills (comma-separated)"
              placeholder="e.g., Auth, Billing, Jira API"
              value={newSkills}
              onChange={(e) => setNewSkills(e.target.value)}
            />
          )}

          <Input
            label="Full Name"
            placeholder="e.g., Siddharth Menon"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            required
          />

          {/* Work Email + Real-time Validation + Duplicate Warning (Changes 29 & 31) */}
          <div>
            <Input
              label="Work Email"
              type="email"
              placeholder="siddharth@abccompany.in"
              value={newEmail}
              onChange={(e) => setNewEmail(e.target.value)}
              required
            />
            {trimmedEmail && !emailFormatValid && (
              <p className="mt-1 text-xs text-rose-600">
                Invalid email format. Example: name@company.com
              </p>
            )}
            {trimmedEmail && emailFormatValid && duplicateEmailUser && (
              <p className="mt-1 text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-2.5 py-1.5 flex items-center gap-1.5">
                <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                Duplicate email warning: {duplicateEmailUser.name} already uses this email.
              </p>
            )}
            {trimmedEmail && emailFormatValid && !duplicateEmailUser && (
              <p className="mt-1 text-xs text-emerald-700">Email format valid & available.</p>
            )}
          </div>

          {/* Phone Number + Country Code Validation (Change 32) */}
          <div>
            <Input
              label="Phone Number"
              placeholder="+91 98450 12345"
              value={newPhone}
              onChange={(e) => setNewPhone(e.target.value)}
            />
            {trimmedPhone && !phoneValid && (
              <p className="mt-1 text-xs text-rose-600">
                Include country code (e.g., +91 98450 12345).
              </p>
            )}
          </div>

          {/* Password & Confirm Password */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-700">Account Password</span>
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                className="text-xs font-medium text-slate-600 hover:text-slate-900 inline-flex items-center gap-1 cursor-pointer"
              >
                {showPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                {showPassword ? 'Hide' : 'Show'}
              </button>
            </div>
            <Input
              label="Password"
              type={showPassword ? 'text' : 'password'}
              placeholder="Minimum 6 characters"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              required
            />
            <Input
              label="Confirm Password"
              type={showPassword ? 'text' : 'password'}
              placeholder="Re-enter password"
              value={newConfirmPassword}
              onChange={(e) => setNewConfirmPassword(e.target.value)}
              required
            />
          </div>

          {formError && (
            <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-700">
              <ShieldAlert className="w-4 h-4 shrink-0" />
              <span>{formError}</span>
            </div>
          )}
        </form>
      </Drawer>

      {/* Create Account Confirmation Modal (Change 34) */}
      <Modal
        open={confirmCreateOpen}
        onClose={() => setConfirmCreateOpen(false)}
        title="Confirm New Team Member"
        size="sm"
        footer={
          <>
            <Button variant="secondary" onClick={() => setConfirmCreateOpen(false)}>
              Back to Edit
            </Button>
            <Button onClick={handleConfirmedCreate}>
              Confirm & Create Account
            </Button>
          </>
        }
      >
        <div className="space-y-3 text-sm">
          <p className="text-xs text-slate-500">
            Please verify the entered member details before creating the account:
          </p>
          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2 text-xs">
            <div className="flex justify-between"><span className="text-slate-500">Name</span><span className="font-semibold text-slate-900">{newName}</span></div>
            <div className="flex justify-between"><span className="text-slate-500">Role</span><span className="font-semibold text-slate-900">{newRole.replace('_', ' ')}</span></div>
            <div className="flex justify-between"><span className="text-slate-500">Department</span><span className="font-semibold text-slate-900">{newDepartment}</span></div>
            <div className="flex justify-between"><span className="text-slate-500">Work Email</span><span className="font-semibold text-slate-900">{trimmedEmail}</span></div>
            <div className="flex justify-between"><span className="text-slate-500">Phone</span><span className="font-semibold text-slate-900">{trimmedPhone || 'Default'}</span></div>
            {newSkills.trim() && (
              <div className="flex justify-between"><span className="text-slate-500">Skills</span><span className="font-semibold text-slate-900">{newSkills}</span></div>
            )}
          </div>
        </div>
      </Modal>

      {/* Agent Quick-View Panel (Change 22) */}
      <Drawer
        open={Boolean(quickViewUser)}
        onClose={() => setQuickViewUser(null)}
        title={quickViewUser?.name || 'Member Quick View'}
        subtitle={quickViewUser ? `${quickViewUser.email} • ${quickViewUser.phone || ''}` : ''}
        size="md"
      >
        {quickViewUser && (() => {
          const stats = getWorkloadStats(quickViewUser.id)
          const role = normalizeRole(quickViewUser.role, quickViewUser.tier)
          return (
            <div className="space-y-5">
              <div className="flex items-center gap-3 p-4 rounded-xl bg-slate-50 border border-slate-200">
                <Avatar name={quickViewUser.name} size="md" online={quickViewUser.status === 'active'} />
                <div className="flex-1">
                  <div className="font-semibold text-slate-900">{quickViewUser.name}</div>
                  <div className="text-xs text-slate-500">
                    {role} • {quickViewUser.departments?.[0] || 'Support'} • Availability: {quickViewUser.availability || 'online'}
                  </div>
                </div>
                <Badge tone={quickViewUser.status === 'active' ? 'emerald' : 'slate'}>
                  {quickViewUser.status === 'active' ? 'Active' : 'Inactive'}
                </Badge>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div className="p-3 rounded-xl border border-slate-200 bg-white">
                  <div className="text-[11px] text-slate-500">Pending</div>
                  <div className="text-lg font-bold text-amber-600 tabular-nums">{stats.pending}</div>
                </div>
                <div className="p-3 rounded-xl border border-slate-200 bg-white">
                  <div className="text-[11px] text-slate-500">In Progress</div>
                  <div className="text-lg font-bold text-sky-600 tabular-nums">{stats.inProgress}</div>
                </div>
                <div className="p-3 rounded-xl border border-slate-200 bg-white">
                  <div className="text-[11px] text-slate-500">Completed</div>
                  <div className="text-lg font-bold text-emerald-600 tabular-nums">{stats.completed}</div>
                </div>
              </div>

              <div>
                <div className="text-xs font-semibold text-slate-700 mb-2">
                  Open Assigned Tickets ({stats.openTickets.length})
                </div>
                {stats.openTickets.length === 0 ? (
                  <p className="text-xs text-slate-500">No open tickets currently assigned.</p>
                ) : (
                  <div className="space-y-2">
                    {stats.openTickets.slice(0, 6).map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => setActiveTicketId(t.id)}
                        className="w-full text-left p-3 rounded-xl border border-slate-200 hover:border-brand-300 bg-white flex items-center justify-between gap-3 cursor-pointer"
                      >
                        <div className="min-w-0">
                          <div className="text-xs font-semibold text-slate-900 truncate">
                            {t.ticketNumber || t.id} · {t.subject}
                          </div>
                          <div className="text-[11px] text-slate-500">{formatRelativeTime(t.createdAt)}</div>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <PriorityBadge priority={t.priority} />
                          <StatusBadge status={t.status} />
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )
        })()}
      </Drawer>

      {/* Assigned Tickets Modal (Change 24) */}
      <Modal
        open={Boolean(assignedTicketsUser)}
        onClose={() => setAssignedTicketsUser(null)}
        title={assignedTicketsUser ? `Open Tickets — ${assignedTicketsUser.name}` : 'Assigned Tickets'}
        size="lg"
      >
        {assignedTicketsUser && (() => {
          const openList = getWorkloadStats(assignedTicketsUser.id).openTickets
          if (openList.length === 0) {
            return <p className="text-sm text-slate-500 py-4">No open tickets assigned to {assignedTicketsUser.name}.</p>
          }
          return (
            <div className="space-y-2 max-h-[60vh] overflow-y-auto">
              {openList.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => {
                    setAssignedTicketsUser(null)
                    setActiveTicketId(t.id)
                  }}
                  className="w-full text-left p-3 rounded-xl border border-slate-200 hover:border-brand-300 bg-white flex items-center justify-between gap-3 cursor-pointer"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-slate-900 truncate">
                      {t.ticketNumber || t.id} · {t.subject}
                    </div>
                    <div className="text-[11px] text-slate-500">
                      {t.customerName || 'Customer'} • Updated {formatRelativeTime(t.updatedAt || t.createdAt)}
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <PriorityBadge priority={t.priority} />
                    <StatusBadge status={t.status} />
                  </div>
                </button>
              ))}
            </div>
          )
        })()}
      </Modal>

      {/* Agent Performance History Modal (Change 28) */}
      <Modal
        open={Boolean(perfHistoryUser)}
        onClose={() => setPerfHistoryUser(null)}
        title={perfHistoryUser ? `Performance History — ${perfHistoryUser.name}` : 'Performance History'}
        size="lg"
      >
        {perfHistoryUser && (() => {
          const memberTickets = tickets.filter(
            (t) => t.companyId === currentUser?.companyId && t.assigneeId === perfHistoryUser.id
          )
          const resolved = memberTickets.filter((t) => ['resolved', 'closed'].includes(t.status))
          const breached = memberTickets.filter((t) => getSlaStatus(t).riskLevel === 'breached').length
          const compliance = memberTickets.length > 0 ? Math.round(((memberTickets.length - breached) / memberTickets.length) * 100) : 100
          return (
            <div className="space-y-4">
              <div className="grid grid-cols-3 gap-3">
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                  <div className="text-[11px] text-slate-500">Total Handled</div>
                  <div className="text-lg font-bold text-slate-900 tabular-nums">{memberTickets.length}</div>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                  <div className="text-[11px] text-slate-500">Resolved / Closed</div>
                  <div className="text-lg font-bold text-emerald-600 tabular-nums">{resolved.length}</div>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                  <div className="text-[11px] text-slate-500">SLA Compliance</div>
                  <div className="text-lg font-bold text-brand-700 tabular-nums">{compliance}%</div>
                </div>
              </div>
              <div className="space-y-2 max-h-[45vh] overflow-y-auto">
                {memberTickets.length === 0 ? (
                  <p className="text-xs text-slate-500">No ticket-handling history recorded yet.</p>
                ) : (
                  memberTickets.map((t) => (
                    <div
                      key={t.id}
                      className="p-3 rounded-xl border border-slate-200 bg-white flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-slate-900 truncate">
                          {t.ticketNumber || t.id} · {t.subject}
                        </div>
                        <div className="text-[11px] text-slate-500">
                          Created {formatDate(t.createdAt)} {t.resolvedAt ? `• Resolved ${formatDate(t.resolvedAt)}` : ''}
                        </div>
                      </div>
                      <StatusBadge status={t.status} />
                    </div>
                  ))
                )}
              </div>
            </div>
          )
        })()}
      </Modal>

      <TicketDrawer
        open={Boolean(activeTicketId)}
        ticketId={activeTicketId}
        onClose={() => setActiveTicketId(null)}
      />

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
          {editingUser && isAgentRole(normalizeRole(editingUser.role, editingUser.tier)) && (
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
