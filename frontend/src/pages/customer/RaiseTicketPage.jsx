import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowLeft, Check, Copy, MailCheck, Plus, Search } from 'lucide-react'
import { TicketForm } from '@/components/forms/TicketForm'
import { Badge, Button, ConfettiCheck, PriorityBadge } from '@/components/ui'
import { useToastStore } from '@/store/toastStore'
import { SLA_LABEL } from '@/utils/domain/sla'

export default function RaiseTicketPage() {
  const navigate = useNavigate()
  const addToast = useToastStore((s) => s.addToast)
  const [createdTicket, setCreatedTicket] = useState(null)
  const [copied, setCopied] = useState(false)

  const handleCopy = () => {
    if (!createdTicket) return
    navigator.clipboard?.writeText(createdTicket.id)
    setCopied(true)
    addToast({ title: `Copied ${createdTicket.id}`, type: 'info' })
    setTimeout(() => setCopied(false), 1800)
  }

  if (createdTicket) {
    const cleanId = createdTicket.id.replace('#', '')
    return (
      <div className="raise-ticket-acknowledgement-sent-block">
        <div className="raise-ticket-acknowledgement-sent-card">
          <div className="raise-ticket-block">
            <ConfettiCheck size="lg" />
          </div>

          <div className="stack-xs">
            <Badge tone="emerald">
              <MailCheck className="icon-sm" /> Acknowledgement sent
            </Badge>
            <h1 className="page-title-soft">
              Your support ticket has been created
            </h1>
            <p className="text-medium-secondary">
              Save your ticket reference below to track live updates and replies.
            </p>
          </div>

          <div className="raise-ticket-reference-id-panel">
            <div className="raise-ticket-reference-id-text">
              Ticket Reference ID
            </div>
            <div className="raise-ticket-id-row">
              <span className="raise-ticket-id-label">
                {createdTicket.id}
              </span>
              <Button
                size="sm"
                variant="secondary"
                leftIcon={copied ? <Check className="icon-sm-success" /> : <Copy className="icon-sm" />}
                onClick={handleCopy}
              >
                {copied ? 'Copied' : 'Copy'}
              </Button>
            </div>
            <div className="raise-ticket-expected-sla-row">
              <PriorityBadge priority={createdTicket.priority} />
              <span className="text-small-muted">
                Expected SLA: {SLA_LABEL[createdTicket.priority]}
              </span>
            </div>
          </div>

          <div className="raise-ticket-track-ticket-column">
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
      <div className="bar-gap-wide">
        <div>
          <button
            type="button"
            onClick={() => navigate('/customer')}
            className="raise-ticket-navigate-button-2"
          >
            <ArrowLeft className="icon-sm" /> Back to Dashboard
          </button>
          <h1 className="page-title-soft">Create Ticket</h1>
          <p className="page-subtitle-spaced">
            Fill out Ticket Information, Additional Information, and attachments below.
          </p>
        </div>
      </div>

      <TicketForm mode="customer" onSuccess={setCreatedTicket} onCancel={() => navigate('/customer')} />
    </div>
  )
}
