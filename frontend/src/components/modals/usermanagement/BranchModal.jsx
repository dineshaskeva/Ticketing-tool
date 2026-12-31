import { Button, Checkbox, Form, Input, Modal } from '@/components/elements'
import { Shield } from 'lucide-react'

export function BranchModal({
  managers,
  companyDepts,
  modalOpen,
  setModalOpen,
  editingBranch,
  formError,
  name,
  setName,
  code,
  setCode,
  city,
  setCity,
  address,
  setAddress,
  managerIds,
  setManagerIds,
  departments,
  setDepartments,
  isDefault,
  setIsDefault,
  handleSave,
}) {
  return (
    <Modal
      open={modalOpen}
      onClose={() => setModalOpen(false)}
      title={editingBranch ? `Edit Branch — ${editingBranch.name}` : 'Create Branch'}
      size="lg"
    >
      <Form onSubmit={handleSave} className="stack-md">
        {formError && (
          <div className="text-small bg-danger-50 text-danger-700 rounded-3 p-3-border-danger-200">
            {formError}
          </div>
        )}
        <div className="grid-1 gap-3 form-grid">
          <Input
            label="Branch Name *"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g., Bengaluru South Hub"
            required
          />
          <Input label="Branch Code" value={code} onChange={(e) => setCode(e.target.value)} placeholder="e.g., BLR-S" />
        </div>
        <div className="grid-1 gap-3 form-grid">
          <Input label="City" value={city} onChange={(e) => setCity(e.target.value)} placeholder="e.g., Bengaluru" />
          <Input
            label="Address"
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            placeholder="Street / Area"
          />
        </div>

        <div className="field-stack">
          <div className="row text-small gap-1-5 text-semibold text-body-2">
            <Shield className="icon-sm text-primary" /> Branch Managers
          </div>
          {managers.length === 0 ? (
            <div className="text-small text-muted">No active Managers found in Team Management.</div>
          ) : (
            <div className="grid-1 gap-2 form-grid-tight">
              {managers.map((m) => (
                <label key={m.id} className="row text-small rounded-3-border p-2-5 clickable branch-management-name-field-label">
                  <Checkbox
                    checked={managerIds.includes(m.id)}
                    onChange={() =>
                      setManagerIds((prev) =>
                        prev.includes(m.id) ? prev.filter((id) => id !== m.id) : [...prev, m.id]
                      )
                    }
                  />
                  <span className="medium text-title">{m.name}</span>
                </label>
              ))}
            </div>
          )}
        </div>

        <div className="field-stack">
          <div className="text-small text-semibold text-body-2">Assigned Departments</div>
          <div className="half-grid-tight branch-management-grid-2">
            {companyDepts.map((dept) => (
              <label key={dept} className="row text-small rounded-3-border clickable gap-2 branch-management-dept-field-label">
                <Checkbox
                  checked={departments.includes(dept)}
                  onChange={() =>
                    setDepartments((prev) =>
                      prev.includes(dept) ? prev.filter((d) => d !== dept) : [...prev, dept]
                    )
                  }
                />
                <span className="text-body-2">{dept}</span>
              </label>
            ))}
          </div>
        </div>

        <label className="row text-small rounded-3-border clickable bg-surface-muted-70 branch-management-set-default-branch-field-label">
          <Checkbox checked={isDefault} onChange={() => setIsDefault((v) => !v)} />
          <span className="text-semibold-title">
            Set as Default Branch (used when a customer has no explicit branch mapping)
          </span>
        </label>

        <div className="justify-end flex-gap-2 pt-2">
          <Button variant="secondary" type="button" onClick={() => setModalOpen(false)}>
            Cancel
          </Button>
          <Button type="submit">{editingBranch ? 'Save Branch' : 'Create Branch'}</Button>
        </div>
      </Form>
    </Modal>
  )
}
