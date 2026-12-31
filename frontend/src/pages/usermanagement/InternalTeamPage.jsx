import { useMemo, useState } from 'react'
import { Edit3, MoreVertical, Plus, Power, Search } from 'lucide-react'
import { Avatar, Badge, Button, ConfirmDialog, Dropdown, Input, Table } from '@/components/elements'
import { useDispatch, useSelector } from 'react-redux'
import { createEmployee, toggleEmployeeStatus, updateEmployee } from '@/redux/slices/internalSupportSlice'
import { AddInternalEmployeeModal } from '@/components/modals/usermanagement/AddInternalEmployeeModal'
import { EditInternalEmployeeModal } from '@/components/modals/usermanagement/EditInternalEmployeeModal'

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
          <Input
            bare
            size="small"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search employee name or email..."
            className="full-width-pl-9"
          />
        </div>
      </div>

      <div className="table-card">
        <div className="table-scroll">
          <Table
            columns={[
              {
                key: 'employee',
                label: 'Employee',
                headerClassName: 'data-cell',
                className: 'data-cell',
                render: ({ user }) => (
                  <div className="row gap-2-5">
                    <Avatar name={user.name} size="sm" />
                    <div>
                      <div className="card-title-soft">{user.name}</div>
                      <div className="text-muted">{user.email}</div>
                    </div>
                  </div>
                ),
              },
              {
                key: 'role',
                label: 'Role',
                headerClassName: 'data-cell',
                className: 'data-cell',
                render: ({ user }) => <Badge tone="indigo">{user.role.replace('INTERNAL_SUPPORT_', 'Internal ')}</Badge>,
              },
              {
                key: 'team_assignment',
                label: 'Team Assignment',
                headerClassName: 'data-cell',
                className: 'data-cell-body',
                render: ({ user }) => user.team || 'ASKEVA Products Core',
              },
              {
                key: 'workload',
                label: 'Workload',
                headerClassName: 'data-cell',
                className: 'data-cell',
                render: ({ open, resolved }) => <><strong>{open}</strong> open · {resolved} resolved</>,
              },
              {
                key: 'status',
                label: 'Status',
                headerClassName: 'data-cell',
                className: 'data-cell',
                render: ({ user }) => <Badge tone={user.status === 'active' ? 'emerald' : 'slate'}>{user.status}</Badge>,
              },
              {
                key: 'actions',
                label: 'Actions',
                headerClassName: 'text-right data-cell',
                className: 'text-right data-cell',
                render: ({ user }) => (
                  <Dropdown
                    trigger={
                      <Button variant="plain" className="p-1-5-rounded-2 text-muted clickable hover-bg-surface-subtle">
                        <MoreVertical className="icon-md" />
                      </Button>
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
                ),
              },
            ]}
            data={employees}
            rowKey={({ user }) => user.id}
            headerRowClassName="text-small-semibold-body-2 askeva-table-head"
            className="text-small"
          />
        </div>
      </div>

      {/* Add Employee Modal */}
      <AddInternalEmployeeModal
        addOpen={addOpen}
        setAddOpen={setAddOpen}
        addError={addError}
        form={form}
        setForm={setForm}
        handleAdd={handleAdd}
      />

      {/* Edit Employee Modal */}
      <EditInternalEmployeeModal
        editTarget={editTarget}
        setEditTarget={setEditTarget}
        handleEdit={handleEdit}
      />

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
