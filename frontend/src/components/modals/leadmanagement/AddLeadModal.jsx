import { Button, Form, Input, Modal, Select, Textarea } from '@/components/elements'
import { ChevronDown, Plus } from 'lucide-react'
import { getLeadStatuses } from '@/utils/entities/leadUtils'

const LEAD_STATUSES = getLeadStatuses()

export function AddLeadModal({
  leadSources,
  setLeadSources,
  newSourceInput,
  setNewSourceInput,
  sourceDropdownOpen,
  setSourceDropdownOpen,
  addOpen,
  setAddOpen,
  formError,
  form,
  setForm,
  handleAdd,
}) {
  return (
    <Modal open={addOpen} onClose={() => setAddOpen(false)} title="Add SaaS Lead">
      <Form onSubmit={handleAdd} className="stack-md">
        {formError && (
          <div className="text-small bg-danger-50 text-danger-700 rounded-3 p-3-border-danger-200">
            {formError}
          </div>
        )}
        <div className="grid-1 gap-3 form-grid">
          <Input
            label="Business Name"
            value={form.businessName}
            onChange={(e) => setForm({ ...form, businessName: e.target.value })}
            required
          />
          <Input
            label="Contact Person"
            value={form.contactPerson}
            onChange={(e) => setForm({ ...form, contactPerson: e.target.value })}
            required
          />
        </div>
        <div className="grid-1 gap-3 form-grid">
          <Input
            label="Email"
            type="email"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            required
          />
          <Input
            label="Phone"
            value={form.phone}
            onChange={(e) => setForm({ ...form, phone: e.target.value })}
          />
        </div>
        <div className="grid-1 align-top gap-3 leads-lead-source-grid">
          <div className="field-stack anchor">
            <label className="text-small block text-semibold text-body-2">Lead Source</label>
            <Button
              variant="plain"
              onClick={() => setSourceDropdownOpen((o) => !o)}
              className="row text-body rounded-3-border between full-width leads-source-dropdown-open-button"
            >
              <span className="ellipsis">{form.leadSource || 'Select source'}</span>
              <ChevronDown
                className={`leads-chevron-down-icon ${
                  sourceDropdownOpen ? 'flipped' : ''
                }`}
              />
            </Button>
            {sourceDropdownOpen && (
              <div className="rounded-4-border overflow-hidden mt-1-5 bg-surface absolute leads-add-box">
                <div className="stack-0-5 overflow-y-auto p-1-5 leads-stack">
                  {leadSources.map((src) => {
                    const selected = src === form.leadSource
                    return (
                      <Button
                        key={src}
                        variant="plain"
                        onClick={() => {
                          setForm((prev) => ({ ...prev, leadSource: src }))
                          setSourceDropdownOpen(false)
                        }}
                        className={`leads-src-button ${
                          selected
                            ? 'leads-src-button-selected'
                            : 'menu-idle'
                        }`}
                      >
                        {src}
                      </Button>
                    )
                  })}
                </div>
                <div className="row bg-surface-muted-70 gap-2 border-top-light p-2">
                  <Input
                    bare
                    size="small"
                    value={newSourceInput}
                    onChange={(e) => setNewSourceInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault()
                        const clean = newSourceInput.trim()
                        if (!clean) return
                        if (!leadSources.some((s) => s.toLowerCase() === clean.toLowerCase())) {
                          setLeadSources((prev) => [...prev, clean])
                        }
                        setForm((prev) => ({ ...prev, leadSource: clean }))
                        setNewSourceInput('')
                        setSourceDropdownOpen(false)
                      }
                    }}
                    placeholder="Enter new item"
                    className="fill-space"
                  />
                  <Button
                    disabled={!newSourceInput.trim()}
                    onClick={() => {
                      const clean = newSourceInput.trim()
                      if (!clean) return
                      if (!leadSources.some((s) => s.toLowerCase() === clean.toLowerCase())) {
                        setLeadSources((prev) => [...prev, clean])
                      }
                      setForm((prev) => ({ ...prev, leadSource: clean }))
                      setNewSourceInput('')
                      setSourceDropdownOpen(false)
                    }}
                    variant="secondary"
                    size="sm"
                    className="keep-size"
                    leftIcon={<Plus className="icon-sm" />}
                  >
                    Add
                  </Button>
                </div>
              </div>
            )}
          </div>
          <Select
            label="Status"
            value={form.status}
            onChange={(e) => setForm({ ...form, status: e.target.value })}
            options={LEAD_STATUSES.filter((s) => s !== 'Converted').map((s) => ({ value: s, label: s }))}
          />
          <Input
            label="Follow-Up Date"
            type="date"
            value={form.followUpDate}
            onChange={(e) => setForm({ ...form, followUpDate: e.target.value })}
          />
        </div>
        <Textarea
          label="Remarks"
          value={form.remarks}
          onChange={(e) => setForm({ ...form, remarks: e.target.value })}
          rows={2}
        />
        <div className="justify-end flex-gap-2">
          <Button variant="secondary" type="button" onClick={() => setAddOpen(false)}>
            Cancel
          </Button>
          <Button variant="primary" type="submit">
            Save Lead
          </Button>
        </div>
      </Form>
    </Modal>
  )
}
