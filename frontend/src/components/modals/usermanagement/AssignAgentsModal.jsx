import { Badge, Button, Checkbox, Modal } from '@/components/elements'
import { normalizeRole } from '@/utils/domain/permissions'

export function AssignAgentsModal({
  agents,
  staffBranch,
  setStaffBranch,
  selectedAgentIds,
  setSelectedAgentIds,
  saveStaffMapping,
}) {
  return (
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
      <div className="stack-xs overflow-y-auto max-h-72">
        {agents.map((a) => (
          <label key={a.id} className="row text-small rounded-3-border between p-2-5 branch-management-name-field-label-2">
            <div className="row gap-2-5">
              <Checkbox
                checked={selectedAgentIds.includes(a.id)}
                onChange={() =>
                  setSelectedAgentIds((prev) =>
                    prev.includes(a.id) ? prev.filter((id) => id !== a.id) : [...prev, a.id]
                  )
                }
              />
              <span className="text-semibold text-strong-2">{a.name}</span>
            </div>
            <Badge tone={normalizeRole(a.role, a.tier) === 'L1_AGENT' ? 'rose' : 'sky'}>
              {normalizeRole(a.role, a.tier) === 'L1_AGENT' ? 'L1' : 'L2'}
            </Badge>
          </label>
        ))}
      </div>
    </Modal>
  )
}
