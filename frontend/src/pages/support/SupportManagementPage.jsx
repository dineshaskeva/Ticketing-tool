import { useMemo, useState } from 'react'
import {
  CheckCircle2,
  Eye,
  MoreVertical,
  Search,
  Send,
  UserPlus,
} from 'lucide-react'
import {
  Badge,
  Button,
  ConfirmDialog,
  Drawer,
  Dropdown,
  Form,
  Input,
  Select,
  Table,
  Textarea,
} from '@/components/elements'
import { useDispatch, useSelector } from 'react-redux'
import {
  addSupportTicketReply,
  assignSupportEmployee,
  resolveSupportTicket,
  updateSupportTicketStatus,
} from '@/redux/slices/platformSlice'

const PAGE_SIZE = 6

export default function SupportManagementPage() {
  const dispatch = useDispatch()
  const supportTickets = useSelector((s) => s.platform.supportTickets)
  const supportEmployees = useSelector((s) => s.platform.supportEmployees)

  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('All')
  const [page, setPage] = useState(1)

  const [activeTicketId, setActiveTicketId] = useState(null)
  const [replyBody, setReplyBody] = useState('')
  const [assignEmpId, setAssignEmpId] = useState('')
  const [resolveTarget, setResolveTarget] = useState(null)

  const activeTicket = useMemo(
    () => supportTickets.find((t) => t.id === activeTicketId) || null,
    [supportTickets, activeTicketId]
  )

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return supportTickets.filter((t) => {
      if (statusFilter !== 'All' && t.status !== statusFilter) return false
      if (!q) return true
      return (
        t.id.toLowerCase().includes(q) ||
        t.subject.toLowerCase().includes(q) ||
        t.business.toLowerCase().includes(q) ||
        t.requestedBy.toLowerCase().includes(q)
      )
    })
  }, [supportTickets, search, statusFilter])

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const safePage = Math.min(page, totalPages)
  const paged = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE)

  const activeEmployees = useMemo(
    () => (supportEmployees || []).filter((e) => e.status === 'active'),
    [supportEmployees]
  )

  const handleReply = (e) => {
    e.preventDefault()
    if (!activeTicket || !replyBody.trim()) return
    dispatch(addSupportTicketReply(activeTicket.id, replyBody))
    setReplyBody('')
  }

  return (
    <div className="stack-lg">
      <div>
        <div className="text-small text-muted mb-1">
          Super Admin <span className="text-pale dot-separator">/</span> Platform Support{' '}
          <span className="text-pale dot-separator">/</span>{' '}
          <span className="medium text-title">ASKEVA Platform Support</span>
        </div>
        <h1 className="page-title">
          ASKEVA Platform Support
        </h1>
        <p className="text-body text-muted mt-0-5">
          Software support tickets raised by Business Owners for the ASKEVA Ticketing Tool platform
        </p>
      </div>

      {/* Filter Bar */}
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
            placeholder="Search ticket ID, business, owner, or subject..."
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
          <option value="All">All Statuses</option>
          <option value="Open">Open</option>
          <option value="In Progress">In Progress</option>
          <option value="Resolved">Resolved</option>
        </Select>
      </div>

      {/* Table */}
      <div className="table-card">
        <div className="table-scroll">
          <Table
            columns={[
              {
                key: 'id',
                label: 'ID',
                headerClassName: 'data-cell',
                className: 'nowrap text-semibold data-cell text-primary-dark',
                render: (tk) => tk.id,
              },
              {
                key: 'business_owner',
                label: <>Business &amp; Owner</>,
                headerClassName: 'data-cell',
                className: 'data-cell',
                render: (tk) => (
                  <><div className="text-semibold text-strong-2">{tk.business}</div>
                  <div className="text-muted">{tk.requestedBy} · {tk.createdAt}</div></>
                ),
              },
              {
                key: 'subject_category',
                label: <>Subject &amp; Category</>,
                headerClassName: 'data-cell',
                className: 'data-cell',
                render: (tk) => (
                  <><div className="text-medium-weight-strong">{tk.subject}</div>
                  <div className="text-muted">{tk.category || 'Platform Software'}</div></>
                ),
              },
              {
                key: 'priority',
                label: 'Priority',
                headerClassName: 'data-cell',
                className: 'nowrap data-cell',
                render: (tk) => (
                  <Badge tone={tk.priority === 'HIGH' ? 'rose' : tk.priority === 'MEDIUM' ? 'amber' : 'sky'}>
                    {tk.priority}
                  </Badge>
                ),
              },
              {
                key: 'assigned_employee',
                label: 'Assigned Employee',
                headerClassName: 'data-cell',
                className: 'nowrap medium data-cell text-title',
                render: (tk) => tk.assignedEmployee || 'Unassigned',
              },
              {
                key: 'status',
                label: 'Status',
                headerClassName: 'data-cell',
                className: 'nowrap data-cell',
                render: (tk) => (
                  <Badge tone={tk.status === 'Resolved' ? 'emerald' : tk.status === 'In Progress' ? 'indigo' : 'amber'}>
                    {tk.status}
                  </Badge>
                ),
              },
              {
                key: 'actions',
                label: 'Actions',
                headerClassName: 'text-right data-cell',
                className: 'text-right nowrap data-cell',
                render: (tk) => (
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
                        label: 'View Ticket & Conversation',
                        icon: <Eye className="icon-md" />,
                        onClick: () => {
                          setAssignEmpId(tk.assignedEmployeeId || activeEmployees[0]?.id || '')
                          setActiveTicketId(tk.id)
                        },
                      },
                      tk.status !== 'Resolved' && {
                        label: 'Mark Resolved',
                        icon: <CheckCircle2 className="icon-md" />,
                        onClick: () => setResolveTarget(tk),
                      },
                    ].filter(Boolean)}
                  />
                ),
              },
            ]}
            data={paged}
            rowKey="id"
            emptyText="No platform support tickets found."
            headerRowClassName="text-small-semibold-body-2 askeva-table-head"
            className="text-small"
          />
        </div>

        <div className="row text-small text-muted between p-3x5 table-footer">
          <span>Showing {paged.length} of {filtered.length} ticket(s)</span>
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

      {/* Ticket Detail & Conversation Drawer */}
      <Drawer
        open={Boolean(activeTicket)}
        onClose={() => setActiveTicketId(null)}
        title={activeTicket ? `${activeTicket.id} — ${activeTicket.business}` : ''}
      >
        {activeTicket && (
          <div className="stack-md text-small">
            <div className="field-stack rounded-3-border p-3-5 bg-surface-muted">
              <div className="card-title-soft">{activeTicket.subject}</div>
              <div className="text-secondary">{activeTicket.description || '—'}</div>
              <div className="text-muted pad-top">
                Owner: <strong>{activeTicket.requestedBy}</strong> · Created: {activeTicket.createdAt}
              </div>
            </div>

            <div className="stack-sm rounded-3-border p-3-5-bg-surface">
              <div className="grid-1 gap-3 align-bottom support-management-grid">
                <Select
                  label="Assign Platform Support Employee"
                  value={assignEmpId}
                  onChange={(e) => setAssignEmpId(e.target.value)}
                  options={activeEmployees.map((emp) => ({
                    value: emp.id,
                    label: `${emp.name} (${emp.roleTitle})`,
                  }))}
                />
                <Select
                  label="Update Status"
                  value={activeTicket.status}
                  onChange={(e) => dispatch(updateSupportTicketStatus(activeTicket.id, e.target.value))}
                  options={[
                    { value: 'Open', label: 'Open' },
                    { value: 'In Progress', label: 'In Progress' },
                    { value: 'Resolved', label: 'Resolved' },
                  ]}
                />
              </div>
              <div className="flex support-management-assign-employee-row">
                <Button
                  size="sm"
                  variant="secondary"
                  leftIcon={<UserPlus className="icon-sm" />}
                  onClick={() => assignEmpId && dispatch(assignSupportEmployee(activeTicket.id, assignEmpId))}
                >
                  Assign Employee
                </Button>
              </div>
            </div>

            <div className="stack-xs pt-2-border-top-light">
              <div className="text-semibold-title">Conversation</div>
              <div className="stack-xs overflow-y-auto max-h-56">
                {(activeTicket.messages || []).map((m) => (
                  <div key={m.id} className="rounded-3-border p-2-5 bg-surface-muted">
                    <div className="text-semibold text-strong-2">{m.sender}</div>
                    <div className="mt-0-5 text-body-2">{m.body}</div>
                    <div className="text-faint text-10px mt-1">{m.createdAt}</div>
                  </div>
                ))}
              </div>
              <Form onSubmit={handleReply} className="stack-xs pt-2">
                <Textarea
                  value={replyBody}
                  onChange={(e) => setReplyBody(e.target.value)}
                  placeholder="Write a reply to the Business Owner..."
                  rows={2}
                />
                <Button type="submit" size="sm" leftIcon={<Send className="icon-sm" />}>
                  Send Reply &amp; Notify Owner
                </Button>
              </Form>
            </div>
          </div>
        )}
      </Drawer>

      {/* Resolve Confirmation */}
      <ConfirmDialog
        open={Boolean(resolveTarget)}
        onClose={() => setResolveTarget(null)}
        onConfirm={() => {
          if (resolveTarget) dispatch(resolveSupportTicket(resolveTarget.id))
          setResolveTarget(null)
        }}
        title={`Resolve ${resolveTarget?.id}?`}
        description="This marks the ASKEVA platform support ticket as Resolved."
        confirmLabel="Resolve Ticket"
        variant="primary"
      />
    </div>
  )
}
