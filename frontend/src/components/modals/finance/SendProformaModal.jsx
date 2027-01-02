import { Button, Checkbox, Input, Modal } from '@/components/elements'
import { Download, FileText, Mail, MessageSquare, Send, Share2 } from 'lucide-react'
import { addToast } from '@/redux/slices/toastsSlice'

export function SendProformaModal({
  onSendProforma,
  onPrint,
  dispatch,
  doc,
  sendOpen,
  setSendOpen,
  sendEmailOn,
  setSendEmailOn,
  sendToEmail,
  setSendToEmail,
  sendCc,
  setSendCc,
  sendSubject,
  setSendSubject,
  sendWaOn,
  setSendWaOn,
  sendWaPhone,
  setSendWaPhone,
  subtotal,
  taxable,
  total,
}) {
  return (
    <Modal
      open={sendOpen}
      onClose={() => setSendOpen(false)}
      title={`Send proforma ${doc.proformaNumber}`}
      size="md"
      footer={
        <div className="justify-end flex-gap-2">
          <Button variant="secondary" onClick={() => setSendOpen(false)}>
            Cancel
          </Button>
          <Button
            leftIcon={<Send className="icon-sm" />}
            onClick={() => {
              setSendOpen(false)
              const sent = onSendProforma?.({
                ...doc,
                subtotal,
                taxable,
                total,
                sendToEmail,
              })
              if (sent === false) return
              dispatch(addToast({
                title: `Proforma ${doc.proformaNumber} sent`,
                message: sendEmailOn
                  ? `Dispatched to ${sendToEmail}`
                  : `Dispatched via WhatsApp (${sendWaPhone})`,
                type: 'success',
              }))
            }}
          >
            Send proforma
          </Button>
        </div>
      }
    >
      <div className="stack-md text-small">
        <div className="row rounded-3-border between bg-surface-muted-70 p-3">
          <div className="row gap-3">
            <div className="row size-9-justify-center bg-danger-50 text-danger-600 rounded-2 proforma-invoice-studio-icon-box">
              <FileText className="icon-md" />
            </div>
            <div>
              <div className="text-semibold text-strong-2">
                Proforma {doc.proformaNumber.replace(/\//g, '-')}.pdf
              </div>
              <div className="text-11px text-muted">PDF · 1 page</div>
            </div>
          </div>
          <div className="row gap-1-5">
            <Button
              variant="plain"
              onClick={onPrint}
              className="rounded-full clickable border p-2 proforma-invoice-studio-button-2"
            >
              <Download className="icon-sm text-secondary" />
            </Button>
            <Button
              variant="plain"
              onClick={() =>
                dispatch(addToast({ title: 'Share link copied', message: doc.proformaNumber, type: 'info' }))
              }
              className="rounded-full clickable border p-2 proforma-invoice-studio-button-2"
            >
              <Share2 className="icon-sm text-secondary" />
            </Button>
          </div>
        </div>

        {/* Email */}
        <div className="stack-sm-tight rounded-3 p-3-5 border-success-200 proforma-invoice-studio-mail-panel">
          <Checkbox className="bold text-strong-2" checked={sendEmailOn} onChange={setSendEmailOn}>
<span className="inline-row gap-2">
<Mail className="icon-md text-body-2" />
            E-mail
</span>
</Checkbox>
          {sendEmailOn && (
            <div className="divided-list rounded-3-border bg-surface">
              <div className="row gap-3 p-2x3">
                <span className="text-muted proforma-invoice-studio-label">From</span>
                <span className="medium text-body-2">Admin</span>
              </div>
              <div className="row gap-3 p-2x3">
                <span className="text-muted proforma-invoice-studio-label">To</span>
                <Input
                  bare
                  variant="borderless"
                  type="email"
                  value={sendToEmail}
                  onChange={(e) => setSendToEmail(e.target.value)}
                  className="fill-space text-strong-2 focus-no-outline"
                />
              </div>
              <div className="row gap-3 p-2x3">
                <span className="text-muted proforma-invoice-studio-label">CC</span>
                <Input
                  bare
                  variant="borderless"
                  placeholder="Add CC — type an e-mail"
                  value={sendCc}
                  onChange={(e) => setSendCc(e.target.value)}
                  className="fill-space text-body-2 focus-no-outline"
                />
              </div>
              <div className="row gap-3 p-2x3">
                <span className="text-muted proforma-invoice-studio-label">Subject</span>
                <Input
                  bare
                  variant="borderless"
                  value={sendSubject}
                  onChange={(e) => setSendSubject(e.target.value)}
                  className="fill-space text-strong-2 focus-no-outline"
                />
              </div>
            </div>
          )}
        </div>

        {/* WhatsApp */}
        <div className="stack-xs rounded-3-border p-3-5">
          <Checkbox className="bold text-strong-2" checked={sendWaOn} onChange={setSendWaOn}>
<span className="inline-row gap-2">
<MessageSquare className="icon-md text-body-2" />
            WhatsApp
</span>
</Checkbox>
          {sendWaOn && (
            <Input
              bare
              size="small"
              value={sendWaPhone}
              onChange={(e) => setSendWaPhone(e.target.value)}
              className="full-width"
            />
          )}
        </div>
      </div>
    </Modal>
  )
}
