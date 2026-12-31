import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowLeft, Check, Copy, MailCheck, Plus, Search } from 'lucide-react'
import { TicketForm } from '@/components/elements/TicketForm'
import { Badge, Button, ConfettiCheck, PriorityBadge } from '@/components/elements'
import { useDispatch } from 'react-redux'
import { addToast } from '@/redux/slices/toastsSlice'
import { SLA_LABEL } from '@/utils/domain/sla'

export default function RaiseTicketPage() {
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const [createdTicket, setCreatedTicket] = useState(null)
  const [copied, setCopied] = useState(false)

  const handleCopy = () => {
    if (!createdTicket) return
    navigator.clipboard?.writeText(createdTicket.id)
    setCopied(true)
    dispatch(addToast({ title: `Copied ${createdTicket.id}`, type: 'info' }))
    setTimeout(() => setCopied(false), 1800)
  }

  if (createdTicket) {
    const cleanId = createdTicket.id.replace('#', '')
    return (
      <div className="pt-8-pb-8 push-right-mr-auto raise-ticket-acknowledgement-sent-block">
        <div className="stack-xl rounded-4-border bg-surface-shadow text-center p-8">
          <div className="pt-2">
            <ConfettiCheck size="lg" />
          </div>

          <div className="stack-xs">
            <Badge tone="emerald">
              <MailCheck className="icon-sm" /> Acknowledgement sent
            </Badge>
            <h1 className="page-title-soft">
              Your support ticket has been created
            </h1>
            <p className="text-body text-secondary">
              Save your ticket reference below to track live updates and replies.
            </p>
          </div>

          <div className="stack-sm rounded-3-border p-5 bg-surface-muted">
            <div className="text-small text-muted medium caps">
              Ticket Reference ID
            </div>
            <div className="row gap-3 justify-center">
              <span className="text-primary mono-bold tracking-0-025em text-4xl">
                {createdTicket.id}
              </span>
              <Button
                size="sm"
                variant="secondary"
                leftIcon={copied ? <Check className="icon-sm text-success-600" /> : <Copy className="icon-sm" />}
                onClick={handleCopy}
              >
                {copied ? 'Copied' : 'Copy'}
              </Button>
            </div>
            <div className="row gap-2-pt-1 justify-center">
              <PriorityBadge priority={createdTicket.priority} />
              <span className="text-small text-muted">
                Expected SLA: {SLA_LABEL[createdTicket.priority]}
              </span>
            </div>
          </div>

          <div className="row gap-3 pt-2 justify-center column raise-ticket-track-ticket-column">
            <Button
              size="lg"
              leftIcon={<Search className="icon-md" />}
              onClick={() => navigate(`/track/${cleanId}`)}
              className="raise-ticket-navigate-button"
            >
              Track Ticket
            </Button>
            <Button
              size="lg"
              variant="secondary"
              leftIcon={<Plus className="icon-md" />}
              onClick={() => setCreatedTicket(null)}
              className="raise-ticket-navigate-button"
            >
              Create Another
            </Button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="stack-xl">
      <div className="row between gap-4">
        <div>
          <Button
            variant="plain"
            onClick={() => navigate('/customer')}
            className="inline-row text-small text-muted gap-1-5 medium raise-ticket-navigate-button-2"
          >
            <ArrowLeft className="icon-sm" /> Back to Dashboard
          </Button>
          <h1 className="page-title-soft">Create Ticket</h1>
          <p className="text-body text-secondary mt-1">
            Fill out Ticket Information, Additional Information, and attachments below.
          </p>
        </div>
      </div>

      <TicketForm mode="customer" onSuccess={setCreatedTicket} onCancel={() => navigate('/customer')} />
    </div>
  )
}
