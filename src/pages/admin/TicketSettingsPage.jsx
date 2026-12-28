import { useMemo, useState } from 'react'
import {
  AlarmClock,
  Bell,
  Box,
  CalendarDays,
  Clock,
  GitFork,
  Globe,
  MessageSquareMore,
  Palette,
  Plus,
  Route,
  Siren,
  Sliders,
  Trash2,
  Video,
  Zap,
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
    title: 'Business Hours & Holidays',
    description: 'Configure multi-set shifts, timezones, and company holidays',
    icon: Clock,
  },
  branding: {
    key: 'branding',
    title: 'Branding & Portal',
    description: 'Workspace name, portal slug, accent color & logo preview',
    icon: Palette,
  },
  sla_policies: {
    key: 'sla_policies',
    title: 'SLA Policies',
    description: 'Response, resolution, pause rules & 50%/80%/breach escalations',
    icon: Siren,
  },
  alerts: {
    key: 'alerts',
    title: 'Automatic Notifications',
    description: 'Editable templates and toggles for 7 lifecycle notifications',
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
    title: 'Ticket Form & Channels',
    description: 'Channels, required flags & technical diagnostics fields',
    icon: GitFork,
  },
  assignment_rules: {
    key: 'assignment_rules',
    title: 'Assignment & Escalation',
    description: 'Priority-to-tier routing (L1/L2), capacity limits & breach fallback',
    icon: Route,
  },
  workflow_settings: {
    key: 'workflow_settings',
    title: 'Workflow & Review SLA',
    description: 'Auto-complete window, approver role, pause & sticky rules',
    icon: Sliders,
  },
  webhook: {
    key: 'webhook',
    title: 'Webhook',
    description: 'Configure webhook endpoints for real-time events',
    icon: Globe,
  },
  quick_reply: {
    key: 'quick_reply',
    title: 'Quick Replies & Macros',
    description: 'One-click macros and canned response templates',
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
    keys: ['departments', 'ticket_form', 'business_hours', 'branding'],
  },
  {
    title: 'Automation & Workflow',
    keys: ['sla_policies', 'assignment_rules', 'workflow_settings'],
  },
  {
    title: 'Notification',
    keys: ['alerts', 'webhook'],
  },
  {
    title: 'Communication',
    keys: ['quick_reply', 'video_note'],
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
  const addMacro = useFinanceStore((s) => s.addMacro)

  const [search, setSearch] = useState('')
  const [activeKey, setActiveKey] = useState(null)

  // Local draft states for Drawers
  const [bhDraft, setBhDraft] = useState(settings.businessHours || [])
  const [holidaysDraft, setHolidaysDraft] = useState(settings.holidays || [])
  const [newHolName, setNewHolName] = useState('')
  const [newHolDate, setNewHolDate] = useState('')
  const [slaDraft, setSlaDraft] = useState(settings.sla)
  const [tplDraft, setTplDraft] = useState(settings.notificationTemplates || {})
  const [deptDraft, setDeptDraft] = useState(settings.departments)
  const [newDept, setNewDept] = useState('')
  const [formDraft, setFormDraft] = useState(settings.form)
  const [assignDraft, setAssignDraft] = useState(settings.assignment || {})
  const [wfDraft, setWfDraft] = useState(settings.workflow || {})
  const [webhookDraft, setWebhookDraft] = useState(settings.webhook)
  const [videoDraft, setVideoDraft] = useState(settings.videoNote)
  const [brandingDraft, setBrandingDraft] = useState(
    settings.branding || {
      displayName: 'AskEva Support',
      portalSlug: 'nexora-tech',
      accentColor: '#16A34A',
      supportEmail: 'support@nexoratech.in',
      logoUrl: '',
      footerText: 'Powered by AskEva Ticketing',
    }
  )
  const [qrTitle, setQrTitle] = useState('')
  const [qrBody, setQrBody] = useState('')
  const [macroTitle, setMacroTitle] = useState('')
  const [macroReply, setMacroReply] = useState('')
  const [macroStatus, setMacroStatus] = useState('')
  const [macroTag, setMacroTag] = useState('')

  const recentItems = useMemo(() => {
    const keys = settings.recentKeys || ['business_hours', 'sla_policies', 'alerts']
    return keys.map((k) => SETTINGS_CATALOG[k]).filter(Boolean)
  }, [settings.recentKeys])

  const openCard = (item) => {
    const fresh = getTicketSettings(companyId)
    setBhDraft(fresh.businessHours || [])
    setHolidaysDraft(fresh.holidays || [])
    setSlaDraft(fresh.sla)
    setTplDraft(fresh.notificationTemplates || {})
    setDeptDraft(fresh.departments)
    setFormDraft(fresh.form)
    setAssignDraft(fresh.assignment || {})
    setWfDraft(fresh.workflow || {})
    setWebhookDraft(fresh.webhook)
    setVideoDraft(fresh.videoNote)
    setBrandingDraft(
      fresh.branding || {
        displayName: 'AskEva Support',
        portalSlug: 'nexora-tech',
        accentColor: '#16A34A',
        supportEmail: 'support@nexoratech.in',
        logoUrl: '',
        footerText: 'Powered by AskEva Ticketing',
      }
    )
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
    <div className="space-y-7 w-full">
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

      {/* Business Hours & Holidays Drawer */}
      <Drawer
        open={activeKey === 'business_hours'}
        onClose={() => setActiveKey(null)}
        title="Business Hours & Holidays"
        subtitle="Configure multiple shift schedules, timezones, and holidays excluded from SLA."
        size="lg"
        footer={
          <>
            <Button variant="secondary" onClick={() => setActiveKey(null)}>
              Cancel
            </Button>
            <Button
              onClick={() => {
                const defaultSet = bhDraft.find((b) => b.isDefault) || bhDraft[0]
                updateTicketSettings(
                  companyId,
                  {
                    businessHours: bhDraft,
                    holidays: holidaysDraft,
                    ...(defaultSet
                      ? { sla: { ...settings.sla, businessHoursId: defaultSet.id, businessHourId: defaultSet.id } }
                      : {}),
                  },
                  'Business hours & holidays saved'
                )
                setActiveKey(null)
              }}
            >
              Save Schedules
            </Button>
          </>
        }
      >
        <div className="space-y-6">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-ink-900">Business Hour Sets</h3>
              <Button
                size="sm"
                variant="secondary"
                leftIcon={<Plus className="w-3.5 h-3.5" />}
                onClick={() =>
                  setBhDraft([
                    ...bhDraft,
                    {
                      id: `bh-${Date.now()}`,
                      name: `Support Shift ${bhDraft.length + 1}`,
                      timezone: 'Asia/Kolkata (IST)',
                      isDefault: false,
                      days: {
                        Mon: [{ start: '09:00', end: '18:00' }],
                        Tue: [{ start: '09:00', end: '18:00' }],
                        Wed: [{ start: '09:00', end: '18:00' }],
                        Thu: [{ start: '09:00', end: '18:00' }],
                        Fri: [{ start: '09:00', end: '18:00' }],
                        Sat: [],
                        Sun: [],
                      },
                    },
                  ])
                }
              >
                Add Hour Set
              </Button>
            </div>
            {bhDraft.map((bh, idx) => (
              <div key={bh.id} className="p-4 rounded-xl border border-slate-200 bg-slate-50/70 space-y-3">
                <div className="flex items-center justify-between gap-2 pb-1">
                  <Badge tone={bh.isDefault ? 'emerald' : 'slate'}>
                    {bh.isDefault ? 'Active Default Schedule' : 'Secondary Schedule'}
                  </Badge>
                  {!bh.isDefault && (
                    <button
                      type="button"
                      onClick={() =>
                        setBhDraft(
                          bhDraft.map((item) => ({ ...item, isDefault: item.id === bh.id }))
                        )
                      }
                      className="text-xs font-semibold text-brand-700 hover:underline cursor-pointer"
                    >
                      Set as Active Default
                    </button>
                  )}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <Input
                    label="Schedule Name"
                    value={bh.name}
                    onChange={(e) => {
                      const next = [...bhDraft]
                      next[idx] = { ...bh, name: e.target.value }
                      setBhDraft(next)
                    }}
                  />
                  <Select
                    label="Timezone"
                    value={bh.timezone}
                    onChange={(e) => {
                      const next = [...bhDraft]
                      next[idx] = { ...bh, timezone: e.target.value }
                      setBhDraft(next)
                    }}
                    options={[
                      { value: 'Asia/Kolkata (IST)', label: 'Asia/Kolkata (IST +05:30)' },
                      { value: 'Asia/Kolkata', label: 'Asia/Kolkata (IST)' },
                      { value: 'UTC', label: 'UTC (+00:00)' },
                      { value: 'America/New_York', label: 'America/New_York (EST)' },
                      { value: 'Europe/London', label: 'Europe/London (GMT)' },
                    ]}
                  />
                </div>
                <div className="space-y-2">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    Per-Day Shifts & Split Shifts
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((day) => {
                      const rawBlocks = bh.days?.[day] || []
                      const blocks = rawBlocks.map((b) =>
                        Array.isArray(b) ? { start: b[0], end: b[1] } : b
                      )
                      return (
                        <div key={day} className="p-2.5 rounded-lg bg-white border border-slate-200 flex items-center justify-between gap-2 text-xs">
                          <span className="font-semibold text-ink-900 w-9">{day}</span>
                          <div className="flex flex-wrap items-center gap-1 flex-1">
                            {blocks.length === 0 ? (
                              <span className="text-slate-400">Off</span>
                            ) : blocks.length === 1 ? (
                              <div className="flex items-center gap-1">
                                <input
                                  type="time"
                                  aria-label={`${day} start`}
                                  value={blocks[0].start}
                                  onChange={(e) => {
                                    const next = [...bhDraft]
                                    const prevDays = bh.days || {}
                                    next[idx] = {
                                      ...bh,
                                      days: {
                                        ...prevDays,
                                        [day]: [{ start: e.target.value, end: blocks[0].end }],
                                      },
                                    }
                                    setBhDraft(next)
                                  }}
                                  className="px-1 py-0.5 rounded border border-slate-200 font-mono text-[10px] text-brand-800 bg-brand-50/40"
                                />
                                <span>–</span>
                                <input
                                  type="time"
                                  aria-label={`${day} end`}
                                  value={blocks[0].end}
                                  onChange={(e) => {
                                    const next = [...bhDraft]
                                    const prevDays = bh.days || {}
                                    next[idx] = {
                                      ...bh,
                                      days: {
                                        ...prevDays,
                                        [day]: [{ start: blocks[0].start, end: e.target.value }],
                                      },
                                    }
                                    setBhDraft(next)
                                  }}
                                  className="px-1 py-0.5 rounded border border-slate-200 font-mono text-[10px] text-brand-800 bg-brand-50/40"
                                />
                              </div>
                            ) : (
                              blocks.map((b, bi) => (
                                <span key={bi} className="px-1.5 py-0.5 rounded bg-brand-50 text-brand-800 border border-brand-200 font-mono text-[10px]">
                                  {b.start}–{b.end}
                                </span>
                              ))
                            )}
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              const next = [...bhDraft]
                              const prevDays = bh.days || {}
                              const updated =
                                blocks.length === 0
                                  ? [{ start: '09:00', end: '18:00' }]
                                  : blocks.length === 1
                                  ? [{ start: '09:00', end: '13:00' }, { start: '14:00', end: '18:00' }]
                                  : []
                              next[idx] = { ...bh, days: { ...prevDays, [day]: updated } }
                              setBhDraft(next)
                            }}
                            className="text-[10px] font-medium text-brand-700 hover:underline shrink-0 cursor-pointer"
                          >
                            {blocks.length === 0 ? '+Add' : blocks.length === 1 ? 'Split' : 'Set Off'}
                          </button>
                        </div>
                      )
                    })}
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="space-y-3 pt-2 border-t border-slate-200">
            <h3 className="text-sm font-semibold text-ink-900 flex items-center gap-2">
              <CalendarDays className="w-4 h-4 text-brand-600" />
              Attachable Holidays
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <Input
                placeholder="Holiday name..."
                value={newHolName}
                onChange={(e) => setNewHolName(e.target.value)}
              />
              <Input
                type="date"
                value={newHolDate}
                onChange={(e) => setNewHolDate(e.target.value)}
              />
              <Button
                variant="secondary"
                leftIcon={<Plus className="w-4 h-4" />}
                onClick={() => {
                  if (!newHolName.trim() || !newHolDate) return
                  setHolidaysDraft([
                    ...holidaysDraft,
                    { id: `hol-${Date.now()}`, name: newHolName.trim(), date: newHolDate },
                  ])
                  setNewHolName('')
                  setNewHolDate('')
                }}
              >
                Add Holiday
              </Button>
            </div>
            <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl bg-white">
              {holidaysDraft.map((h) => (
                <div key={h.id} className="px-4 py-2.5 flex items-center justify-between text-xs">
                  <div>
                    <span className="font-semibold text-ink-900">{h.name}</span>
                    <span className="text-slate-500 ml-2 font-mono">{h.date}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setHolidaysDraft(holidaysDraft.filter((x) => x.id !== h.id))}
                    className="p-1 text-slate-400 hover:text-rose-600"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      </Drawer>

      {/* SLA Policies Drawer */}
      <Drawer
        open={activeKey === 'sla_policies'}
        onClose={() => setActiveKey(null)}
        title="SLA Policies"
        subtitle="Response & resolution targets, linked business hours, and 50%/80%/breach actions."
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
          <div className="p-3.5 rounded-xl bg-brand-50/70 border border-brand-200 flex items-center gap-3 text-xs text-brand-900">
            <AlarmClock className="w-4 h-4 text-brand-700 shrink-0" />
            <span>
              Supports First Response & Resolution SLA targets with automated 50%, 80%, and Breach triggers.
            </span>
          </div>
          {['high', 'medium', 'low'].map((prio) => (
            <div key={prio} className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/60 space-y-2.5">
              <div className="text-xs font-bold uppercase tracking-wider text-ink-900">
                {prio} Priority Targets
              </div>
              <div className="grid grid-cols-2 gap-3">
                <Input
                  label="First Response (hrs)"
                  type="number"
                  min="1"
                  value={slaDraft?.[prio]?.response ?? (prio === 'high' ? 1 : prio === 'medium' ? 4 : 8)}
                  onChange={(e) =>
                    setSlaDraft({
                      ...slaDraft,
                      [prio]: { ...(slaDraft?.[prio] || {}), response: Number(e.target.value) || 1 },
                    })
                  }
                />
                <Input
                  label="Resolution (hrs)"
                  type="number"
                  min="1"
                  value={slaDraft?.[prio]?.resolution ?? slaDraft?.[`${prio}Hours`] ?? 4}
                  onChange={(e) => {
                    const val = Number(e.target.value) || 4
                    setSlaDraft({
                      ...slaDraft,
                      [`${prio}Hours`]: val,
                      [prio]: { ...(slaDraft?.[prio] || {}), resolution: val },
                    })
                  }}
                />
              </div>
            </div>
          ))}
          <Select
            label="Linked Business Hours Set"
            value={slaDraft?.businessHoursId || bhDraft[0]?.id || ''}
            onChange={(e) => setSlaDraft({ ...slaDraft, businessHoursId: e.target.value })}
            options={bhDraft.map((b) => ({ value: b.id, label: b.name }))}
          />
          <div className="p-3.5 rounded-xl border border-slate-200 space-y-2">
            <div className="text-xs font-semibold text-ink-900">Escalation Milestones</div>
            <div className="text-xs text-slate-600 flex items-center justify-between">
              <span>50% Elapsed</span>
              <Badge tone="sky">Notify Owner Agent</Badge>
            </div>
            <div className="text-xs text-slate-600 flex items-center justify-between">
              <span>80% Elapsed</span>
              <Badge tone="amber">Notify Agent (High Perm) + Audit</Badge>
            </div>
            <div className="text-xs text-slate-600 flex items-center justify-between">
              <span>100% Breach</span>
              <Badge tone="rose">Mark Escalated + Re-route</Badge>
            </div>
          </div>
        </div>
      </Drawer>

      {/* Automatic Notifications Drawer (7 templates) */}
      <Drawer
        open={activeKey === 'alerts'}
        onClose={() => setActiveKey(null)}
        title="Automatic Notifications"
        subtitle="Variables supported: {{ticket_id}}, {{customer_name}}, {{agent_name}}, {{approve_link}}"
        size="lg"
        footer={
          <>
            <Button variant="secondary" onClick={() => setActiveKey(null)}>
              Cancel
            </Button>
            <Button
              onClick={() => {
                updateTicketSettings(
                  companyId,
                  { notificationTemplates: tplDraft },
                  'Notification templates updated'
                )
                setActiveKey(null)
              }}
            >
              Save Templates
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          {Object.entries(tplDraft).map(([key, tpl]) => (
            <div key={key} className="p-4 rounded-xl border border-slate-200 bg-white space-y-2.5">
              <div className="flex items-center justify-between gap-3">
                <div className="text-sm font-semibold text-ink-900">{tpl.label || key}</div>
                <Toggle
                  checked={Boolean(tpl.enabled)}
                  onChange={(val) =>
                    setTplDraft({
                      ...tplDraft,
                      [key]: { ...tpl, enabled: val },
                    })
                  }
                />
              </div>
              <Textarea
                value={tpl.body || ''}
                onChange={(e) =>
                  setTplDraft({
                    ...tplDraft,
                    [key]: { ...tpl, body: e.target.value },
                  })
                }
                rows={2}
              />
            </div>
          ))}
        </div>
      </Drawer>

      {/* Assignment & Escalation Rules Drawer */}
      <Drawer
        open={activeKey === 'assignment_rules'}
        onClose={() => setActiveKey(null)}
        title="Assignment & Escalation Rules"
        subtitle="Priority-to-tier mapping, per-agent capacity caps, and breach actions."
        size="md"
        footer={
          <>
            <Button variant="secondary" onClick={() => setActiveKey(null)}>
              Cancel
            </Button>
            <Button
              onClick={() => {
                updateTicketSettings(
                  companyId,
                  { assignment: assignDraft },
                  'Assignment & escalation rules saved'
                )
                setActiveKey(null)
              }}
            >
              Save Rules
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <Toggle
            checked={assignDraft.autoAssign !== false}
            onChange={(v) => setAssignDraft({ ...assignDraft, autoAssign: v })}
            label="Enable automatic load-balanced routing on ticket creation"
          />
          <div className="grid grid-cols-3 gap-2.5">
            {['high', 'medium', 'low'].map((p) => (
              <Select
                key={p}
                label={`${p.toUpperCase()} -> Tier`}
                value={assignDraft?.priorityTierMap?.[p] || (p === 'high' ? 'L1' : 'L2')}
                onChange={(e) =>
                  setAssignDraft({
                    ...assignDraft,
                    priorityTierMap: {
                      ...(assignDraft.priorityTierMap || {}),
                      [p]: e.target.value,
                    },
                  })
                }
                options={[
                  { value: 'L1', label: 'Agent L1' },
                  { value: 'L2', label: 'Agent L2' },
                ]}
              />
            ))}
          </div>
          <Input
            label="Open Ticket Capacity Limit per Agent"
            type="number"
            min="1"
            max="50"
            value={assignDraft.capacityLimit ?? 10}
            onChange={(e) =>
              setAssignDraft({ ...assignDraft, capacityLimit: Number(e.target.value) || 10 })
            }
          />
          <Select
            label="When No Online Agent is Free"
            value={assignDraft.fallbackAction || 'queue_alert_tl'}
            onChange={(e) => setAssignDraft({ ...assignDraft, fallbackAction: e.target.value })}
            options={[
              { value: 'queue_alert_tl', label: 'Keep in New Queue & Alert High-Permission Agents' },
              { value: 'assign_tl', label: 'Auto-assign to Agent (High Permission)' },
            ]}
          />
          <Toggle
            checked={assignDraft?.escalation?.autoEscalateOnBreach !== false}
            onChange={(v) =>
              setAssignDraft({
                ...assignDraft,
                escalation: { ...(assignDraft.escalation || {}), autoEscalateOnBreach: v },
              })
            }
            label="Auto-escalate & flag red on SLA breach"
          />
        </div>
      </Drawer>

      {/* Workflow Settings Drawer */}
      <Drawer
        open={activeKey === 'workflow_settings'}
        onClose={() => setActiveKey(null)}
        title="Workflow & Review Settings"
        subtitle="Configure Review auto-complete hours, approver role, SLA pause & sticky rules."
        size="md"
        footer={
          <>
            <Button variant="secondary" onClick={() => setActiveKey(null)}>
              Cancel
            </Button>
            <Button
              onClick={() => {
                updateTicketSettings(companyId, { workflow: wfDraft }, 'Workflow settings saved')
                setActiveKey(null)
              }}
            >
              Save Workflow
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Review Auto-Complete (Hours)"
              type="number"
              min="1"
              max="168"
              value={wfDraft.autoCompleteHours ?? 48}
              onChange={(e) =>
                setWfDraft({ ...wfDraft, autoCompleteHours: Number(e.target.value) || 48 })
              }
            />
            <Select
              label="Review Timer Mode"
              value={wfDraft.hoursMode || 'calendar'}
              onChange={(e) => setWfDraft({ ...wfDraft, hoursMode: e.target.value })}
              options={[
                { value: 'calendar', label: 'Calendar Hours' },
                { value: 'business', label: 'Business Hours Only' },
              ]}
            />
          </div>
          <Select
            label="Developer Request Approver Role"
            value={wfDraft.approverRole || 'tl'}
            onChange={(e) => setWfDraft({ ...wfDraft, approverRole: e.target.value })}
            options={[
              { value: 'tl', label: 'Agent (High Permission)' },
              { value: 'manager', label: 'Manager' },
              { value: 'admin', label: 'Support Administrator' },
            ]}
          />
          <div className="space-y-2.5 pt-2 border-t border-slate-100">
            <div className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              SLA Pause Rules
            </div>
            <Toggle
              checked={wfDraft.pauseSlaOnHold !== false}
              onChange={(v) => setWfDraft({ ...wfDraft, pauseSlaOnHold: v })}
              label="Pause SLA while On Hold"
            />
            <Toggle
              checked={Boolean(wfDraft.pauseSlaWithDev)}
              onChange={(v) => setWfDraft({ ...wfDraft, pauseSlaWithDev: v })}
              label="Pause SLA while With Developer"
            />
            <Toggle
              checked={wfDraft.pauseSlaInReview !== false}
              onChange={(v) => setWfDraft({ ...wfDraft, pauseSlaInReview: v })}
              label="Pause SLA while waiting in Customer Review"
            />
          </div>
          <div className="space-y-2.5 pt-2 border-t border-slate-100">
            <div className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Sticky Status Re-opening
            </div>
            <Toggle
              checked={wfDraft?.stickyStatuses?.on_hold !== false}
              onChange={(v) =>
                setWfDraft({
                  ...wfDraft,
                  stickyStatuses: { ...(wfDraft.stickyStatuses || {}), on_hold: v },
                })
              }
              label="Customer reply on On Hold moves ticket back to In Progress"
            />
            <Toggle
              checked={wfDraft?.stickyStatuses?.closed !== false}
              onChange={(v) =>
                setWfDraft({
                  ...wfDraft,
                  stickyStatuses: { ...(wfDraft.stickyStatuses || {}), closed: v },
                })
              }
              label="Customer reply on Complete moves ticket back to In Progress"
            />
          </div>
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
            <Toggle
              checked={formDraft?.technicalFields?.product !== false}
              onChange={(v) =>
                setFormDraft({
                  ...formDraft,
                  technicalFields: { ...(formDraft.technicalFields || {}), product: v, version: v, environment: v },
                })
              }
              label="Include technical fields (Product, Version, Environment, Steps to Reproduce)"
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

      {/* Quick Reply & Macros Drawer */}
      <Drawer
        open={activeKey === 'quick_reply'}
        onClose={() => setActiveKey(null)}
        title="Quick Replies & Macros"
        subtitle="Set up canned responses and one-click multi-action macros."
        size="lg"
      >
        <div className="space-y-6">
          <div className="space-y-3">
            <h3 className="text-sm font-semibold text-ink-900 flex items-center gap-1.5">
              <Zap className="w-4 h-4 text-amber-500" />
              One-Click Macros
            </h3>
            <form
              onSubmit={(e) => {
                e.preventDefault()
                if (!macroTitle.trim()) return
                addMacro(companyId, {
                  title: macroTitle,
                  replyBody: macroReply,
                  targetStatus: macroStatus || null,
                  addTag: macroTag,
                })
                setMacroTitle('')
                setMacroReply('')
                setMacroStatus('')
                setMacroTag('')
              }}
              className="p-4 rounded-xl bg-amber-50/50 border border-amber-200 space-y-3"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <Input
                  label="Macro Name"
                  placeholder="e.g., Request Logs & Hold"
                  value={macroTitle}
                  onChange={(e) => setMacroTitle(e.target.value)}
                  required
                />
                <Input
                  label="Add Tag (Optional)"
                  placeholder="e.g., needs-logs"
                  value={macroTag}
                  onChange={(e) => setMacroTag(e.target.value)}
                />
              </div>
              <Select
                label="Set Status (Optional)"
                value={macroStatus}
                onChange={(e) => setMacroStatus(e.target.value)}
                placeholder="No status change"
                options={[
                  { value: 'on_hold', label: 'On Hold' },
                  { value: 'in_progress', label: 'In Progress' },
                  { value: 'resolved', label: 'Review' },
                ]}
              />
              <Textarea
                label="Public Reply Template"
                placeholder="Hi {{customer_name}}, please share HAR logs for {{ticket_id}}..."
                value={macroReply}
                onChange={(e) => setMacroReply(e.target.value)}
                rows={2}
              />
              <Button type="submit" size="sm" leftIcon={<Plus className="w-3.5 h-3.5" />}>
                Create Macro
              </Button>
            </form>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {(settings.macros || []).map((mac) => (
                <div key={mac.id} className="p-3 rounded-xl border border-slate-200 bg-white space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-ink-900">{mac.title}</span>
                    {mac.targetStatus && <Badge tone="amber">{mac.targetStatus}</Badge>}
                  </div>
                  <p className="text-[11px] text-slate-600 line-clamp-2">{mac.replyBody}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-3 pt-4 border-t border-slate-200">
            <h3 className="text-sm font-semibold text-ink-900">Quick Reply Templates</h3>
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

      {/* Branding & Portal Drawer (UI Preview Only) */}
      <Drawer
        open={activeKey === 'branding'}
        onClose={() => setActiveKey(null)}
        title="Branding & Portal"
        subtitle="Customize how your tenant-branded support portal appears to customers."
        size="md"
        footer={
          <>
            <Button variant="secondary" onClick={() => setActiveKey(null)}>
              Cancel
            </Button>
            <Button
              onClick={() => {
                updateTicketSettings(companyId, { branding: brandingDraft }, 'Branding settings saved')
                setActiveKey(null)
              }}
            >
              Save Branding
            </Button>
          </>
        }
      >
        <div className="space-y-5">
          <div className="rounded-xl border border-slate-200 p-4 bg-slate-50/70 space-y-2">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              Live Portal Header Preview
            </div>
            <div
              className="rounded-lg px-4 py-3 text-white flex items-center justify-between shadow-sm"
              style={{ backgroundColor: brandingDraft.accentColor || '#16A34A' }}
            >
              <div className="flex items-center gap-2.5">
                {brandingDraft.logoUrl ? (
                  <img
                    src={brandingDraft.logoUrl}
                    alt="Portal logo preview"
                    className="w-7 h-7 rounded bg-white/90 object-contain p-0.5"
                  />
                ) : (
                  <div className="w-7 h-7 rounded bg-white/20 flex items-center justify-center text-xs font-bold">
                    {(brandingDraft.displayName || 'A').slice(0, 1).toUpperCase()}
                  </div>
                )}
                <span className="text-sm font-semibold">{brandingDraft.displayName || 'AskEva Support'}</span>
              </div>
              <span className="text-[11px] opacity-90">/portal/{brandingDraft.portalSlug || 'workspace'}</span>
            </div>
            <p className="text-[11px] text-slate-500">{brandingDraft.footerText}</p>
          </div>

          <Input
            label="Workspace Display Name"
            placeholder="e.g., Nexora Support Hub"
            value={brandingDraft.displayName || ''}
            onChange={(e) => setBrandingDraft({ ...brandingDraft, displayName: e.target.value })}
          />
          <Input
            label="Portal URL Slug"
            placeholder="e.g., nexora-tech"
            value={brandingDraft.portalSlug || ''}
            onChange={(e) =>
              setBrandingDraft({
                ...brandingDraft,
                portalSlug: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '-'),
              })
            }
          />
          <Input
            label="Support Contact Email"
            type="email"
            placeholder="support@company.com"
            value={brandingDraft.supportEmail || ''}
            onChange={(e) => setBrandingDraft({ ...brandingDraft, supportEmail: e.target.value })}
          />
          <Input
            label="Logo Image URL (Optional)"
            placeholder="https://example.com/logo.png"
            value={brandingDraft.logoUrl || ''}
            onChange={(e) => setBrandingDraft({ ...brandingDraft, logoUrl: e.target.value })}
          />
          <div className="space-y-2">
            <label className="block text-xs font-medium text-slate-700">Brand Accent Color</label>
            <div className="flex flex-wrap items-center gap-2">
              {['#16A34A', '#059669', '#2563EB', '#4F46E5', '#7C3AED', '#0F172A'].map((hex) => (
                <button
                  key={hex}
                  type="button"
                  aria-label={`Select color ${hex}`}
                  onClick={() => setBrandingDraft({ ...brandingDraft, accentColor: hex })}
                  className={cn(
                    'w-8 h-8 rounded-full border-2 transition-transform cursor-pointer',
                    brandingDraft.accentColor === hex
                      ? 'border-slate-900 scale-110'
                      : 'border-white shadow-sm'
                  )}
                  style={{ backgroundColor: hex }}
                />
              ))}
            </div>
          </div>
          <Input
            label="Portal Footer Text"
            placeholder="Powered by AskEva Ticketing"
            value={brandingDraft.footerText || ''}
            onChange={(e) => setBrandingDraft({ ...brandingDraft, footerText: e.target.value })}
          />
        </div>
      </Drawer>
    </div>
  )
}
