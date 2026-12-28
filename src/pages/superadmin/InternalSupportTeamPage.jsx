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
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <div className="text-xs text-slate-500 mb-1">
            Super Admin <span className="mx-1.5 text-slate-300">/</span> Platform Support{' '}
            <span className="mx-1.5 text-slate-300">/</span>{' '}
            <span className="text-slate-800 font-medium">Internal Support Team</span>
          </div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            ASKEVA Internal Support Team
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Manage ASKEVA internal platform-support employees handling Business Owner software tickets
          </p>
        </div>

        <Button
          leftIcon={<Plus className="w-4 h-4" />}
          onClick={() => {
            setAddError('')
            setAddOpen(true)
          }}
        >
          Add Support Employee
        </Button>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-3.5 flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value)
              setPage(1)
            }}
            placeholder="Search employee name, email, or title..."
            className="w-full h-9 pl-9 pr-3 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-brand-500"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value)
            setPage(1)
          }}
          className="h-9 px-3 rounded-xl border border-slate-200 text-xs bg-white"
        >
          <option value="all">All Employees</option>
          <option value="active">Active</option>
          <option value="inactive">Inactive</option>
        </select>
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="askeva-table-head text-xs font-semibold text-slate-700 border-b border-slate-200">
                <th className="py-3.5 px-4">Employee</th>
                <th className="py-3.5 px-4">Role Title</th>
                <th className="py-3.5 px-4">Phone</th>
                <th className="py-3.5 px-4">Assigned Workload</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {paged.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-slate-500">
                    No internal support employees found.
                  </td>
                </tr>
              ) : (
                paged.map(({ emp, assigned, openCount }) => (
                  <tr key={emp.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-2.5">
                        <Avatar name={emp.name} size="sm" />
                        <div>
                          <div className="font-semibold text-slate-900 text-sm">{emp.name}</div>
                          <div className="text-slate-500">{emp.email}</div>
                        </div>
                      </div>
                    </td>
                    <td className="py-3.5 px-4 font-medium text-slate-800">{emp.roleTitle}</td>
                    <td className="py-3.5 px-4 text-slate-600">{emp.phone || '—'}</td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <strong>{openCount}</strong> open · {assigned.length} total assigned
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <Badge tone={emp.status === 'active' ? 'emerald' : 'slate'}>
                        {emp.status === 'active' ? 'Active' : 'Inactive'}
                      </Badge>
                    </td>
                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      <Dropdown
                        trigger={
                          <button
                            type="button"
                            className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500 hover:text-slate-900 cursor-pointer"
                          >
                            <MoreVertical className="w-4 h-4" />
                          </button>
                        }
                        items={[
                          {
                            label: 'View Assigned Tickets & Workload',
                            icon: <Eye className="w-4 h-4" />,
                            onClick: () => setViewTarget({ emp, assigned }),
                          },
                          {
                            label: 'Edit Employee',
                            icon: <Edit3 className="w-4 h-4" />,
                            onClick: () => setEditTarget({ ...emp }),
                          },
                          { divider: true },
                          {
                            label: emp.status === 'active' ? 'Deactivate' : 'Activate',
                            icon: <Power className="w-4 h-4" />,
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

        <div className="px-5 py-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
          <span>Showing {paged.length} of {rows.length} employee(s)</span>
          <div className="flex items-center gap-2">
            <Button variant="secondary" size="sm" disabled={safePage <= 1} onClick={() => setPage((p) => p - 1)}>
              Previous
            </Button>
            <span className="font-medium text-slate-700">Page {safePage} of {totalPages}</span>
            <Button variant="secondary" size="sm" disabled={safePage >= totalPages} onClick={() => setPage((p) => p + 1)}>
              Next
            </Button>
          </div>
        </div>
      </div>

      {/* Add Employee Modal */}
      <Modal open={addOpen} onClose={() => setAddOpen(false)} title="Add ASKEVA Support Employee">
        <form onSubmit={handleAdd} className="space-y-4">
          {addError && (
            <div className="p-2.5 rounded-lg bg-rose-50 text-xs text-rose-700">{addError}</div>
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
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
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
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="relative">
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
                className="absolute right-3 top-8 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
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
          <div className="flex justify-end gap-2">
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
          <form onSubmit={handleEditSave} className="space-y-4">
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
            <div className="flex justify-end gap-2">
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
          <div className="space-y-3 text-xs">
            {viewTarget.assigned.length === 0 ? (
              <div className="text-slate-500">No ASKEVA platform support tickets assigned yet.</div>
            ) : (
              viewTarget.assigned.map((tk) => (
                <div key={tk.id} className="p-3 rounded-xl border border-slate-200 space-y-1">
                  <div className="flex justify-between">
                    <span className="font-semibold text-brand-700">{tk.id}</span>
                    <Badge tone={tk.status === 'Resolved' ? 'emerald' : 'amber'}>{tk.status}</Badge>
                  </div>
                  <div className="font-medium text-slate-900">{tk.subject}</div>
                  <div className="text-slate-500">{tk.business} · {tk.createdAt}</div>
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
