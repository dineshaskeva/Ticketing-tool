import { useMemo, useState } from 'react'
import { Edit3, MoreVertical, Plus, Power, Search } from 'lucide-react'
import { Avatar, Badge, Button, ConfirmDialog, Dropdown, Input, Modal, Select } from '@/components/elements'
import { useDispatch, useSelector } from 'react-redux'
import { createEmployee, toggleEmployeeStatus, updateEmployee } from '@/redux/slices/internalSupportSlice'

export default function InternalTeamPage({ filterMode = 'all' }) {
  const dispatch = useDispatch()
  const currentUser = useSelector((s) => s.auth.currentUser)
  const users = useSelector((s) => s.users.users)
  const tickets = useSelector((s) => s.internalSupport.tickets)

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
    const res = dispatch(createEmployee(form, currentUser))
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
    dispatch(updateEmployee(editTarget.id, {
      name: editTarget.name.trim(),
      phone: editTarget.phone.trim(),
      team: editTarget.team?.trim() || 'ASKEVA Products Core',
      role: editTarget.role,
      tier: editTarget.role === 'INTERNAL_SUPPORT_L1' ? 'L1' : editTarget.role === 'INTERNAL_SUPPORT_L2' ? 'L2' : null,
    }, currentUser))
    setEditTarget(null)
  }

  return (
    <div className="stack-lg">
      <div className="stack-column-gap-4 between page-header">
        <div>
          <h1 className="page-title">
            {filterMode === 'l1'
              ? 'Internal L1 Support Agents'
              : filterMode === 'l2'
              ? 'Internal L2 Support Agents'
              : 'Internal Support Team & Workload'}
          </h1>
          <p className="text-body text-muted mt-0-5">
            Provision and manage ASKEVA internal support managers, L1, and L2 employees
          </p>
        </div>
        <Button leftIcon={<Plus className="icon-md" />} onClick={() => setAddOpen(true)}>
          Add Internal Employee
        </Button>
      </div>

      <div className="toolbar-box">
        <div className="anchor max-w-96">
          <Search className="icon-md text-faint pointer-events-none absolute-left-3 top-2-5" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search employee name or email..."
            className="input input-sm full-width-pl-9"
          />
        </div>
      </div>

      <div className="table-card">
        <div className="table-scroll">
          <table className="data-table">
            <thead>
              <tr className="text-small-semibold-body-2 askeva-table-head">
                <th className="data-cell">Employee</th>
                <th className="data-cell">Role</th>
                <th className="data-cell">Team Assignment</th>
                <th className="data-cell">Workload</th>
                <th className="data-cell">Status</th>
                <th className="text-right data-cell">Actions</th>
              </tr>
            </thead>
            <tbody className="divided-list text-small">
              {employees.map(({ user, open, resolved }) => (
                <tr key={user.id} className="hover-bg-surface-muted-70 smooth">
                  <td className="data-cell">
                    <div className="row gap-2-5">
                      <Avatar name={user.name} size="sm" />
                      <div>
                        <div className="card-title-soft">{user.name}</div>
                        <div className="text-muted">{user.email}</div>
                      </div>
                    </div>
                  </td>
                  <td className="data-cell">
                    <Badge tone="indigo">{user.role.replace('INTERNAL_SUPPORT_', 'Internal ')}</Badge>
                  </td>
                  <td className="data-cell-body">{user.team || 'ASKEVA Products Core'}</td>
                  <td className="data-cell">
                    <strong>{open}</strong> open · {resolved} resolved
                  </td>
                  <td className="data-cell">
                    <Badge tone={user.status === 'active' ? 'emerald' : 'slate'}>{user.status}</Badge>
                  </td>
                  <td className="text-right data-cell">
                    <Dropdown
                      trigger={
                        <button type="button" className="p-1-5-rounded-2 text-muted clickable hover-bg-surface-subtle">
                          <MoreVertical className="icon-md" />
                        </button>
                      }
                      items={[
                        { label: 'Edit Employee', icon: <Edit3 className="icon-md" />, onClick: () => setEditTarget({ ...user }) },
                        {
                          label: user.status === 'active' ? 'Deactivate' : 'Activate',
                          icon: <Power className="icon-md" />,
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
        <form onSubmit={handleAdd} className="stack-md">
          {addError && <div className="text-small p-2-5 bg-danger-50 text-danger-700 rounded-2">{addError}</div>}
          <Input label="Full Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
          <Input label="Email" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required />
          <div className="grid-1 gap-3 form-grid">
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
          <div className="justify-end flex-gap-2">
            <Button variant="secondary" type="button" onClick={() => setAddOpen(false)}>Cancel</Button>
            <Button variant="primary" type="submit">Create Employee</Button>
          </div>
        </form>
      </Modal>

      {/* Edit Employee Modal */}
      <Modal open={Boolean(editTarget)} onClose={() => setEditTarget(null)} title="Edit Internal Employee">
        {editTarget && (
          <form onSubmit={handleEdit} className="stack-md">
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
            <div className="justify-end flex-gap-2">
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
          if (toggleTarget) dispatch(toggleEmployeeStatus(toggleTarget.id, currentUser))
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
