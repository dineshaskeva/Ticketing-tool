import { Badge, Button, Checkbox, Form, Input, Modal, Select } from '@/components/elements'
import { createCustomRole, deleteCustomRole } from '@/redux/slices/usersSlice'
import { getRoleCapabilities } from '@/utils/entities/userUtils'

const CAPABILITIES = getRoleCapabilities()

export function CustomRolesModal({
  dispatch,
  customRoles,
  companyId,
  roleModalOpen,
  setRoleModalOpen,
  customRoleName,
  setCustomRoleName,
  customRoleScope,
  setCustomRoleScope,
  customRolePerms,
  setCustomRolePerms,
}) {
  return (
    <Modal
      open={roleModalOpen}
      onClose={() => setRoleModalOpen(false)}
      title="Custom Roles & Scoped Permissions"
      size="lg"
    >
      <div className="stack-lg">
        <Form
          onSubmit={(e) => {
            e.preventDefault()
            const res = dispatch(createCustomRole({
              companyId,
              name: customRoleName,
              scope: customRoleScope,
              permissions: customRolePerms,
            }))
            if (res?.ok) {
              setCustomRoleName('')
              setCustomRoleScope('tenant')
            }
          }}
          className="stack-sm rounded-3-border p-4 bg-surface-muted-70"
        >
          <div className="grid-1 gap-3 form-grid">
            <Input
              label="Custom Role Name *"
              value={customRoleName}
              onChange={(e) => setCustomRoleName(e.target.value)}
              placeholder="e.g., Regional Branch Lead"
              required
            />
            <Select
              label="Permission Scope"
              value={customRoleScope}
              onChange={(e) => setCustomRoleScope(e.target.value)}
              options={[
                { value: 'tenant', label: 'Tenant-wide Scope' },
                { value: 'branch', label: 'Branch-level Scope' },
                { value: 'department', label: 'Department-level Scope' },
              ]}
            />
          </div>
          <div className="grid-1 gap-2 form-grid-tight">
            {CAPABILITIES.map((cap) => (
              <Checkbox
                key={cap.key}
                className="text-small text-body-2"
                checked={Boolean(customRolePerms[cap.key])}
                onChange={() =>
                      setCustomRolePerms((prev) => ({ ...prev, [cap.key]: !prev[cap.key] }))}
              >
                {cap.label}
</Checkbox>
            ))}
          </div>
          <div className="justify-end flex">
            <Button type="submit" size="sm">Create Custom Role</Button>
          </div>
        </Form>

        <div className="stack-xs">
          {customRoles.filter((r) => r.companyId === companyId).length === 0 ? (
            <div className="text-center-muted text-small pt-4 pb-4">
              No custom roles created yet.
            </div>
          ) : (
            customRoles
              .filter((r) => r.companyId === companyId)
              .map((r) => (
                <div key={r.id} className="row text-small rounded-3-border between p-3">
                  <div>
                    <span className="bold text-strong-2">{r.name}</span>
                    <Badge tone="sky" className="user-management-scope-badge">{r.scope} scope</Badge>
                  </div>
                  <Button size="sm" variant="danger" onClick={() => dispatch(deleteCustomRole(r.id))}>
                    Delete
                  </Button>
                </div>
              ))
          )}
        </div>
      </div>
    </Modal>
  )
}
