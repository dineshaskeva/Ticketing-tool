import { Button, Form, Input, Modal, Select, Textarea } from '@/components/elements'
import { updateTicket } from '@/redux/slices/ticketsSlice'

export function PortalEditTicketModal({
  dispatch,
  adminDepartments,
  editTicketTarget,
  setEditTicketTarget,
}) {
  return (
    <Modal
      open={Boolean(editTicketTarget)}
      onClose={() => setEditTicketTarget(null)}
      title={`Edit Ticket ${editTicketTarget?.id || ''}`}
      description="Update ticket subject, department, priority, or description."
      size="md"
    >
      {editTicketTarget && (
        <Form
          onSubmit={(e) => {
            e.preventDefault()
            if (!editTicketTarget.title.trim()) return
            dispatch(updateTicket(editTicketTarget.id, {
              title: editTicketTarget.title.trim(),
              description: editTicketTarget.description.trim(),
              department: editTicketTarget.department,
              category: editTicketTarget.department,
              priority: editTicketTarget.priority,
            }))
            setEditTicketTarget(null)
          }}
          className="stack-md"
        >
          <div>
            <label className="text-small block text-semibold text-body-2 mb-1">Subject</label>
            <Input
              bare
              value={editTicketTarget.title}
              onChange={(e) =>
                setEditTicketTarget({ ...editTicketTarget, title: e.target.value })
              }
              className="full-width"
              required
            />
          </div>
          <div className="grid-1 gap-3 form-grid">
            <div>
              <label className="text-small block text-semibold text-body-2 mb-1">
                Department
              </label>
              <Select
                bare
                value={editTicketTarget.department}
                onChange={(e) =>
                  setEditTicketTarget({ ...editTicketTarget, department: e.target.value })
                }
                className="full-width"
              >
                {adminDepartments.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <label className="text-small block text-semibold text-body-2 mb-1">Priority</label>
              <Select
                bare
                value={editTicketTarget.priority}
                onChange={(e) =>
                  setEditTicketTarget({ ...editTicketTarget, priority: e.target.value })
                }
                className="full-width"
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
              </Select>
            </div>
          </div>
          <div>
            <label className="text-small block text-semibold text-body-2 mb-1">
              Description
            </label>
            <Textarea
              bare
              rows={4}
              value={editTicketTarget.description}
              onChange={(e) =>
                setEditTicketTarget({ ...editTicketTarget, description: e.target.value })
              }
              className="full-width"
            />
          </div>
          <div className="justify-end flex-gap-2">
            <Button variant="secondary" type="button" onClick={() => setEditTicketTarget(null)}>
              Cancel
            </Button>
            <Button variant="primary" type="submit">
              Save Changes
            </Button>
          </div>
        </Form>
      )}
    </Modal>
  )
}
