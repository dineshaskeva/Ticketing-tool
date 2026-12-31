import { Button, FilePicker, Form, Input, Modal, Select, Textarea } from '@/components/elements'
import { CheckCircle2, FileText, Sparkles, Upload, X } from 'lucide-react'

export function PortalRaiseTicketModal({
  navigate,
  activeCompany,
  adminDepartments,
  setLookupId,
  raiseModalOpen,
  setRaiseModalOpen,
  formTitle,
  setFormTitle,
  formDept,
  setFormDept,
  formTestField,
  setFormTestField,
  formOptDept,
  setFormOptDept,
  formDocs,
  setFormDocs,
  formDescription,
  setFormDescription,
  submitting,
  createdTicketId,
  handlePortalDocUpload,
  handleRaiseSubmit,
}) {
  return (
    <Modal
      open={raiseModalOpen}
      onClose={() => setRaiseModalOpen(false)}
      title={createdTicketId ? 'Ticket Raised Successfully' : 'Raise a Support Ticket'}
      description={
        createdTicketId
          ? 'Save your reference ID to track live status anytime — no login needed.'
          : `Create a support request for ${activeCompany.name}.`
      }
      size="md"
    >
      {createdTicketId ? (
        <div className="stack-md pt-4 pb-4 text-center">
          <div className="row rounded-full text-primary-dark justify-center push-right-mr-auto public-support-portal-icon-box-5">
            <CheckCircle2 className="size-8" />
          </div>
          <div>
            <div className="text-small text-muted bold caps">
              Reference ID
            </div>
            <div className="mt-1 text-primary-dark code-text extrabold text-4xl">
              {createdTicketId}
            </div>
          </div>
          <p className="text-small text-secondary push-right-mr-auto max-w-96">
            An automatic acknowledgement has been recorded and our team will respond based on your
            priority SLA.
          </p>
          <div className="row gap-3 pt-2 justify-center">
            <Button
              variant="primary"
              onClick={() => {
                setRaiseModalOpen(false)
                setLookupId(createdTicketId)
                navigate('/portal/tickets')
              }}
            >
              Track My Ticket
            </Button>
            <Button variant="secondary" onClick={() => setRaiseModalOpen(false)}>
              Done
            </Button>
          </div>
        </div>
      ) : (
        <Form onSubmit={handleRaiseSubmit} className="stack-md">
          <div>
            <label className="text-small block text-semibold text-body-2 mb-1">
              Description <span className="required-mark">*</span>
            </label>
            <Textarea
              bare
              rows={4}
              maxLength={600}
              value={formDescription}
              onChange={(e) => setFormDescription(e.target.value)}
              placeholder="Description"
              required
              className="full-width"
            />
            <div className="text-right text-11px text-muted mt-1">
              {formDescription.length} / 600
            </div>
          </div>

          <div>
            <label className="text-small block text-semibold text-body-2 mb-1">
              Subject <span className="required-mark">*</span>
            </label>
            <Input
              bare
              value={formTitle}
              onChange={(e) => setFormTitle(e.target.value)}
              placeholder="Subject"
              required
              className="full-width"
            />
          </div>

          {/* Document (Optional) */}
          <div className="field-stack">
            <div className="text-small text-semibold text-body-2">Document (Optional)</div>
            <p className="text-11px text-muted">
              Add up to 3 documents. Max file size 10 MB.
            </p>
            <FilePicker
              size="sm"
              leftIcon={<Upload className="icon-md" />}
              multiple
              accept="image/*,.pdf,.doc,.docx,.txt"
              onChange={handlePortalDocUpload}
              disabled={formDocs.length >= 3}
            >
              Upload document
            </FilePicker>
            {formDocs.length > 0 && (
              <div className="flex-gap-2 wrap-pt-1">
                {formDocs.map((doc, idx) => (
                  <span
                    key={`${doc.name}-${idx}`}
                    className="inline-row text-11px rounded-2-border gap-1-5 bg-surface-subtle public-support-portal-name-label"
                  >
                    <FileText className="icon-xs text-00a884" />
                    <span className="ellipsis public-support-portal-name-label-2">{doc.name}</span>
                    <Button
                      variant="plain"
                      onClick={() => setFormDocs((prev) => prev.filter((_, i) => i !== idx))}
                      className="text-muted hover-danger-600 clickable"
                    >
                      <X className="icon-xs" />
                    </Button>
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* Department (Synced from Admin side, NO search/add) */}
          <div>
            <label className="text-small block text-semibold text-body-2 mb-1">Department</label>
            <Select
              bare
              value={formDept || adminDepartments[0] || ''}
              onChange={(e) => setFormDept(e.target.value)}
              className="full-width"
            >
              {adminDepartments.map((dept) => (
                <option key={dept} value={dept}>
                  {dept}
                </option>
              ))}
            </Select>
          </div>

          <div className="grid-1 gap-3 form-grid">
            <div>
              <label className="text-small block text-semibold text-body-2 mb-1">Test field</label>
              <Input
                bare
                value={formTestField}
                onChange={(e) => setFormTestField(e.target.value)}
                placeholder="Test field"
                className="full-width"
              />
            </div>
            <div>
              <label className="text-small block text-semibold text-body-2 mb-1">
                dept (Optional)
              </label>
              <Input
                bare
                value={formOptDept}
                onChange={(e) => setFormOptDept(e.target.value)}
                placeholder="dept (Optional)"
                className="full-width"
              />
            </div>
          </div>

          <div className="row justify-end pt-2 gap-2-5">
            <Button variant="secondary" type="button" onClick={() => setRaiseModalOpen(false)}>
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={submitting}
              variant="primary"
              leftIcon={<Sparkles className="icon-md keep-size" />}
            >
              {submitting ? 'Submitting...' : 'Submit Ticket'}
            </Button>
          </div>
        </Form>
      )}
    </Modal>
  )
}
