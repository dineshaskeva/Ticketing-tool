import { useMemo, useState } from 'react'
import { Building2, CheckCircle2, Edit3, MapPin, Plus, Power, Star, Users } from 'lucide-react'
import { Badge, Button, Form, Input } from '@/components/elements'
import { normalizeRole } from '@/utils/domain/permissions'
import { useDispatch, useSelector, useStore } from 'react-redux'
import { selectTicketSettings, updateTenantSettingsGroup } from '@/redux/slices/financeSlice'
import { assignUserScope, createBranch, toggleBranchStatus, updateBranch } from '@/redux/slices/usersSlice'
import { BranchModal } from '@/components/modals/usermanagement/BranchModal'
import { AssignAgentsModal } from '@/components/modals/usermanagement/AssignAgentsModal'

export default function BranchManagementPage() {
  const dispatch = useDispatch()
  const store = useStore()
  const currentUser = useSelector((s) => s.auth.currentUser)
  const companyId = currentUser?.companyId

  const branches = useSelector((s) => s.users.branches) || []
  const users = useSelector((s) => s.users.users) || []

  const tickets = useSelector((s) => s.tickets.tickets) || []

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
    const cfg = selectTicketSettings(store.getState(), companyId)
    return cfg?.departments || ['Bug', 'Query', 'Feature Request', 'Billing']
  }, [companyId, store])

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
      dispatch(updateBranch(editingBranch.id, {
        name: name.trim(),
        code: code.trim(),
        city: city.trim(),
        address: address.trim(),
        managerIds,
        departments,
        isDefault,
      }))
      setModalOpen(false)
    } else {
      const res = dispatch(createBranch({
        companyId,
        name,
        code,
        city,
        address,
        managerIds,
        departments,
        isDefault,
      }))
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
        dispatch(assignUserScope(a.id, { branchIds: [...prev, staffBranch.id] }))
      } else if (!shouldInclude && hasBranch) {
        dispatch(assignUserScope(a.id, { branchIds: prev.filter((id) => id !== staffBranch.id) }))
      }
    })
    setStaffBranch(null)
  }

  const handleAddCompanyDept = (e) => {
    e.preventDefault()
    const clean = newDeptName.trim()
    if (!clean) return
    if (!companyDepts.some((d) => d.toLowerCase() === clean.toLowerCase())) {
      dispatch(updateTenantSettingsGroup(companyId, 'departments', [...companyDepts, clean], `Department "${clean}" added`))
    }
    setNewDeptName('')
  }

  const handleRemoveCompanyDept = (dept) => {
    dispatch(updateTenantSettingsGroup(
      companyId,
      'departments',
      companyDepts.filter((d) => d !== dept),
      `Department "${dept}" removed`
    ))
  }

  const activeCount = companyBranches.filter((b) => b.status === 'active').length
  const defaultBranch = companyBranches.find((b) => b.isDefault && b.status === 'active')

  return (
    <div className="stack-xl">
      <div className="stack-column-gap-4 between page-header">
        <div>
          <div className="text-small text-muted mb-1">
            Administrator <span className="text-pale dot-separator">/</span>{' '}
            <span className="medium text-title">Branch Management</span>
          </div>
          <h1 className="branch-management-title">Branch Management</h1>
          <p className="text-small text-muted mt-0-5">
            Optional regional branches, branch managers, department mappings, and flexible ticket routing
          </p>
        </div>
        <Button leftIcon={<Plus className="icon-md" />} onClick={openCreate}>
          Add Branch
        </Button>
      </div>

      {/* Departments Section */}
      <div className="stack-md rounded-4-border-80 p-5-bg-surface">
        <div className="between gap-3 stack-column page-header-compact">
          <div>
            <h2 className="text-body bold text-strong-2">Departments ({companyDepts.length})</h2>
            <p className="text-small text-muted">
              Manage organization departments used for branch mapping and ticket routing.
            </p>
          </div>
          <Form onSubmit={handleAddCompanyDept} className="row gap-2">
            <Input
              bare
              size="small"
              placeholder="New department name..."
              value={newDeptName}
              onChange={(e) => setNewDeptName(e.target.value)}
              className="branch-management-new-department-name-input"
            />
            <Button type="submit" size="sm" leftIcon={<Plus className="icon-sm" />} disabled={!newDeptName.trim()}>
              Add Department
            </Button>
          </Form>
        </div>
        <div className="flex-gap-2 wrap">
          {companyDepts.map((dept) => (
            <span
              key={dept}
              className="inline-row text-small rounded-full medium gap-2 branch-management-dept-label"
            >
              {dept}
              {companyDepts.length > 1 && (
                <Button
                  variant="plain"
                  onClick={() => handleRemoveCompanyDept(dept)}
                  aria-label={`Remove ${dept}`}
                  className="delete-button"
                >
                  ×
                </Button>
              )}
            </span>
          ))}
        </div>
      </div>

      {/* Summary KPIs */}
      <div className="grid-1 gap-4 three-column-grid">
        <div className="row rounded-4-border-80 between p-4 bg-surface">
          <div>
            <div className="text-small text-muted">Total Branches</div>
            <div className="text-3xl bold mt-1 text-strong-2">{companyBranches.length}</div>
          </div>
          <div className="row rounded-3 text-primary-dark bg-primary-50 size-10-justify-center">
            <Building2 className="icon-lg" />
          </div>
        </div>
        <div className="row rounded-4-border-80 between p-4 bg-surface">
          <div>
            <div className="text-small text-muted">Active Branches</div>
            <div className="text-3xl bold text-success-700 mt-1">{activeCount}</div>
          </div>
          <div className="row text-success-700 bg-success-50 rounded-3 size-10-justify-center">
            <CheckCircle2 className="icon-lg" />
          </div>
        </div>
        <div className="row rounded-4-border-80 between p-4 bg-surface">
          <div>
            <div className="text-small text-muted">Default Routing</div>
            <div className="text-body ellipsis bold mt-1 text-strong-2 branch-management-text">
              {defaultBranch ? defaultBranch.name : 'Company-Level Queue'}
            </div>
          </div>
          <div className="row rounded-3 bg-warning-50 size-10-justify-center text-warning-600">
            <Star className="icon-lg" />
          </div>
        </div>
      </div>

      {companyBranches.length === 0 ? (
        <div className="stack-sm rounded-4-border-80 p-10-bg-surface text-center">
          <div className="row text-primary-dark bg-primary-50 justify-center push-right-mr-auto branch-management-icon-box-4">
            <Building2 className="icon-xl" />
          </div>
          <h3 className="text-body bold text-strong-2">Operating in Company-Level Mode</h3>
          <p className="text-small text-muted max-w-112 push-right-mr-auto">
            Branches are optional. With zero branches configured, all departments, agents, and customer
            tickets operate seamlessly at the organization level (<code className="code-text">branchId = null</code>).
          </p>
          <Button size="sm" leftIcon={<Plus className="icon-sm" />} onClick={openCreate}>
            Create First Branch (Optional)
          </Button>
        </div>
      ) : (
        <div className="grid-1 gap-4 branch-management-grid">
          {companyBranches.map((b) => {
            const branchManagers = managers.filter((m) => (b.managerIds || []).includes(m.id))
            const branchAgents = agents.filter((a) => Array.isArray(a.branchIds) && a.branchIds.includes(b.id))
            const branchTickets = tickets.filter((t) => t.companyId === companyId && t.branchId === b.id).length
            return (
              <div
                key={b.id}
                className="stack-column-gap-4 p-5-bg-surface-shadow rounded-4-border-80 between"
              >
                <div className="stack-sm">
                  <div className="row-top between gap-2">
                    <div>
                      <div className="row gap-2">
                        <h3 className="text-body bold text-strong-2">{b.name}</h3>
                        <span className="text-10px text-semibold text-secondary bg-surface-subtle code-text branch-management-code-label">
                          {b.code}
                        </span>
                      </div>
                      {(b.city || b.address) && (
                        <div className="row text-small text-muted mt-1 gap-1">
                          <MapPin className="icon-xs keep-size" />
                          <span className="ellipsis">{[b.city, b.address].filter(Boolean).join(' · ')}</span>
                        </div>
                      )}
                    </div>
                    <div className="stack-column align-bottom gap-1">
                      <Badge tone={b.status === 'active' ? 'emerald' : 'rose'}>
                        {b.status === 'active' ? 'Active' : 'Inactive'}
                      </Badge>
                      {b.isDefault && <Badge tone="amber">Default</Badge>}
                    </div>
                  </div>

                  <div className="field-stack text-small p-3-bg-surface-muted rounded-3 branch-management-branch-managers-panel">
                    <div className="row between">
                      <span className="text-muted">Branch Managers</span>
                      <span className="text-semibold-title">
                        {branchManagers.length > 0 ? branchManagers.map((m) => m.name).join(', ') : 'Company Manager'}
                      </span>
                    </div>
                    <div className="row between">
                      <span className="text-muted">Assigned Agents</span>
                      <span className="text-semibold-title">{branchAgents.length}</span>
                    </div>
                    <div className="row between">
                      <span className="text-muted">Historical Tickets</span>
                      <span className="text-semibold-title">{branchTickets}</span>
                    </div>
                  </div>

                  <div className="gap-1-5 wrap flex">
                    {(b.departments || []).map((d) => (
                      <span
                        key={d}
                        className="text-10px medium text-primary-dark bg-primary-50 p-0-5x2 branch-management-label"
                      >
                        {d}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="row pt-2-border-top-light gap-2">
                  <Button
                    size="sm"
                    variant="secondary"
                    leftIcon={<Edit3 className="icon-sm" />}
                    onClick={() => openEdit(b)}
                  >
                    Edit
                  </Button>
                  <Button
                    size="sm"
                    variant="secondary"
                    leftIcon={<Users className="icon-sm" />}
                    onClick={() => openStaffMapping(b)}
                  >
                    Assign Agents
                  </Button>
                  <Button
                    variant="plain"
                    onClick={() => dispatch(toggleBranchStatus(b.id))}
                    title={b.status === 'active' ? 'Deactivate Branch' : 'Activate Branch'}
                    className="rounded-2-border text-secondary clickable hover-bg-surface-muted p-2 branch-management-toggle-branch-status-button"
                  >
                    <Power className="icon-sm" />
                  </Button>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* Create / Edit Branch Modal */}
      <BranchModal
        managers={managers}
        companyDepts={companyDepts}
        modalOpen={modalOpen}
        setModalOpen={setModalOpen}
        editingBranch={editingBranch}
        formError={formError}
        name={name}
        setName={setName}
        code={code}
        setCode={setCode}
        city={city}
        setCity={setCity}
        address={address}
        setAddress={setAddress}
        managerIds={managerIds}
        setManagerIds={setManagerIds}
        departments={departments}
        setDepartments={setDepartments}
        isDefault={isDefault}
        setIsDefault={setIsDefault}
        handleSave={handleSave}
      />

      {/* Assign Agents Modal */}
      <AssignAgentsModal
        agents={agents}
        staffBranch={staffBranch}
        setStaffBranch={setStaffBranch}
        selectedAgentIds={selectedAgentIds}
        setSelectedAgentIds={setSelectedAgentIds}
        saveStaffMapping={saveStaffMapping}
      />
    </div>
  )
}
