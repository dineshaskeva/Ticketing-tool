import { Button, Modal } from '@/components/elements'
import { ChevronLeft, ChevronRight, FileText } from 'lucide-react'

export function AttachmentPreviewModal({ lightboxIdx, setLightboxIdx, ticket }) {
  return (
    <Modal
      open={lightboxIdx !== null && Boolean(ticket?.attachments?.[lightboxIdx])}
      onClose={() => setLightboxIdx(null)}
      title={ticket?.attachments?.[lightboxIdx]?.name || 'Attachment Preview'}
      description={
        ticket?.attachments?.length
          ? `File ${lightboxIdx + 1} of ${ticket.attachments.length}`
          : ''
      }
      size="md"
      footer={
        <div className="row between full-width">
          <div className="row gap-1-5">
            <Button
              size="sm"
              variant="secondary"
              disabled={!lightboxIdx}
              onClick={() => setLightboxIdx((i) => Math.max(0, i - 1))}
              leftIcon={<ChevronLeft className="icon-sm" />}
            >
              Prev
            </Button>
            <Button
              size="sm"
              variant="secondary"
              disabled={
                !ticket?.attachments || lightboxIdx >= ticket.attachments.length - 1
              }
              onClick={() =>
                setLightboxIdx((i) =>
                  Math.min((ticket?.attachments?.length || 1) - 1, i + 1)
                )
              }
              rightIcon={<ChevronRight className="icon-sm" />}
            >
              Next
            </Button>
          </div>
          <Button variant="secondary" onClick={() => setLightboxIdx(null)}>
            Close Preview
          </Button>
        </div>
      }
    >
      {ticket?.attachments?.[lightboxIdx] && (
        <div className="stack-sm-tight p-6 rounded-3 text-center ticket-drawer-name-panel">
          <div className="ticket-drawer-icon-box">
            <FileText className="icon-xl" />
          </div>
          <p className="text-body semibold-ink">
            {ticket.attachments[lightboxIdx].name}
          </p>
          <p className="text-small text-secondary">
            Size: {ticket.attachments[lightboxIdx].size} • Type:{' '}
            {ticket.attachments[lightboxIdx].type}
          </p>
        </div>
      )}
    </Modal>
  )
}
