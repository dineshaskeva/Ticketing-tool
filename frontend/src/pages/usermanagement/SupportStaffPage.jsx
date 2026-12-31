import { useMemo, useState } from 'react'
import { Edit3, Eye, MoreVertical, Plus, Power, Search } from 'lucide-react'
import {
  Avatar,
  Badge,
  Button,
  ConfirmDialog,
  Drawer,
  Dropdown,
  Input,
  Select,
  Table,
} from '@/components/elements'
import { useDispatch, useSelector } from 'react-redux'
import {
  addSupportEmployee,
  toggleSupportEmployeeStatus,
  updateSupportEmployee,
} from '@/redux/slices/platformSlice'
import { AddSupportEmployeeModal } from '@/components/modals/usermanagement/AddSupportEmployeeModal'
import { EditSupportEmployeeModal } from '@/components/modals/usermanagement/EditSupportEmployeeModal'

const PAGE_SIZE = 6

export default function SupportStaffPage() {
  const dispatch = useDispatch()
  const supportEmployees = useSelector((s) => s.platform.supportEmployees)
  const supportTickets = useSelector((s) => s.platform.supportTickets)

  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [page, setPage] = useState(1)

  const [addOpen, setAddOpen] = useState(false)
  const [addError, setAddError] = useState('')
  const [showPass, setShowPass] = useState(false)
  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    roleTitle: 'Platform Support Specialist',
    password: '',
    confirmPassword: '',
    status: 'active',
  })

  const [editTarget, setEditTarget] = useState(null)
  const [viewTarget, setViewTarget] = useState(null)
  const [toggleTarget, setToggleTarget] = useState(null)

  const rows = useMemo(() => {
    const q = search.trim().toLowerCase()
    return (supportEmployees || [])
      .map((emp) => {
        const assigned = supportTickets.filter(
          (tk) => tk.assignedEmployeeId === emp.id || tk.assignedEmployee === emp.name
        )
        const openCount = assigned.filter((tk) => tk.status !== 'Resolved').length
        return { emp, assigned, openCount }
      })
      .filter(({ emp }) => {
        if (statusFilter !== 'all' && emp.status !== statusFilter) return false
        if (!q) return true
        return (
          emp.name.toLowerCase().includes(q) ||
          emp.email.toLowerCase().includes(q) ||
          emp.roleTitle.toLowerCase().includes(q)
        )
      })
  }, [supportEmployees, supportTickets, search, statusFilter])

  const totalPages = Math.max(1, Math.ceil(rows.length / PAGE_SIZE))
  const safePage = Math.min(page, totalPages)
  const paged = rows.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE)

  const handleAdd = (e) => {
    e.preventDefault()
    setAddError('')
    if (form.password.length < 6) {
      setAddError('Login password must be at least 6 characters.')
      return
    }
    if (form.password !== form.confirmPassword) {
      setAddError('Password and Confirm Password do not match.')
      return
    }
    const res = dispatch(addSupportEmployee(form))
    if (!res.ok) {
      setAddError(res.error)
      return
    }
    setForm({
      name: '',
      email: '',
      phone: '',
      roleTitle: 'Platform Support Specialist',
      password: '',
      confirmPassword: '',
      status: 'active',
    })
    setAddOpen(false)
  }

  const handleEditSave = (e) => {
    e.preventDefault()
    if (!editTarget) return
    dispatch(updateSupportEmployee(editTarget.id, {
      name: editTarget.name.trim(),
      phone: editTarget.phone.trim(),
      roleTitle: editTarget.roleTitle.trim(),
    }))
    setEditTarget(null)
  }

  return (
    <div className="stack-lg">
      <div className="stack-column-gap-4 between page-header">
        <div>
          <div className="text-small text-muted mb-1">
            Super Admin <span className="text-pale dot-separator">/</span> Platform Support{' '}
            <span className="text-pale dot-separator">/</span>{' '}
            <span className="medium text-title">Internal Support Team</span>
          </div>
          <h1 className="page-title">
            ASKEVA Internal Support Team
          </h1>
          <p className="text-body text-muted mt-0-5">
            Manage ASKEVA internal platform-support employees handling Business Owner software tickets
          </p>
        </div>

        <Button
          leftIcon={<Plus className="icon-md" />}
          onClick={() => {
            setAddError('')
            setAddOpen(true)
          }}
        >
          Add Support Employee
        </Button>
      </div>

      {/* Filters */}
      <div className="row toolbar-box gap-3 wrap">
        <div className="fill-space anchor search-box">
          <Search className="icon-md text-faint pointer-events-none absolute-left-3 top-2-5" />
          <Input
            bare
            size="small"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value)
              setPage(1)
            }}
            placeholder="Search employee name, email, or title..."
            className="full-width-pl-9"
          />
        </div>
        <Select
          bare
          size="small"
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value)
            setPage(1)
          }}
        >
          <option value="all">All Employees</option>
          <option value="active">Active</option>
          <option value="inactive">Inactive</option>
        </Select>
      </div>

      {/* Table */}
      <div className="table-card">
        <div className="table-scroll">
          <Table
            columns={[
              {
                key: 'employee',
                label: 'Employee',
                headerClassName: 'data-cell',
                className: 'data-cell',
                render: ({ emp }) => (
                  <div className="row gap-2-5">
                    <Avatar name={emp.name} size="sm" />
                    <div>
                      <div className="card-title-soft">{emp.name}</div>
                      <div className="text-muted">{emp.email}</div>
                    </div>
                  </div>
                ),
              },
              {
                key: 'role_title',
                label: 'Role Title',
                headerClassName: 'data-cell',
                className: 'medium data-cell text-title',
                render: ({ emp }) => emp.roleTitle,
              },
              {
                key: 'phone',
                label: 'Phone',
                headerClassName: 'data-cell',
                className: 'data-cell-secondary',
                render: ({ emp }) => emp.phone || '—',
              },
              {
                key: 'assigned_workload',
                label: 'Assigned Workload',
                headerClassName: 'data-cell',
                className: 'nowrap data-cell',
                render: ({ assigned, openCount }) => <><strong>{openCount}</strong> open · {assigned.length} total assigned</>,
              },
              {
                key: 'status',
                label: 'Status',
                headerClassName: 'data-cell',
                className: 'nowrap data-cell',
                render: ({ emp }) => (
                  <Badge tone={emp.status === 'active' ? 'emerald' : 'slate'}>
                    {emp.status === 'active' ? 'Active' : 'Inactive'}
                  </Badge>
                ),
              },
              {
                key: 'actions',
                label: 'Actions',
                headerClassName: 'text-right data-cell',
                className: 'text-right nowrap data-cell',
                render: ({ emp, assigned }) => (
                  <Dropdown
                    trigger={
                      <Button
                        variant="plain"
                        className="p-1-5-rounded-2 text-muted clickable hover-bg-surface-subtle hover-strong"
                      >
                        <MoreVertical className="icon-md" />
                      </Button>
                    }
                    items={[
                      {
                        label: 'View Assigned Tickets & Workload',
                        icon: <Eye className="icon-md" />,
                        onClick: () => setViewTarget({ emp, assigned }),
                      },
                      {
                        label: 'Edit Employee',
                        icon: <Edit3 className="icon-md" />,
                        onClick: () => setEditTarget({ ...emp }),
                      },
                      { divider: true },
                      {
                        label: emp.status === 'active' ? 'Deactivate' : 'Activate',
                        icon: <Power className="icon-md" />,
                        danger: emp.status === 'active',
                        onClick: () => setToggleTarget(emp),
                      },
                    ]}
                  />
                ),
              },
            ]}
            data={paged}
            rowKey={({ emp }) => emp.id}
            emptyText="No internal support employees found."
            headerRowClassName="text-small-semibold-body-2 askeva-table-head"
            className="text-small"
          />
        </div>

        <div className="row text-small text-muted between p-3x5 table-footer">
          <span>Showing {paged.length} of {rows.length} employee(s)</span>
          <div className="row gap-2">
            <Button variant="secondary" size="sm" disabled={safePage <= 1} onClick={() => setPage((p) => p - 1)}>
              Previous
            </Button>
            <span className="medium text-body-2">Page {safePage} of {totalPages}</span>
            <Button
              variant="secondary"
              size="sm"
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => p + 1)}
            >
              Next
            </Button>
          </div>
        </div>
      </div>

      {/* Add Employee Modal */}
      <AddSupportEmployeeModal
        addOpen={addOpen}
        setAddOpen={setAddOpen}
        addError={addError}
        showPass={showPass}
        setShowPass={setShowPass}
        form={form}
        setForm={setForm}
        handleAdd={handleAdd}
      />

      {/* Edit Employee Modal */}
      <EditSupportEmployeeModal
        editTarget={editTarget}
        setEditTarget={setEditTarget}
        handleEditSave={handleEditSave}
      />

      {/* Assigned Tickets Drawer */}
      <Drawer
        open={Boolean(viewTarget)}
        onClose={() => setViewTarget(null)}
        title={viewTarget ? `${viewTarget.emp.name} — Assigned Platform Tickets` : ''}
      >
        {viewTarget && (
          <div className="stack-sm text-small">
            {viewTarget.assigned.length === 0 ? (
              <div className="text-muted">No ASKEVA platform support tickets assigned yet.</div>
            ) : (
              viewTarget.assigned.map((tk) => (
                <div key={tk.id} className="stack-tight rounded-3-border p-3">
                  <div className="between flex">
                    <span className="text-semibold text-primary-dark">{tk.id}</span>
                    <Badge tone={tk.status === 'Resolved' ? 'emerald' : 'amber'}>{tk.status}</Badge>
                  </div>
                  <div className="text-medium-weight-strong">{tk.subject}</div>
                  <div className="text-muted">{tk.business} · {tk.createdAt}</div>
                </div>
              ))
            )}
          </div>
        )}
      </Drawer>

      {/* Toggle Status Confirmation */}
      <ConfirmDialog
        open={Boolean(toggleTarget)}
        onClose={() => setToggleTarget(null)}
        onConfirm={() => {
          if (toggleTarget) dispatch(toggleSupportEmployeeStatus(toggleTarget.id))
          setToggleTarget(null)
        }}
        title={
          toggleTarget?.status === 'active'
            ? `Deactivate ${toggleTarget?.name}?`
            : `Activate ${toggleTarget?.name}?`
        }
        description="Controls whether this internal employee can be assigned new ASKEVA platform support tickets."
        confirmLabel={toggleTarget?.status === 'active' ? 'Deactivate' : 'Activate'}
        variant={toggleTarget?.status === 'active' ? 'danger' : 'primary'}
      />
    </div>
  )
}
