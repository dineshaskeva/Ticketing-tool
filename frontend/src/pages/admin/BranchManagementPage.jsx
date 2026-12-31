import { useMemo, useState } from 'react'
import { Building2, CheckCircle2, Edit3, MapPin, Plus, Power, Shield, Star, Users } from 'lucide-react'
import { Badge, Button, Checkbox, Input, Modal } from '@/components/ui'
import { normalizeRole } from '@/utils/domain/permissions'
import { useAuthStore } from '@/store/authStore'
import { useFinanceStore } from '@/store/financeStore'
import { useTicketStore } from '@/store/ticketStore'
import { useUserStore } from '@/store/userStore'

export default function BranchManagementPage() {
  const currentUser = useAuthStore((s) => s.currentUser)
  const companyId = currentUser?.companyId

  const branches = useUserStore((s) => s.branches) || []
  const users = useUserStore((s) => s.users) || []
  const createBranch = useUserStore((s) => s.createBranch)
  const updateBranch = useUserStore((s) => s.updateBranch)
  const toggleBranchStatus = useUserStore((s) => s.toggleBranchStatus)
  const assignUserScope = useUserStore((s) => s.assignUserScope)

  const tickets = useTicketStore((s) => s.tickets) || []
  const getTicketSettings = useFinanceStore((s) => s.getTicketSettings)
  const updateTenantSettingsGroup = useFinanceStore((s) => s.updateTenantSettingsGroup)

  const [newDeptName, setNewDeptName] = useState('')

  const companyBranches = useMemo(
    () => branches.filter((b) => b.companyId === companyId),
    [branches, companyId]
  )
  const companyUsers = useMemo(
    () => users.filter((u) => u.companyId === companyId),
    [users, companyId]
  )
  const managers = useMemo(
    () => companyUsers.filter((u) => normalizeRole(u.role, u.tier) === 'MANAGER' && u.status === 'active'),
    [companyUsers]
  )
  const agents = useMemo(
    () =>
      companyUsers.filter((u) => {
        const r = normalizeRole(u.role, u.tier)
        return (r === 'L1_AGENT' || r === 'L2_AGENT') && u.status === 'active'
      }),
    [companyUsers]
  )
  const companyDepts = useMemo(() => {
    const cfg = getTicketSettings(companyId)
    return cfg?.departments || ['Bug', 'Query', 'Feature Request', 'Billing']
  }, [getTicketSettings, companyId])

  const [modalOpen, setModalOpen] = useState(false)
  const [editingBranch, setEditingBranch] = useState(null)
  const [formError, setFormError] = useState('')
  const [name, setName] = useState('')
  const [code, setCode] = useState('')
  const [city, setCity] = useState('')
  const [address, setAddress] = useState('')
  const [managerIds, setManagerIds] = useState([])
  const [departments, setDepartments] = useState([])
  const [isDefault, setIsDefault] = useState(false)

  const [staffBranch, setStaffBranch] = useState(null)
  const [selectedAgentIds, setSelectedAgentIds] = useState([])

  const openCreate = () => {
    setEditingBranch(null)
    setFormError('')
    setName('')
    setCode('')
    setCity('')
    setAddress('')
    setManagerIds([])
    setDepartments([...companyDepts])
    setIsDefault(companyBranches.length === 0)
    setModalOpen(true)
  }

  const openEdit = (b) => {
    setEditingBranch(b)
    setFormError('')
    setName(b.name || '')
    setCode(b.code || '')
    setCity(b.city || '')
    setAddress(b.address || '')
    setManagerIds(b.managerIds || [])
    setDepartments(b.departments || [])
    setIsDefault(Boolean(b.isDefault))
    setModalOpen(true)
  }

  const handleSave = (e) => {
    e.preventDefault()
    setFormError('')
    if (!name.trim()) {
      setFormError('Branch name is required.')
      return
    }
    if (editingBranch) {
      updateBranch(editingBranch.id, {
        name: name.trim(),
        code: code.trim(),
        city: city.trim(),
        address: address.trim(),
        managerIds,
        departments,
        isDefault,
      })
      setModalOpen(false)
    } else {
      const res = createBranch({
        companyId,
        name,
        code,
        city,
        address,
        managerIds,
        departments,
        isDefault,
      })
      if (!res.ok) {
        setFormError(res.error)
        return
      }
      setModalOpen(false)
    }
  }

  const openStaffMapping = (b) => {
    setStaffBranch(b)
    const mapped = agents
      .filter((a) => Array.isArray(a.branchIds) && a.branchIds.includes(b.id))
      .map((a) => a.id)
    setSelectedAgentIds(mapped)
  }

  const saveStaffMapping = () => {
    if (!staffBranch) return
    agents.forEach((a) => {
      const prev = Array.isArray(a.branchIds) ? a.branchIds : []
      const shouldInclude = selectedAgentIds.includes(a.id)
      const hasBranch = prev.includes(staffBranch.id)
      if (shouldInclude && !hasBranch) {
        assignUserScope(a.id, { branchIds: [...prev, staffBranch.id] })
      } else if (!shouldInclude && hasBranch) {
        assignUserScope(a.id, { branchIds: prev.filter((id) => id !== staffBranch.id) })
      }
    })
    setStaffBranch(null)
  }

  const handleAddCompanyDept = (e) => {
    e.preventDefault()
    const clean = newDeptName.trim()
    if (!clean) return
    if (!companyDepts.some((d) => d.toLowerCase() === clean.toLowerCase())) {
      updateTenantSettingsGroup(companyId, 'departments', [...companyDepts, clean], `Department "${clean}" added`)
    }
    setNewDeptName('')
  }

  const handleRemoveCompanyDept = (dept) => {
    updateTenantSettingsGroup(
      companyId,
      'departments',
      companyDepts.filter((d) => d !== dept),
      `Department "${dept}" removed`
    )
  }

  const activeCount = companyBranches.filter((b) => b.status === 'active').length
  const defaultBranch = companyBranches.find((b) => b.isDefault && b.status === 'active')

  return (
    <div className="stack-xl">
      <div className="page-header">
        <div>
          <div className="stat-label">
            Administrator <span className="dot-separator">/</span>{' '}
            <span className="text-medium-weight-title">Branch Management</span>
          </div>
          <h1 className="branch-management-title">Branch Management</h1>
          <p className="text-small-muted-spaced">
            Optional regional branches, branch managers, department mappings, and flexible ticket routing
          </p>
        </div>
        <Button leftIcon={<Plus className="icon-md" />} onClick={openCreate}>
          Add Branch
        </Button>
      </div>

      {/* Departments Section */}
      <div className="branch-management-departments-card">
        <div className="page-header-compact">
          <div>
            <h2 className="card-title">Departments ({companyDepts.length})</h2>
            <p className="text-small-muted">
              Manage organization departments used for branch mapping and ticket routing.
            </p>
          </div>
          <form onSubmit={handleAddCompanyDept} className="row">
            <input
              type="text"
              placeholder="New department name..."
              value={newDeptName}
              onChange={(e) => setNewDeptName(e.target.value)}
              className="branch-management-new-department-name-input"
            />
            <Button type="submit" size="sm" leftIcon={<Plus className="icon-sm" />} disabled={!newDeptName.trim()}>
              Add Department
            </Button>
          </form>
        </div>
        <div className="chip-list">
          {companyDepts.map((dept) => (
            <span
              key={dept}
              className="branch-management-dept-label"
            >
              {dept}
              {companyDepts.length > 1 && (
                <button
                  type="button"
                  onClick={() => handleRemoveCompanyDept(dept)}
                  aria-label={`Remove ${dept}`}
                  className="delete-button"
                >
                  ×
                </button>
              )}
            </span>
          ))}
        </div>
      </div>

      {/* Summary KPIs */}
      <div className="three-column-grid">
        <div className="branch-management-total-branches-card">
          <div>
            <div className="text-small-muted">Total Branches</div>
            <div className="stat-value">{companyBranches.length}</div>
          </div>
          <div className="branch-management-icon-box">
            <Building2 className="icon-lg" />
          </div>
        </div>
        <div className="branch-management-total-branches-card">
          <div>
            <div className="text-small-muted">Active Branches</div>
            <div className="branch-management-active-count-text">{activeCount}</div>
          </div>
          <div className="branch-management-icon-box-2">
            <CheckCircle2 className="icon-lg" />
          </div>
        </div>
        <div className="branch-management-total-branches-card">
          <div>
            <div className="text-small-muted">Default Routing</div>
            <div className="branch-management-text">
              {defaultBranch ? defaultBranch.name : 'Company-Level Queue'}
            </div>
          </div>
          <div className="branch-management-icon-box-3">
            <Star className="icon-lg" />
          </div>
        </div>
      </div>

      {companyBranches.length === 0 ? (
        <div className="branch-management-operating-company-level-card">
          <div className="branch-management-icon-box-4">
            <Building2 className="icon-xl" />
          </div>
          <h3 className="card-title">Operating in Company-Level Mode</h3>
          <p className="branch-management-branches-optional-zero-text">
            Branches are optional. With zero branches configured, all departments, agents, and customer
            tickets operate seamlessly at the organization level (<code className="code-text">branchId = null</code>).
          </p>
          <Button size="sm" leftIcon={<Plus className="icon-sm" />} onClick={openCreate}>
            Create First Branch (Optional)
          </Button>
        </div>
      ) : (
        <div className="branch-management-grid">
          {companyBranches.map((b) => {
            const branchManagers = managers.filter((m) => (b.managerIds || []).includes(m.id))
            const branchAgents = agents.filter((a) => Array.isArray(a.branchIds) && a.branchIds.includes(b.id))
            const branchTickets = tickets.filter((t) => t.companyId === companyId && t.branchId === b.id).length
            return (
              <div
                key={b.id}
                className="branch-management-default-card"
              >
                <div className="stack-sm">
                  <div className="bar-top">
                    <div>
                      <div className="row">
                        <h3 className="card-title">{b.name}</h3>
                        <span className="branch-management-code-label">
                          {b.code}
                        </span>
                      </div>
                      {(b.city || b.address) && (
                        <div className="branch-management-row">
                          <MapPin className="branch-management-map-pin-icon" />
                          <span className="ellipsis">{[b.city, b.address].filter(Boolean).join(' · ')}</span>
                        </div>
                      )}
                    </div>
                    <div className="branch-management-default-column">
                      <Badge tone={b.status === 'active' ? 'emerald' : 'rose'}>
                        {b.status === 'active' ? 'Active' : 'Inactive'}
                      </Badge>
                      {b.isDefault && <Badge tone="amber">Default</Badge>}
                    </div>
                  </div>

                  <div className="branch-management-branch-managers-panel">
                    <div className="bar">
                      <span className="text-muted">Branch Managers</span>
                      <span className="text-semibold-title">
                        {branchManagers.length > 0 ? branchManagers.map((m) => m.name).join(', ') : 'Company Manager'}
                      </span>
                    </div>
                    <div className="bar">
                      <span className="text-muted">Assigned Agents</span>
                      <span className="text-semibold-title">{branchAgents.length}</span>
                    </div>
                    <div className="bar">
                      <span className="text-muted">Historical Tickets</span>
                      <span className="text-semibold-title">{branchTickets}</span>
                    </div>
                  </div>

                  <div className="chip-list-tight">
                    {(b.departments || []).map((d) => (
                      <span
                        key={d}
                        className="branch-management-label"
                      >
                        {d}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="branch-management-edit-row">
                  <Button size="sm" variant="secondary" leftIcon={<Edit3 className="icon-sm" />} onClick={() => openEdit(b)}>
                    Edit
                  </Button>
                  <Button size="sm" variant="secondary" leftIcon={<Users className="icon-sm" />} onClick={() => openStaffMapping(b)}>
                    Assign Agents
                  </Button>
                  <button
                    type="button"
                    onClick={() => toggleBranchStatus(b.id)}
                    title={b.status === 'active' ? 'Deactivate Branch' : 'Activate Branch'}
                    className="branch-management-toggle-branch-status-button"
                  >
                    <Power className="icon-sm" />
                  </button>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* Create / Edit Branch Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingBranch ? `Edit Branch — ${editingBranch.name}` : 'Create Branch'}
        size="lg"
      >
        <form onSubmit={handleSave} className="stack-md">
          {formError && (
            <div className="branch-management-form-error-panel">
              {formError}
            </div>
          )}
          <div className="form-grid">
            <Input label="Branch Name *" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g., Bengaluru South Hub" required />
            <Input label="Branch Code" value={code} onChange={(e) => setCode(e.target.value)} placeholder="e.g., BLR-S" />
          </div>
          <div className="form-grid">
            <Input label="City" value={city} onChange={(e) => setCity(e.target.value)} placeholder="e.g., Bengaluru" />
            <Input label="Address" value={address} onChange={(e) => setAddress(e.target.value)} placeholder="Street / Area" />
          </div>

          <div className="field-stack">
            <div className="branch-management-branch-managers-row">
              <Shield className="icon-sm-primary" /> Branch Managers
            </div>
            {managers.length === 0 ? (
              <div className="text-small-muted">No active Managers found in Team Management.</div>
            ) : (
              <div className="form-grid-tight">
                {managers.map((m) => (
                  <label key={m.id} className="branch-management-name-field-label">
                    <Checkbox
                      checked={managerIds.includes(m.id)}
                      onChange={() =>
                        setManagerIds((prev) =>
                          prev.includes(m.id) ? prev.filter((id) => id !== m.id) : [...prev, m.id]
                        )
                      }
                    />
                    <span className="text-medium-weight-title">{m.name}</span>
                  </label>
                ))}
              </div>
            )}
          </div>

          <div className="field-stack">
            <div className="text-small-semibold-body">Assigned Departments</div>
            <div className="branch-management-grid-2">
              {companyDepts.map((dept) => (
                <label key={dept} className="branch-management-dept-field-label">
                  <Checkbox
                    checked={departments.includes(dept)}
                    onChange={() =>
                      setDepartments((prev) =>
                        prev.includes(dept) ? prev.filter((d) => d !== dept) : [...prev, dept]
                      )
                    }
                  />
                  <span className="text-body">{dept}</span>
                </label>
              ))}
            </div>
          </div>

          <label className="branch-management-set-default-branch-field-label">
            <Checkbox checked={isDefault} onChange={() => setIsDefault((v) => !v)} />
            <span className="text-semibold-title">
              Set as Default Branch (used when a customer has no explicit branch mapping)
            </span>
          </label>

          <div className="branch-management-cancel-actions">
            <Button variant="secondary" type="button" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">{editingBranch ? 'Save Branch' : 'Create Branch'}</Button>
          </div>
        </form>
      </Modal>

      {/* Assign Agents Modal */}
      <Modal
        open={Boolean(staffBranch)}
        onClose={() => setStaffBranch(null)}
        title={staffBranch ? `Assign Agents — ${staffBranch.name}` : 'Assign Agents'}
        size="md"
        footer={
          <>
            <Button variant="secondary" onClick={() => setStaffBranch(null)}>
              Cancel
            </Button>
            <Button onClick={saveStaffMapping}>Save Agent Mapping</Button>
          </>
        }
      >
        <div className="branch-management-stack">
          {agents.map((a) => (
            <label key={a.id} className="branch-management-name-field-label-2">
              <div className="row-md">
                <Checkbox
                  checked={selectedAgentIds.includes(a.id)}
                  onChange={() =>
                    setSelectedAgentIds((prev) =>
                      prev.includes(a.id) ? prev.filter((id) => id !== a.id) : [...prev, a.id]
                    )
                  }
                />
                <span className="text-semibold-strong">{a.name}</span>
              </div>
              <Badge tone={normalizeRole(a.role, a.tier) === 'L1_AGENT' ? 'rose' : 'sky'}>
                {normalizeRole(a.role, a.tier) === 'L1_AGENT' ? 'L1' : 'L2'}
              </Badge>
            </label>
          ))}
        </div>
      </Modal>
    </div>
  )
}
