import { useMemo, useState } from 'react'
import {
  AlarmClock,
  Bell,
  Box,
  Clock,
  GitFork,
  Globe,
  MessageSquareMore,
  Plus,
  Siren,
  Trash2,
  Video,
} from 'lucide-react'
import {
  Badge,
  Button,
  Checkbox,
  Drawer,
  Input,
  SearchInput,
  Select,
  Textarea,
  Toggle,
} from '@/components/ui'
import { useAuthStore } from '@/store/authStore'
import { useFinanceStore } from '@/store/financeStore'
import { useTicketStore } from '@/store/ticketStore'
import { useToastStore } from '@/store/toastStore'
import { cn } from '@/utils/cn'

const SETTINGS_CATALOG = {
  business_hours: {
    key: 'business_hours',
    title: 'Business Hours',
    description: 'Set your business hours and working days',
    icon: Clock,
    comingSoon: true,
  },
  sla_policies: {
    key: 'sla_policies',
    title: 'SLA Policies',
    description: 'Set response and resolution time policies',
    icon: Siren,
  },
  alerts: {
    key: 'alerts',
    title: 'Alerts Configuration',
    description: 'Configure automated notifications for ticket events',
    icon: Bell,
  },
  departments: {
    key: 'departments',
    title: 'Department Configuration',
    description: 'Customize Departments and properties',
    icon: Box,
  },
  ticket_form: {
    key: 'ticket_form',
    title: 'Ticket Form',
    description: 'Customize Flows and properties',
    icon: GitFork,
  },
  webhook: {
    key: 'webhook',
    title: 'Webhook',
    description: 'Configure webhook endpoints for real-time events',
    icon: Globe,
  },
  quick_reply: {
    key: 'quick_reply',
    title: 'Quick Reply',
    description: 'Set up quick reply templates for faster responses',
    icon: MessageSquareMore,
  },
  video_note: {
    key: 'video_note',
    title: 'Video Note',
    description: 'Configure video note templates and settings',
    icon: Video,
  },
}

const SECTIONS = [
  {
    title: 'General',
    keys: ['departments', 'ticket_form', 'business_hours'],
  },
  {
    title: 'Notification',
    keys: ['alerts', 'webhook'],
  },
  {
    title: 'Communication',
    keys: ['quick_reply', 'video_note'],
  },
  {
    title: 'Ticket Management',
    keys: ['sla_policies'],
  },
]

function SettingCard({ item, onClick }) {
  const Icon = item.icon
  return (
    <button
      type="button"
      onClick={() => onClick(item)}
      className={cn(
        'relative overflow-hidden text-center bg-white rounded-xl border p-6 flex flex-col items-center justify-center gap-3 transition-all min-h-[168px]',
        item.comingSoon
          ? 'border-slate-200/80 opacity-75 cursor-pointer hover:border-brand-200'
          : 'border-slate-200/90 shadow-sm hover:shadow-md hover:border-brand-400 cursor-pointer group'
      )}
    >
      {item.comingSoon && (
        <span className="absolute top-4 -right-9 w-36 rotate-45 bg-brand-600 text-white text-[10px] font-bold uppercase tracking-wider py-1 text-center shadow-sm">
          COMING SOON
        </span>
      )}

      <div
        className={cn(
          'w-10 h-10 rounded-xl flex items-center justify-center transition-colors',
          item.comingSoon
            ? 'bg-brand-50 text-brand-300'
            : 'bg-brand-50 text-brand-600 group-hover:bg-brand-100'
        )}
      >
        <Icon className="w-6 h-6 stroke-[1.75]" />
      </div>

      <div className="space-y-1 max-w-[230px]">
        <h3
          className={cn(
            'text-sm font-semibold',
            item.comingSoon ? 'text-slate-400' : 'text-ink-900 group-hover:text-brand-700'
          )}
        >
          {item.title}
        </h3>
        <p
          className={cn(
            'text-xs leading-relaxed',
            item.comingSoon ? 'text-slate-400' : 'text-slate-500'
          )}
        >
          {item.description}
        </p>
      </div>
    </button>
  )
}

