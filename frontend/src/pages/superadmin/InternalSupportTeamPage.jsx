import { useMemo, useState } from 'react'
import { Edit3, Eye, EyeOff, MoreVertical, Plus, Power, Search } from 'lucide-react'
import {
  Avatar,
  Badge,
  Button,
  ConfirmDialog,
  Drawer,
  Dropdown,
  Input,
  Modal,
  Select,
} from '@/components/ui'
import { usePlatformStore } from '@/store/platformStore'

const PAGE_SIZE = 6

export default function InternalSupportTeamPage() {
  const supportEmployees = usePlatformStore((s) => s.supportEmployees)
  const supportTickets = usePlatformStore((s) => s.supportTickets)
  const addSupportEmployee = usePlatformStore((s) => s.addSupportEmployee)
  const updateSupportEmployee = usePlatformStore((s) => s.updateSupportEmployee)
  const toggleSupportEmployeeStatus = usePlatformStore((s) => s.toggleSupportEmployeeStatus)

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
    const res = addSupportEmployee(form)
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
    updateSupportEmployee(editTarget.id, {
      name: editTarget.name.trim(),
      phone: editTarget.phone.trim(),
      roleTitle: editTarget.roleTitle.trim(),
    })
    setEditTarget(null)
  }

  return (
    <div className="stack-lg">
      <div className="page-header">
        <div>
          <div className="stat-label">
            Super Admin <span className="dot-separator">/</span> Platform Support{' '}
            <span className="dot-separator">/</span>{' '}
            <span className="text-medium-weight-title">Internal Support Team</span>
          </div>
          <h1 className="page-title">
            ASKEVA Internal Support Team
          </h1>
          <p className="page-subtitle">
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
      <div className="toolbar">
        <div className="search-box">
          <Search className="search-icon" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value)
              setPage(1)
            }}
            placeholder="Search employee name, email, or title..."
            className="search-input"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value)
            setPage(1)
          }}
          className="filter-select-plain"
        >
          <option value="all">All Employees</option>
          <option value="active">Active</option>
          <option value="inactive">Inactive</option>
        </select>
      </div>

      {/* Table */}
      <div className="table-card">
        <div className="table-scroll">
          <table className="data-table">
            <thead>
              <tr className="text-small-semibold-body-2 askeva-table-head">
                <th className="data-cell">Employee</th>
                <th className="data-cell">Role Title</th>
                <th className="data-cell">Phone</th>
                <th className="data-cell">Assigned Workload</th>
                <th className="data-cell">Status</th>
                <th className="data-cell-right">Actions</th>
              </tr>
            </thead>
            <tbody className="table-body">
              {paged.length === 0 ? (
                <tr>
                  <td colSpan={6} className="table-empty">
                    No internal support employees found.
                  </td>
                </tr>
              ) : (
                paged.map(({ emp, assigned, openCount }) => (
                  <tr key={emp.id} className="data-row">
                    <td className="data-cell">
                      <div className="row-md">
                        <Avatar name={emp.name} size="sm" />
                        <div>
                          <div className="card-title-soft">{emp.name}</div>
                          <div className="text-muted">{emp.email}</div>
                        </div>
                      </div>
                    </td>
                    <td className="data-cell-strong-title">{emp.roleTitle}</td>
                    <td className="data-cell-secondary">{emp.phone || '—'}</td>
                    <td className="data-cell-nowrap">
                      <strong>{openCount}</strong> open · {assigned.length} total assigned
                    </td>
                    <td className="data-cell-nowrap">
                      <Badge tone={emp.status === 'active' ? 'emerald' : 'slate'}>
                        {emp.status === 'active' ? 'Active' : 'Inactive'}
                      </Badge>
                    </td>
                    <td className="data-cell-right-nowrap">
                      <Dropdown
                        trigger={
                          <button
                            type="button"
                            className="icon-button"
                          >
                            <MoreVertical className="icon-md" />
                          </button>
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
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="table-footer">
          <span>Showing {paged.length} of {rows.length} employee(s)</span>
          <div className="row">
            <Button variant="secondary" size="sm" disabled={safePage <= 1} onClick={() => setPage((p) => p - 1)}>
              Previous
            </Button>
            <span className="text-medium-weight-body">Page {safePage} of {totalPages}</span>
            <Button variant="secondary" size="sm" disabled={safePage >= totalPages} onClick={() => setPage((p) => p + 1)}>
              Next
            </Button>
          </div>
        </div>
      </div>

      {/* Add Employee Modal */}
      <Modal open={addOpen} onClose={() => setAddOpen(false)} title="Add ASKEVA Support Employee">
        <form onSubmit={handleAdd} className="stack-md">
          {addError && (
            <div className="form-error">{addError}</div>
          )}
          <Input
            label="Full Name"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            required
          />
          <Input
            label="Work Email"
            type="email"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            required
          />
          <div className="form-grid">
            <Input
              label="Phone"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
            />
            <Select
              label="Status"
              value={form.status}
              onChange={(e) => setForm({ ...form, status: e.target.value })}
              options={[
                { value: 'active', label: 'Active' },
                { value: 'inactive', label: 'Inactive' },
              ]}
            />
          </div>
          <div className="form-grid">
            <div className="anchor">
              <Input
                label="Login Password"
                type={showPass ? 'text' : 'password'}
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                placeholder="Min 6 characters"
                required
              />
              <button
                type="button"
                onClick={() => setShowPass((s) => !s)}
                aria-label="Toggle password visibility"
                className="internal-support-team-toggle-password-visibility-button"
              >
                {showPass ? <EyeOff className="icon-md" /> : <Eye className="icon-md" />}
              </button>
            </div>
            <Input
              label="Confirm Password"
              type={showPass ? 'text' : 'password'}
              value={form.confirmPassword}
              onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })}
              placeholder="Re-enter password"
              required
            />
          </div>
          <div className="form-actions">
            <Button variant="secondary" type="button" onClick={() => setAddOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" type="submit">
              Add Employee
            </Button>
          </div>
        </form>
      </Modal>

      {/* Edit Employee Modal */}
      <Modal open={Boolean(editTarget)} onClose={() => setEditTarget(null)} title="Edit Support Employee">
        {editTarget && (
          <form onSubmit={handleEditSave} className="stack-md">
            <Input
              label="Full Name"
              value={editTarget.name}
              onChange={(e) => setEditTarget({ ...editTarget, name: e.target.value })}
              required
            />
            <Input
              label="Phone"
              value={editTarget.phone || ''}
              onChange={(e) => setEditTarget({ ...editTarget, phone: e.target.value })}
            />
            <Input
              label="Role Title"
              value={editTarget.roleTitle || ''}
              onChange={(e) => setEditTarget({ ...editTarget, roleTitle: e.target.value })}
            />
            <div className="form-actions">
              <Button variant="secondary" type="button" onClick={() => setEditTarget(null)}>
                Cancel
              </Button>
              <Button variant="primary" type="submit">
                Save Changes
              </Button>
            </div>
          </form>
        )}
      </Modal>

      {/* Assigned Tickets Drawer */}
      <Drawer
        open={Boolean(viewTarget)}
        onClose={() => setViewTarget(null)}
        title={viewTarget ? `${viewTarget.emp.name} — Assigned Platform Tickets` : ''}
      >
        {viewTarget && (
          <div className="form-stack-compact">
            {viewTarget.assigned.length === 0 ? (
              <div className="text-muted">No ASKEVA platform support tickets assigned yet.</div>
            ) : (
              viewTarget.assigned.map((tk) => (
                <div key={tk.id} className="outline-panel">
                  <div className="split-row">
                    <span className="text-semibold-primary-dark">{tk.id}</span>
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
          if (toggleTarget) toggleSupportEmployeeStatus(toggleTarget.id)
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
