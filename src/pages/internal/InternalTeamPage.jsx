import { useMemo, useState } from 'react'
import { Edit3, MoreVertical, Plus, Power, Search } from 'lucide-react'
import { Avatar, Badge, Button, ConfirmDialog, Dropdown, Input, Modal, Select } from '@/components/ui'
import { useAuthStore } from '@/store/authStore'
import { useInternalSupportStore } from '@/store/internalSupportStore'
import { useUserStore } from '@/store/userStore'

export default function InternalTeamPage({ filterMode = 'all' }) {
  const currentUser = useAuthStore((s) => s.currentUser)
  const users = useUserStore((s) => s.users)
  const tickets = useInternalSupportStore((s) => s.tickets)
  const createEmployee = useInternalSupportStore((s) => s.createEmployee)
  const updateEmployee = useInternalSupportStore((s) => s.updateEmployee)
  const toggleEmployeeStatus = useInternalSupportStore((s) => s.toggleEmployeeStatus)

  const [search, setSearch] = useState('')
  const [addOpen, setAddOpen] = useState(false)
  const [addError, setAddError] = useState('')
  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    role: filterMode === 'l2' ? 'INTERNAL_SUPPORT_L2' : 'INTERNAL_SUPPORT_L1',
    team: 'ASKEVA Products Core',
  })
  const [editTarget, setEditTarget] = useState(null)
  const [toggleTarget, setToggleTarget] = useState(null)

  const employees = useMemo(() => {
    const q = search.trim().toLowerCase()
    return users
      .filter((u) => {
        if (!['INTERNAL_SUPPORT_MANAGER', 'INTERNAL_SUPPORT_L1', 'INTERNAL_SUPPORT_L2'].includes(u.role)) {
          return false
        }
        if (filterMode === 'l1' && u.role !== 'INTERNAL_SUPPORT_L1') return false
        if (filterMode === 'l2' && u.role !== 'INTERNAL_SUPPORT_L2') return false
        if (!q) return true
        return u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q)
      })
      .map((u) => ({
        user: u,
        open: tickets.filter((t) => t.assigneeId === u.id && !['Resolved', 'Closed'].includes(t.status)).length,
        resolved: tickets.filter((t) => t.assigneeId === u.id && ['Resolved', 'Closed'].includes(t.status)).length,
      }))
  }, [users, tickets, filterMode, search])

  const handleAdd = (e) => {
    e.preventDefault()
    setAddError('')
    const res = createEmployee(form, currentUser)
    if (!res.ok) {
      setAddError(res.error)
      return
    }
    setForm({ name: '', email: '', phone: '', role: 'INTERNAL_SUPPORT_L1', team: 'ASKEVA Products Core' })
    setAddOpen(false)
  }

  const handleEdit = (e) => {
    e.preventDefault()
    if (!editTarget) return
    updateEmployee(editTarget.id, {
      name: editTarget.name.trim(),
      phone: editTarget.phone.trim(),
      team: editTarget.team?.trim() || 'ASKEVA Products Core',
      role: editTarget.role,
      tier: editTarget.role === 'INTERNAL_SUPPORT_L1' ? 'L1' : editTarget.role === 'INTERNAL_SUPPORT_L2' ? 'L2' : null,
    }, currentUser)
    setEditTarget(null)
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            {filterMode === 'l1'
              ? 'Internal L1 Support Agents'
              : filterMode === 'l2'
              ? 'Internal L2 Support Agents'
              : 'Internal Support Team & Workload'}
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Provision and manage ASKEVA internal support managers, L1, and L2 employees
          </p>
        </div>
        <Button leftIcon={<Plus className="w-4 h-4" />} onClick={() => setAddOpen(true)}>
          Add Internal Employee
        </Button>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-3.5">
        <div className="relative max-w-sm">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search employee name or email..."
            className="w-full h-9 pl-9 pr-3 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-brand-500"
          />
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="askeva-table-head text-xs font-semibold text-slate-700 border-b border-slate-200">
                <th className="py-3.5 px-4">Employee</th>
                <th className="py-3.5 px-4">Role</th>
                <th className="py-3.5 px-4">Team Assignment</th>
                <th className="py-3.5 px-4">Workload</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {employees.map(({ user, open, resolved }) => (
                <tr key={user.id} className="hover:bg-slate-50/70 transition-colors">
                  <td className="py-3.5 px-4">
                    <div className="flex items-center gap-2.5">
                      <Avatar name={user.name} size="sm" />
                      <div>
                        <div className="font-semibold text-slate-900 text-sm">{user.name}</div>
                        <div className="text-slate-500">{user.email}</div>
                      </div>
                    </div>
                  </td>
                  <td className="py-3.5 px-4">
                    <Badge tone="indigo">{user.role.replace('INTERNAL_SUPPORT_', 'Internal ')}</Badge>
                  </td>
                  <td className="py-3.5 px-4 text-slate-700">{user.team || 'ASKEVA Products Core'}</td>
                  <td className="py-3.5 px-4">
                    <strong>{open}</strong> open · {resolved} resolved
                  </td>
                  <td className="py-3.5 px-4">
                    <Badge tone={user.status === 'active' ? 'emerald' : 'slate'}>{user.status}</Badge>
                  </td>
                  <td className="py-3.5 px-4 text-right">
                    <Dropdown
                      trigger={
                        <button type="button" className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500 cursor-pointer">
                          <MoreVertical className="w-4 h-4" />
                        </button>
                      }
                      items={[
                        { label: 'Edit Employee', icon: <Edit3 className="w-4 h-4" />, onClick: () => setEditTarget({ ...user }) },
                        {
                          label: user.status === 'active' ? 'Deactivate' : 'Activate',
                          icon: <Power className="w-4 h-4" />,
                          danger: user.status === 'active',
                          onClick: () => setToggleTarget(user),
                        },
                      ]}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Employee Modal */}
      <Modal open={addOpen} onClose={() => setAddOpen(false)} title="Create Internal Support Employee">
        <form onSubmit={handleAdd} className="space-y-4">
          {addError && <div className="p-2.5 rounded-lg bg-rose-50 text-xs text-rose-700">{addError}</div>}
          <Input label="Full Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
          <Input label="Email" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input label="Phone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
            <Select
              label="Role"
              value={form.role}
              onChange={(e) => setForm({ ...form, role: e.target.value })}
              options={[
                { value: 'INTERNAL_SUPPORT_MANAGER', label: 'Internal Support Manager' },
                { value: 'INTERNAL_SUPPORT_L1', label: 'Internal Support L1' },
                { value: 'INTERNAL_SUPPORT_L2', label: 'Internal Support L2' },
              ]}
            />
          </div>
          <Input label="Team Assignment" value={form.team} onChange={(e) => setForm({ ...form, team: e.target.value })} />
          <div className="flex justify-end gap-2">
            <Button variant="secondary" type="button" onClick={() => setAddOpen(false)}>Cancel</Button>
            <Button variant="primary" type="submit">Create Employee</Button>
          </div>
        </form>
      </Modal>

      {/* Edit Employee Modal */}
      <Modal open={Boolean(editTarget)} onClose={() => setEditTarget(null)} title="Edit Internal Employee">
        {editTarget && (
          <form onSubmit={handleEdit} className="space-y-4">
            <Input label="Full Name" value={editTarget.name} onChange={(e) => setEditTarget({ ...editTarget, name: e.target.value })} required />
            <Input label="Phone" value={editTarget.phone || ''} onChange={(e) => setEditTarget({ ...editTarget, phone: e.target.value })} />
            <Select
              label="Role"
              value={editTarget.role}
              onChange={(e) => setEditTarget({ ...editTarget, role: e.target.value })}
              options={[
                { value: 'INTERNAL_SUPPORT_MANAGER', label: 'Internal Support Manager' },
                { value: 'INTERNAL_SUPPORT_L1', label: 'Internal Support L1' },
                { value: 'INTERNAL_SUPPORT_L2', label: 'Internal Support L2' },
              ]}
            />
            <Input label="Team Assignment" value={editTarget.team || ''} onChange={(e) => setEditTarget({ ...editTarget, team: e.target.value })} />
            <div className="flex justify-end gap-2">
              <Button variant="secondary" type="button" onClick={() => setEditTarget(null)}>Cancel</Button>
              <Button variant="primary" type="submit">Save Changes</Button>
            </div>
          </form>
        )}
      </Modal>

      <ConfirmDialog
        open={Boolean(toggleTarget)}
        onClose={() => setToggleTarget(null)}
        onConfirm={() => {
          if (toggleTarget) toggleEmployeeStatus(toggleTarget.id, currentUser)
          setToggleTarget(null)
        }}
        title={toggleTarget?.status === 'active' ? `Deactivate ${toggleTarget?.name}?` : `Activate ${toggleTarget?.name}?`}
        description="Controls login access for this internal support employee."
        confirmLabel={toggleTarget?.status === 'active' ? 'Deactivate' : 'Activate'}
        variant={toggleTarget?.status === 'active' ? 'danger' : 'primary'}
      />
    </div>
  )
}
