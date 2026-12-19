import { useEffect, useState } from 'react'
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
} from '@dnd-kit/core'
import { CSS } from '@dnd-kit/utilities'
import { Building2, Mail, Phone, Plus } from 'lucide-react'
import {
  Badge,
  Button,
  ConfettiCheck,
  Drawer,
  Input,
  Modal,
  Select,
  Skeleton,
  Textarea,
} from '@/components/ui'
import { useFinanceStore } from '@/store/financeStore'
import { useUserStore } from '@/store/userStore'
import { cn } from '@/utils/cn'
import { formatINR } from '@/utils/formatters'

const STAGES = [
  { key: 'Lead', borderTop: 'border-t-blue-500' },
  { key: 'Demo', borderTop: 'border-t-sky-500' },
  { key: 'Negotiation', borderTop: 'border-t-amber-500' },
  { key: 'Won', borderTop: 'border-t-emerald-500' },
  { key: 'Lost', borderTop: 'border-t-rose-400' },
]

function LeadCard({ lead, isOverlay = false }) {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
    id: lead.id,
    data: { lead },
    disabled: isOverlay,
  })
  const style = transform ? { transform: CSS.Translate.toString(transform) } : undefined

  return (
    <div
      ref={isOverlay ? undefined : setNodeRef}
      style={style}
      {...(isOverlay ? {} : listeners)}
      {...(isOverlay ? {} : attributes)}
      className={cn(
        'bg-white rounded-xl border border-slate-200 p-3.5 shadow-sm space-y-2 select-none cursor-grab active:cursor-grabbing hover:border-brand-300',
        isDragging && 'opacity-40',
        isOverlay && 'shadow-xl ring-2 ring-brand-500 rotate-[1.5deg]'
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <span className="text-sm font-semibold text-slate-900 leading-snug">
          {lead.companyName}
        </span>
        <Badge tone={lead.plan === 'Enterprise' ? 'purple' : lead.plan === 'Pro' ? 'indigo' : 'slate'}>
          {lead.plan}
        </Badge>
      </div>
      <div className="text-xs text-slate-600">{lead.contactName}</div>
      <div className="flex items-center justify-between pt-1 border-t border-slate-100 text-xs">
        <span className="font-semibold text-emerald-700 tabular-nums">{formatINR(lead.value)}</span>
        <span className="text-slate-400">{lead.ownerName}</span>
      </div>
    </div>
  )
}

function LeadColumn({ stage, leads }) {
  const { isOver, setNodeRef } = useDroppable({ id: stage.key })
  const totalValue = leads.reduce((sum, l) => sum + l.value, 0)

  return (
    <div
      ref={setNodeRef}
      className={cn(
        'rounded-xl bg-slate-100/75 border border-slate-200 border-t-4 min-h-[480px] flex flex-col transition-colors',
        stage.borderTop,
        isOver && 'ring-2 ring-brand-400 bg-brand-50/40'
      )}
    >
      <div className="px-3.5 py-3 border-b border-slate-200/80 space-y-1">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-slate-800 uppercase tracking-wider">
            {stage.key}
          </span>
          <Badge tone="slate">{leads.length}</Badge>
        </div>
        <div className="text-xs font-semibold text-slate-600 tabular-nums">
          {formatINR(totalValue)}
        </div>
      </div>

      <div className="p-2.5 space-y-2.5 flex-1">
        {leads.length === 0 ? (
          <div className="h-24 rounded-lg border border-dashed border-slate-300/80 flex items-center justify-center text-xs text-slate-400">
            Drop lead here
          </div>
        ) : (
          leads.map((l) => <LeadCard key={l.id} lead={l} />)
        )}
      </div>
    </div>
  )
}

export default function LeadsPage() {
  const leads = useFinanceStore((s) => s.leads)
  const addLead = useFinanceStore((s) => s.addLead)
  const moveLeadStage = useFinanceStore((s) => s.moveLeadStage)
  const createCompany = useUserStore((s) => s.createCompany)

  const [loading, setLoading] = useState(true)
  const [activeDragLead, setActiveDragLead] = useState(null)
  const [addModalOpen, setAddModalOpen] = useState(false)
  const [wonLead, setWonLead] = useState(null)
  const [onboardOpen, setOnboardOpen] = useState(false)

  // Add Lead form
  const [companyName, setCompanyName] = useState('')
  const [contactName, setContactName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [plan, setPlan] = useState('Pro')
  const [value, setValue] = useState('149000')
  const [notes, setNotes] = useState('')

  // Onboard from Won Lead
  const [onboardError, setOnboardError] = useState('')

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } })
  )

  useEffect(() => {
    const timer = setTimeout(() => setLoading(false), 400)
    return () => clearTimeout(timer)
  }, [])

  const handleDragStart = (event) => {
    setActiveDragLead(event.active.data.current?.lead || null)
  }

  const handleDragEnd = (event) => {
    setActiveDragLead(null)
    const { active, over } = event
    if (!over) return
    const lead = active.data.current?.lead
    if (!lead || lead.stage === over.id) return
    moveLeadStage(lead.id, over.id)
    if (over.id === 'Won') {
      setWonLead(lead)
    }
  }

  const handleAddLead = (e) => {
    e.preventDefault()
    if (!companyName.trim() || !contactName.trim() || !email.trim()) return
    addLead({ companyName, contactName, email, phone, plan, value, stage: 'Lead', notes })
    setAddModalOpen(false)
    setCompanyName('')
    setContactName('')
    setEmail('')
    setPhone('')
    setNotes('')
  }

  const handleCreateCompanyFromLead = (e) => {
    e.preventDefault()
    if (!wonLead) return
    const res = createCompany({
      name: wonLead.companyName,
      plan: wonLead.plan,
      adminName: wonLead.contactName,
      adminEmail: wonLead.email,
      purchaseAmount: wonLead.value,
      startDate: new Date().toISOString().slice(0, 10),
    })
    if (!res.ok) {
      setOnboardError(res.error)
      return
    }
    setOnboardOpen(false)
    setWonLead(null)
    setOnboardError('')
  }

  if (loading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-3 xl:grid-cols-5 gap-4">
        {STAGES.map((s) => (
          <Skeleton key={s.key} className="h-[460px] rounded-xl" />
        ))}
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold text-slate-900">Sales Leads Pipeline</h1>
          <p className="text-sm text-slate-600 mt-0.5">
            Drag deals across stages. Dropping a lead into <strong>Won</strong> launches instant company onboarding.
          </p>
        </div>
        <Button leftIcon={<Plus className="w-4 h-4" />} onClick={() => setAddModalOpen(true)}>
          Add Lead
        </Button>
      </div>

      <DndContext sensors={sensors} onDragStart={handleDragStart} onDragEnd={handleDragEnd}>
        <div className="grid grid-cols-1 md:grid-cols-3 xl:grid-cols-5 gap-4 items-start">
          {STAGES.map((stage) => (
            <LeadColumn
              key={stage.key}
              stage={stage}
              leads={leads.filter((l) => l.stage === stage.key)}
            />
          ))}
        </div>

        <DragOverlay>
          {activeDragLead ? <LeadCard lead={activeDragLead} isOverlay /> : null}
        </DragOverlay>
      </DndContext>

      {/* Add Lead Modal */}
      <Modal
        open={addModalOpen}
        onClose={() => setAddModalOpen(false)}
        title="Add Sales Lead"
        size="md"
        footer={
          <>
            <Button variant="secondary" onClick={() => setAddModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" form="add-lead-form">
              Add Lead
            </Button>
          </>
        }
      >
        <form id="add-lead-form" onSubmit={handleAddLead} className="space-y-4">
          <Input
            label="Prospect Company"
            placeholder="e.g., Horizon FinTech"
            value={companyName}
            onChange={(e) => setCompanyName(e.target.value)}
            required
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Contact Name"
              placeholder="e.g., Rajeshwar Rao"
              value={contactName}
              onChange={(e) => setContactName(e.target.value)}
              required
            />
            <Input
              label="Email"
              type="email"
              placeholder="contact@prospect.in"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Input
              label="Phone"
              placeholder="+91 98200 12345"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
            />
            <Select
              label="Target Plan"
              value={plan}
              onChange={(e) => {
                const p = e.target.value
                setPlan(p)
                setValue(p === 'Enterprise' ? '360000' : p === 'Pro' ? '149000' : '54000')
              }}
              options={['Basic', 'Pro', 'Enterprise']}
            />
            <Input
              label="Deal Value (INR)"
              type="number"
              value={value}
              onChange={(e) => setValue(e.target.value)}
              required
            />
          </div>
          <Textarea
            label="Notes"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            rows={2}
          />
        </form>
      </Modal>

      {/* Deal Won Celebration Modal */}
      <Modal
        open={Boolean(wonLead) && !onboardOpen}
        onClose={() => setWonLead(null)}
        size="sm"
      >
        <div className="text-center space-y-4 py-2">
          <ConfettiCheck size="lg" />
          <div className="space-y-1">
            <Badge tone="emerald">Deal Won</Badge>
            <h3 className="text-lg font-semibold text-slate-900 pt-1">
              {wonLead?.companyName} closed!
            </h3>
            <p className="text-sm text-slate-600">
              {wonLead?.plan} Plan · <strong>{formatINR(wonLead?.value)}</strong>
            </p>
          </div>
          <div className="flex flex-col gap-2 pt-2">
            <Button
              leftIcon={<Building2 className="w-4 h-4" />}
              onClick={() => {
                setOnboardError('')
                setOnboardOpen(true)
              }}
            >
              Create Company from This Lead
            </Button>
            <Button variant="ghost" size="sm" onClick={() => setWonLead(null)}>
              Maybe Later
            </Button>
          </div>
        </div>
      </Modal>

      {/* Pre-filled Onboarding Drawer */}
      <Drawer
        open={onboardOpen}
        onClose={() => setOnboardOpen(false)}
        title="Onboard Won Lead"
        subtitle="Confirm tenant details to provision workspace and admin account."
        size="md"
        footer={
          <>
            <Button variant="secondary" onClick={() => setOnboardOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" form="onboard-lead-form">
              Provision Company
            </Button>
          </>
        }
      >
        {wonLead && (
          <form id="onboard-lead-form" onSubmit={handleCreateCompanyFromLead} className="space-y-4">
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2 text-xs">
              <div className="font-semibold text-slate-900 text-sm">{wonLead.companyName}</div>
              <div className="flex items-center gap-2 text-slate-600">
                <Mail className="w-3.5 h-3.5" /> {wonLead.email}
              </div>
              <div className="flex items-center gap-2 text-slate-600">
                <Phone className="w-3.5 h-3.5" /> {wonLead.phone}
              </div>
              <div className="pt-1 flex items-center gap-2">
                <Badge tone="indigo">{wonLead.plan} Plan</Badge>
                <span className="font-semibold text-emerald-700">{formatINR(wonLead.value)}</span>
              </div>
            </div>
            <p className="text-xs text-slate-600">
              Primary admin <strong>{wonLead.contactName}</strong> ({wonLead.email}) will be created automatically.
            </p>
            {onboardError && (
              <p className="text-xs text-rose-600 bg-rose-50 border border-rose-200 px-3 py-2 rounded-lg">
                {onboardError}
              </p>
            )}
          </form>
        )}
      </Drawer>
    </div>
  )
}