export default function TicketSettingsPage() {
  const currentUser = useAuthStore((s) => s.currentUser)
  const getTicketSettings = useFinanceStore((s) => s.getTicketSettings)
  const updateTicketSettings = useFinanceStore((s) => s.updateTicketSettings)
  const cannedReplies = useTicketStore((s) => s.cannedReplies)
  const addCannedReply = useTicketStore((s) => s.addCannedReply)
  const addToast = useToastStore((s) => s.addToast)

  const companyId = currentUser?.companyId || 'comp-nexora'
  const settings = getTicketSettings(companyId)

  const [search, setSearch] = useState('')
  const [activeKey, setActiveKey] = useState(null)

  // Local draft states for Drawers
  const [slaDraft, setSlaDraft] = useState(settings.sla)
  const [alertsDraft, setAlertsDraft] = useState(settings.alerts)
  const [deptDraft, setDeptDraft] = useState(settings.departments)
  const [newDept, setNewDept] = useState('')
  const [formDraft, setFormDraft] = useState(settings.form)
  const [webhookDraft, setWebhookDraft] = useState(settings.webhook)
  const [videoDraft, setVideoDraft] = useState(settings.videoNote)
  const [qrTitle, setQrTitle] = useState('')
  const [qrBody, setQrBody] = useState('')

  const recentItems = useMemo(() => {
    const keys = settings.recentKeys || ['business_hours', 'sla_policies', 'alerts']
    return keys.map((k) => SETTINGS_CATALOG[k]).filter(Boolean)
  }, [settings.recentKeys])

  const openCard = (item) => {
    if (item.comingSoon) {
      addToast({
        title: 'Coming Soon',
        message: 'Business Hours calendar configuration is scheduled for an upcoming release.',
        type: 'info',
      })
      return
    }
    const fresh = getTicketSettings(companyId)
    setSlaDraft(fresh.sla)
    setAlertsDraft(fresh.alerts)
    setDeptDraft(fresh.departments)
    setFormDraft(fresh.form)
    setWebhookDraft(fresh.webhook)
    setVideoDraft(fresh.videoNote)
    setActiveKey(item.key)

    const updatedRecent = [
      item.key,
      ...(fresh.recentKeys || []).filter((k) => k !== item.key),
    ].slice(0, 3)
    updateTicketSettings(companyId, { recentKeys: updatedRecent }, null)
  }

  const q = search.trim().toLowerCase()
  const matchesFilter = (item) =>
    !q ||
    item.title.toLowerCase().includes(q) ||
    item.description.toLowerCase().includes(q)

  const companyQuickReplies = useMemo(
    () => cannedReplies.filter((c) => c.companyId === companyId),
    [cannedReplies, companyId]
  )

  return (
    <div className="space-y-7 max-w-5xl">
      {/* Header matching AskEva Ticketing Settings */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-xl font-semibold text-ink-900">Ticket Settings</h1>
          <span className="text-slate-300 hidden sm:inline">|</span>
          <div className="text-xs text-slate-500 flex items-center gap-1.5">
            <span className="text-brand-600 font-medium">Home</span>
            <span>&gt;</span>
            <span className="text-brand-700 font-semibold">Ticket Settings</span>
          </div>
        </div>
        <SearchInput
          value={search}
          onChange={setSearch}
          placeholder="Search settings..."
          className="sm:w-64"
        />
      </div>

      {/* Recent Section */}
      {!q && (
        <section className="space-y-3">
          <h2 className="text-base font-semibold text-slate-700">Recent</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {recentItems.map((item) => (
              <SettingCard key={`recent-${item.key}`} item={item} onClick={openCard} />
            ))}
          </div>
        </section>
      )}

      {/* Categorized Sections */}
      {SECTIONS.map((sec) => {
        const items = sec.keys
          .map((k) => SETTINGS_CATALOG[k])
          .filter((item) => item && matchesFilter(item))
        if (items.length === 0) return null

        return (
          <section key={sec.title} className="space-y-3">
            <h2 className="text-base font-semibold text-slate-700">{sec.title}</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {items.map((item) => (
                <SettingCard key={`${sec.title}-${item.key}`} item={item} onClick={openCard} />
              ))}
            </div>
          </section>
        )
      })}

      {/* SLA Policies Drawer */}
      <Drawer
        open={activeKey === 'sla_policies'}
        onClose={() => setActiveKey(null)}
        title="SLA Policies"
        subtitle="Set response and resolution time policies per ticket priority."
        size="md"
        footer={
          <>
            <Button variant="secondary" onClick={() => setActiveKey(null)}>
              Cancel
            </Button>
            <Button
              onClick={() => {
                updateTicketSettings(companyId, { sla: slaDraft }, 'SLA policies updated')
                setActiveKey(null)
              }}
            >
              Save SLA Policies
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <div className="p-4 rounded-xl bg-brand-50/70 border border-brand-200 flex items-center gap-3 text-xs text-brand-900">
            <AlarmClock className="w-4 h-4 text-brand-700 shrink-0" />
            <span>
              Tickets dropping below the risk threshold automatically escalate to Managers and Team Leads.
            </span>
          </div>
          <Input
            label="High Priority SLA (Hours)"
            type="number"
            min="1"
            value={slaDraft.highHours}
            onChange={(e) => setSlaDraft({ ...slaDraft, highHours: Number(e.target.value) || 4 })}
          />
          <Input
            label="Medium Priority SLA (Hours)"
            type="number"
            min="1"
            value={slaDraft.mediumHours}
            onChange={(e) => setSlaDraft({ ...slaDraft, mediumHours: Number(e.target.value) || 24 })}
          />
          <Input
            label="Low Priority SLA (Hours)"
            type="number"
            min="1"
            value={slaDraft.lowHours}
            onChange={(e) => setSlaDraft({ ...slaDraft, lowHours: Number(e.target.value) || 48 })}
          />
          <Input
            label="SLA At-Risk Escalation Threshold (%)"
            type="number"
            min="5"
            max="50"
            value={slaDraft.riskThresholdPct}
            onChange={(e) =>
              setSlaDraft({ ...slaDraft, riskThresholdPct: Number(e.target.value) || 20 })
            }
          />
        </div>
      </Drawer>

      {/* Alerts Configuration Drawer */}
      <Drawer
        open={activeKey === 'alerts'}
        onClose={() => setActiveKey(null)}
        title="Alerts Configuration"
        subtitle="Configure automated notifications for ticket events."
        size="md"
        footer={
          <>
            <Button variant="secondary" onClick={() => setActiveKey(null)}>
              Cancel
            </Button>
            <Button
              onClick={() => {
                updateTicketSettings(companyId, { alerts: alertsDraft }, 'Alerts configuration saved')
                setActiveKey(null)
              }}
            >
              Save Alerts
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          {[
            { key: 'onTicketCreated', label: 'New Ticket Created', desc: 'Notify Managers, TLs, and Admins on incoming tickets' },
            { key: 'onAssigned', label: 'Ticket Assigned', desc: 'Alert the assigned agent immediately' },
            { key: 'onInProgressCustomerMsg', label: 'Auto-notify Customer on In Progress', desc: 'Send public status message when work starts' },
            { key: 'onSlaAtRisk', label: 'SLA At-Risk Escalation', desc: 'Alert Manager/TL when SLA drops below threshold' },
            { key: 'onApprovalRequested', label: 'Code Approval Requested', desc: 'Notify reviewers when an agent submits code review' },
            { key: 'onResolved', label: 'Ticket Resolved Notification', desc: 'Notify customer and request CSAT feedback' },
          ].map((row) => (
            <div
              key={row.key}
              className="p-3.5 rounded-xl border border-slate-200 flex items-center justify-between gap-4"
            >
              <div>
                <div className="text-sm font-medium text-ink-900">{row.label}</div>
                <div className="text-xs text-slate-500">{row.desc}</div>
              </div>
              <Toggle
                checked={Boolean(alertsDraft[row.key])}
                onChange={(val) => setAlertsDraft({ ...alertsDraft, [row.key]: val })}
              />
            </div>
          ))}
        </div>
      </Drawer>

      {/* Department Configuration Drawer */}
      <Drawer
        open={activeKey === 'departments'}
        onClose={() => setActiveKey(null)}
        title="Department Configuration"
        subtitle="Customize ticket departments, categories, and routing tags."
        size="md"
        footer={
          <>
            <Button variant="secondary" onClick={() => setActiveKey(null)}>
              Cancel
            </Button>
            <Button
              onClick={() => {
                updateTicketSettings(companyId, { departments: deptDraft }, 'Departments updated')
                setActiveKey(null)
              }}
            >
              Save Departments
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <div className="flex gap-2">
            <Input
              placeholder="Add department (e.g., DevOps, Billing)..."
              value={newDept}
              onChange={(e) => setNewDept(e.target.value)}
            />
            <Button
              leftIcon={<Plus className="w-4 h-4" />}
              onClick={() => {
                const clean = newDept.trim()
                if (!clean || deptDraft.includes(clean)) return
                setDeptDraft([...deptDraft, clean])
                setNewDept('')
              }}
            >
              Add
            </Button>
          </div>
          <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl bg-white">
            {deptDraft.map((d) => (
              <div key={d} className="px-4 py-3 flex items-center justify-between">
                <span className="text-sm font-medium text-ink-900">{d}</span>
                <button
                  type="button"
                  onClick={() => setDeptDraft(deptDraft.filter((x) => x !== d))}
                  aria-label={`Remove ${d}`}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      </Drawer>

      {/* Ticket Form Drawer */}
      <Drawer
        open={activeKey === 'ticket_form'}
        onClose={() => setActiveKey(null)}
        title="Ticket Form Configuration"
        subtitle="Customize intake flows, defaults, and channel properties."
        size="md"
        footer={
          <>
            <Button variant="secondary" onClick={() => setActiveKey(null)}>
              Cancel
            </Button>
            <Button
              onClick={() => {
                updateTicketSettings(companyId, { form: formDraft }, 'Ticket form settings saved')
                setActiveKey(null)
              }}
            >
              Save Form Settings
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <Select
            label="Default Priority"
            value={formDraft.defaultPriority}
            onChange={(e) => setFormDraft({ ...formDraft, defaultPriority: e.target.value })}
            options={[
              { value: 'high', label: 'High' },
              { value: 'medium', label: 'Medium' },
              { value: 'low', label: 'Low' },
            ]}
          />
          <Input
            label="Maximum Attachments Per Ticket"
            type="number"
            min="1"
            max="5"
            value={formDraft.maxAttachments}
            onChange={(e) =>
              setFormDraft({ ...formDraft, maxAttachments: Number(e.target.value) || 3 })
            }
          />
          <div className="space-y-3 pt-2">
            <Toggle
              checked={formDraft.requireDescriptionMin10}
              onChange={(v) => setFormDraft({ ...formDraft, requireDescriptionMin10: v })}
              label="Require 10+ character description"
            />
            <Toggle
              checked={formDraft.allowWebPortal}
              onChange={(v) => setFormDraft({ ...formDraft, allowWebPortal: v })}
              label="Enable Customer Web Portal intake"
            />
            <Toggle
              checked={formDraft.allowWhatsApp}
              onChange={(v) => setFormDraft({ ...formDraft, allowWhatsApp: v })}
              label="Enable WhatsApp (WABA) ticket ingestion"
            />
          </div>
        </div>
      </Drawer>

      {/* Webhook Drawer */}
      <Drawer
        open={activeKey === 'webhook'}
        onClose={() => setActiveKey(null)}
        title="Webhook Endpoints"
        subtitle="Configure webhook endpoints for real-time ticket lifecycle events."
        size="md"
        footer={
          <>
            <Button variant="secondary" onClick={() => setActiveKey(null)}>
              Cancel
            </Button>
            <Button
              onClick={() => {
                updateTicketSettings(companyId, { webhook: webhookDraft }, 'Webhook settings saved')
                setActiveKey(null)
              }}
            >
              Save Webhook
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <Toggle
            checked={webhookDraft.enabled}
            onChange={(v) => setWebhookDraft({ ...webhookDraft, enabled: v })}
            label="Enable Real-time Webhook Dispatch"
          />
          <Input
            label="Endpoint URL"
            value={webhookDraft.url}
            onChange={(e) => setWebhookDraft({ ...webhookDraft, url: e.target.value })}
          />
          <Input
            label="Signing Secret"
            value={webhookDraft.secret}
            onChange={(e) => setWebhookDraft({ ...webhookDraft, secret: e.target.value })}
            className="font-mono text-xs"
          />
          <div className="space-y-2 pt-2">
            <span className="text-xs font-semibold text-slate-600 uppercase tracking-wider">
              Subscribed Events
            </span>
            {['ticket.created', 'ticket.assigned', 'ticket.resolved', 'sla.at_risk', 'jira.pushed'].map(
              (ev) => {
                const checked = webhookDraft.events?.includes(ev)
                return (
                  <div key={ev} className="block">
                    <Checkbox
                      checked={checked}
                      label={ev}
                      onChange={(next) => {
                        const prev = webhookDraft.events || []
                        setWebhookDraft({
                          ...webhookDraft,
                          events: next ? [...prev, ev] : prev.filter((x) => x !== ev),
                        })
                      }}
                    />
                  </div>
                )
              }
            )}
          </div>
          <Button
            variant="secondary"
            size="sm"
            onClick={() =>
              addToast({
                title: 'Test webhook delivered (200 OK)',
                message: `Payload posted to ${webhookDraft.url}`,
                type: 'success',
              })
            }
          >
            Send Test Payload
          </Button>
        </div>
      </Drawer>

      {/* Quick Reply Drawer */}
      <Drawer
        open={activeKey === 'quick_reply'}
        onClose={() => setActiveKey(null)}
        title="Quick Reply Templates"
        subtitle="Set up quick reply templates for faster agent responses."
        size="md"
      >
        <div className="space-y-5">
          <form
            onSubmit={(e) => {
              e.preventDefault()
              if (!qrTitle.trim() || !qrBody.trim()) return
              addCannedReply({ companyId, title: qrTitle, category: 'General', body: qrBody })
              setQrTitle('')
              setQrBody('')
            }}
            className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3"
          >
            <Input
              label="New Quick Reply Title"
              placeholder="e.g., Requesting Order ID"
              value={qrTitle}
              onChange={(e) => setQrTitle(e.target.value)}
              required
            />
            <Textarea
              label="Template Message"
              placeholder="Hi {{customerName}}, could you share your order ID for {{ticketId}}?"
              value={qrBody}
              onChange={(e) => setQrBody(e.target.value)}
              rows={2}
              required
            />
            <Button type="submit" size="sm" leftIcon={<Plus className="w-3.5 h-3.5" />}>
              Add Quick Reply
            </Button>
          </form>

          <div className="space-y-2.5">
            {companyQuickReplies.map((c) => (
              <div key={c.id} className="p-3.5 rounded-xl border border-slate-200 bg-white space-y-1">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold text-ink-900">{c.title}</span>
                  <Badge tone="indigo">{c.category}</Badge>
                </div>
                <p className="text-xs text-slate-600 line-clamp-2">{c.body}</p>
              </div>
            ))}
          </div>
        </div>
      </Drawer>

      {/* Video Note Drawer */}
      <Drawer
        open={activeKey === 'video_note'}
        onClose={() => setActiveKey(null)}
        title="Video Note Settings"
        subtitle="Configure video note templates and recording limits."
        size="md"
        footer={
          <>
            <Button variant="secondary" onClick={() => setActiveKey(null)}>
              Cancel
            </Button>
            <Button
              onClick={() => {
                updateTicketSettings(companyId, { videoNote: videoDraft }, 'Video note settings saved')
                setActiveKey(null)
              }}
            >
              Save Video Settings
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <Toggle
            checked={videoDraft.enabled}
            onChange={(v) => setVideoDraft({ ...videoDraft, enabled: v })}
            label="Allow agents to attach walkthrough Video Notes"
          />
          <Input
            label="Max Video Duration (seconds)"
            type="number"
            min="30"
            max="300"
            value={videoDraft.maxDurationSec}
            onChange={(e) =>
              setVideoDraft({ ...videoDraft, maxDurationSec: Number(e.target.value) || 120 })
            }
          />
          <Toggle
            checked={videoDraft.watermarkBrand}
            onChange={(v) => setVideoDraft({ ...videoDraft, watermarkBrand: v })}
            label="Apply AskEva company watermark on exported clips"
          />
        </div>
      </Drawer>
    </div>
  )
}
