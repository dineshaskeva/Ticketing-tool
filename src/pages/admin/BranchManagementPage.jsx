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
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <div className="text-xs text-slate-500 mb-1">
            Administrator <span className="mx-1.5 text-slate-300">/</span>{' '}
            <span className="text-slate-800 font-medium">Branch Management</span>
          </div>
          <h1 className="text-xl font-semibold text-slate-900 tracking-tight">Branch Management</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Optional regional branches, branch managers, department mappings, and flexible ticket routing
          </p>
        </div>
        <Button leftIcon={<Plus className="w-4 h-4" />} onClick={openCreate}>
          Add Branch
        </Button>
      </div>

      {/* Departments Section */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-bold text-slate-900">Departments ({companyDepts.length})</h2>
            <p className="text-xs text-slate-500">
              Manage organization departments used for branch mapping and ticket routing.
            </p>
          </div>
          <form onSubmit={handleAddCompanyDept} className="flex items-center gap-2">
            <input
              type="text"
              placeholder="New department name..."
              value={newDeptName}
              onChange={(e) => setNewDeptName(e.target.value)}
              className="h-9 px-3 rounded-xl border border-slate-200 bg-white text-xs text-slate-700 w-52 focus:outline-none focus:ring-2 focus:ring-brand-500"
            />
            <Button type="submit" size="sm" leftIcon={<Plus className="w-3.5 h-3.5" />} disabled={!newDeptName.trim()}>
              Add Department
            </Button>
          </form>
        </div>
        <div className="flex flex-wrap gap-2">
          {companyDepts.map((dept) => (
            <span
              key={dept}
              className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-slate-50 border border-slate-200 text-xs font-medium text-slate-800"
            >
              {dept}
              {companyDepts.length > 1 && (
                <button
                  type="button"
                  onClick={() => handleRemoveCompanyDept(dept)}
                  aria-label={`Remove ${dept}`}
                  className="text-slate-400 hover:text-rose-600 cursor-pointer"
                >
                  ×
                </button>
              )}
            </span>
          ))}
        </div>
      </div>

      {/* Summary KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 flex items-center justify-between">
          <div>
            <div className="text-xs text-slate-500">Total Branches</div>
            <div className="text-2xl font-bold text-slate-900 mt-1">{companyBranches.length}</div>
          </div>
          <div className="w-10 h-10 rounded-xl bg-brand-50 text-brand-700 flex items-center justify-center">
            <Building2 className="w-5 h-5" />
          </div>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 flex items-center justify-between">
          <div>
            <div className="text-xs text-slate-500">Active Branches</div>
            <div className="text-2xl font-bold text-emerald-700 mt-1">{activeCount}</div>
          </div>
          <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center">
            <CheckCircle2 className="w-5 h-5" />
          </div>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 flex items-center justify-between">
          <div>
            <div className="text-xs text-slate-500">Default Routing</div>
            <div className="text-sm font-bold text-slate-900 mt-1 truncate max-w-[180px]">
              {defaultBranch ? defaultBranch.name : 'Company-Level Queue'}
            </div>
          </div>
          <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
            <Star className="w-5 h-5" />
          </div>
        </div>
      </div>

      {companyBranches.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-10 text-center space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-brand-50 text-brand-700 mx-auto flex items-center justify-center">
            <Building2 className="w-6 h-6" />
          </div>
          <h3 className="text-sm font-bold text-slate-900">Operating in Company-Level Mode</h3>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            Branches are optional. With zero branches configured, all departments, agents, and customer
            tickets operate seamlessly at the organization level (<code className="font-mono">branchId = null</code>).
          </p>
          <Button size="sm" leftIcon={<Plus className="w-3.5 h-3.5" />} onClick={openCreate}>
            Create First Branch (Optional)
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {companyBranches.map((b) => {
            const branchManagers = managers.filter((m) => (b.managerIds || []).includes(m.id))
            const branchAgents = agents.filter((a) => Array.isArray(a.branchIds) && a.branchIds.includes(b.id))
            const branchTickets = tickets.filter((t) => t.companyId === companyId && t.branchId === b.id).length
            return (
              <div
                key={b.id}
                className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-5 flex flex-col justify-between gap-4"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="text-sm font-bold text-slate-900">{b.name}</h3>
                        <span className="px-2 py-0.5 rounded-md bg-slate-100 text-[10px] font-mono font-semibold text-slate-600">
                          {b.code}
                        </span>
                      </div>
                      {(b.city || b.address) && (
                        <div className="text-xs text-slate-500 flex items-center gap-1 mt-1">
                          <MapPin className="w-3 h-3 shrink-0" />
                          <span className="truncate">{[b.city, b.address].filter(Boolean).join(' · ')}</span>
                        </div>
                      )}
                    </div>
                    <div className="flex flex-col items-end gap-1">
                      <Badge tone={b.status === 'active' ? 'emerald' : 'rose'}>
                        {b.status === 'active' ? 'Active' : 'Inactive'}
                      </Badge>
                      {b.isDefault && <Badge tone="amber">Default</Badge>}
                    </div>
                  </div>

                  <div className="rounded-xl bg-slate-50 border border-slate-200/70 p-3 space-y-1.5 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="text-slate-500">Branch Managers</span>
                      <span className="font-semibold text-slate-800">
                        {branchManagers.length > 0 ? branchManagers.map((m) => m.name).join(', ') : 'Company Manager'}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-slate-500">Assigned Agents</span>
                      <span className="font-semibold text-slate-800">{branchAgents.length}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-slate-500">Historical Tickets</span>
                      <span className="font-semibold text-slate-800">{branchTickets}</span>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {(b.departments || []).map((d) => (
                      <span
                        key={d}
                        className="px-2 py-0.5 rounded-md bg-brand-50 text-brand-700 border border-brand-200/70 text-[10px] font-medium"
                      >
                        {d}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="flex items-center gap-2 pt-2 border-t border-slate-100">
                  <Button size="sm" variant="secondary" leftIcon={<Edit3 className="w-3.5 h-3.5" />} onClick={() => openEdit(b)}>
                    Edit
                  </Button>
                  <Button size="sm" variant="secondary" leftIcon={<Users className="w-3.5 h-3.5" />} onClick={() => openStaffMapping(b)}>
                    Assign Agents
                  </Button>
                  <button
                    type="button"
                    onClick={() => toggleBranchStatus(b.id)}
                    title={b.status === 'active' ? 'Deactivate Branch' : 'Activate Branch'}
                    className="ml-auto p-2 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 cursor-pointer"
                  >
                    <Power className="w-3.5 h-3.5" />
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
        <form onSubmit={handleSave} className="space-y-4">
          {formError && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700">
              {formError}
            </div>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input label="Branch Name *" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g., Bengaluru South Hub" required />
            <Input label="Branch Code" value={code} onChange={(e) => setCode(e.target.value)} placeholder="e.g., BLR-S" />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input label="City" value={city} onChange={(e) => setCity(e.target.value)} placeholder="e.g., Bengaluru" />
            <Input label="Address" value={address} onChange={(e) => setAddress(e.target.value)} placeholder="Street / Area" />
          </div>

          <div className="space-y-1.5">
            <div className="text-xs font-semibold text-slate-700 flex items-center gap-1.5">
              <Shield className="w-3.5 h-3.5 text-brand-600" /> Branch Managers
            </div>
            {managers.length === 0 ? (
              <div className="text-xs text-slate-500">No active Managers found in Team Management.</div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {managers.map((m) => (
                  <label key={m.id} className="flex items-center gap-2 p-2.5 rounded-xl border border-slate-200 text-xs cursor-pointer hover:bg-slate-50">
                    <Checkbox
                      checked={managerIds.includes(m.id)}
                      onChange={() =>
                        setManagerIds((prev) =>
                          prev.includes(m.id) ? prev.filter((id) => id !== m.id) : [...prev, m.id]
                        )
                      }
                    />
                    <span className="font-medium text-slate-800">{m.name}</span>
                  </label>
                ))}
              </div>
            )}
          </div>

          <div className="space-y-1.5">
            <div className="text-xs font-semibold text-slate-700">Assigned Departments</div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {companyDepts.map((dept) => (
                <label key={dept} className="flex items-center gap-2 p-2 rounded-xl border border-slate-200 text-xs cursor-pointer hover:bg-slate-50">
                  <Checkbox
                    checked={departments.includes(dept)}
                    onChange={() =>
                      setDepartments((prev) =>
                        prev.includes(dept) ? prev.filter((d) => d !== dept) : [...prev, dept]
                      )
                    }
                  />
                  <span className="text-slate-700">{dept}</span>
                </label>
              ))}
            </div>
          </div>

          <label className="flex items-center gap-2.5 p-3 rounded-xl border border-slate-200 bg-slate-50/70 text-xs cursor-pointer">
            <Checkbox checked={isDefault} onChange={() => setIsDefault((v) => !v)} />
            <span className="font-semibold text-slate-800">
              Set as Default Branch (used when a customer has no explicit branch mapping)
            </span>
          </label>

          <div className="flex justify-end gap-2 pt-2">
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
        <div className="space-y-2 max-h-72 overflow-y-auto">
          {agents.map((a) => (
            <label key={a.id} className="flex items-center justify-between p-2.5 rounded-xl border border-slate-200 text-xs cursor-pointer hover:bg-slate-50">
              <div className="flex items-center gap-2.5">
                <Checkbox
                  checked={selectedAgentIds.includes(a.id)}
                  onChange={() =>
                    setSelectedAgentIds((prev) =>
                      prev.includes(a.id) ? prev.filter((id) => id !== a.id) : [...prev, a.id]
                    )
                  }
                />
                <span className="font-semibold text-slate-900">{a.name}</span>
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
