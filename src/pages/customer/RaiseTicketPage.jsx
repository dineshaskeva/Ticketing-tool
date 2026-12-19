import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowLeft, Check, Copy, MailCheck, Plus, Search } from 'lucide-react'
import { TicketForm } from '@/components/tickets/TicketForm'
import { Badge, Button, ConfettiCheck, PriorityBadge } from '@/components/ui'
import { useToastStore } from '@/store/toastStore'
import { SLA_LABEL } from '@/utils/sla'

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
      <div className="max-w-xl mx-auto py-8">
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-8 text-center space-y-6">
          <div className="pt-2">
            <ConfettiCheck size="lg" />
          </div>

          <div className="space-y-2">
            <Badge tone="emerald">
              <MailCheck className="w-3.5 h-3.5" /> Acknowledgement sent
            </Badge>
            <h1 className="text-2xl font-semibold text-slate-900">
              Your support ticket has been raised
            </h1>
            <p className="text-sm text-slate-600">
              Save your ticket reference below to track live updates and replies.
            </p>
          </div>

          <div className="p-5 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
            <div className="text-xs font-medium text-slate-500 uppercase tracking-wider">
              Ticket Reference ID
            </div>
            <div className="flex items-center justify-center gap-3">
              <span className="text-3xl font-bold font-mono text-brand-600 tracking-tight">
                {createdTicket.id}
              </span>
              <Button
                size="sm"
                variant="secondary"
                leftIcon={copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                onClick={handleCopy}
              >
                {copied ? 'Copied' : 'Copy'}
              </Button>
            </div>
            <div className="flex items-center justify-center gap-2 pt-1">
              <PriorityBadge priority={createdTicket.priority} />
              <span className="text-xs text-slate-500">
                Expected SLA: {SLA_LABEL[createdTicket.priority]}
              </span>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
            <Button
              size="lg"
              leftIcon={<Search className="w-4 h-4" />}
              onClick={() => navigate(`/track/${cleanId}`)}
              className="w-full sm:w-auto"
            >
              Track Ticket
            </Button>
            <Button
              size="lg"
              variant="secondary"
              leftIcon={<Plus className="w-4 h-4" />}
              onClick={() => setCreatedTicket(null)}
              className="w-full sm:w-auto"
            >
              Raise Another
            </Button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <button
            type="button"
            onClick={() => navigate('/customer')}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-900 mb-2"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Back to My Tickets
          </button>
          <h1 className="text-2xl font-semibold text-slate-900">Raise a Support Ticket</h1>
          <p className="text-sm text-slate-600 mt-1">
            Tell us what you need help with and we will route it to the right specialist.
          </p>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6">
        <TicketForm mode="customer" onSuccess={setCreatedTicket} onCancel={() => navigate('/customer')} />
      </div>
    </div>
  )
}
