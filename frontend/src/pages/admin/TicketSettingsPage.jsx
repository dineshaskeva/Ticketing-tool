import { useMemo, useState } from 'react'
import {
  AlarmClock,
  ArrowLeft,
  Bell,
  Box,
  CalendarDays,
  Clock,
  GitFork,
  Globe,
  MessageSquareMore,
  Plus,
  Route,
  Siren,
  Sliders,
  Trash2,
  Video,
} from 'lucide-react'
import {
  NotificationConfigPage,
  QuickReplyConfigPage,
  TicketingFormConfigPage,
  VideoNoteConfigPage,
  WebhookConfigPage,
} from '@/components/admin/TicketSettingsSubpages'
import {
  Badge,
  Button,
  Checkbox,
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
import { cn } from '@/utils/helpers/cn'

const SETTINGS_CATALOG = {
  business_hours: {
    key: 'business_hours',
    title: 'Business Hours & Holidays',
    description: 'Configure multi-set shifts, timezones, and company holidays',
    icon: Clock,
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
    keys: ['departments', 'ticket_form', 'business_hours'],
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
        'ticket-settings-click-button',
        item.comingSoon
          ? 'ticket-settings-click-button-coming-soon'
          : 'ticket-settings-click-button-not-coming-soon hover-group'
      )}
    >
      {item.comingSoon && (
        <span className="ticket-settings-coming-soon-label">
          COMING SOON
        </span>
      )}

      <div
        className={cn(
          'ticket-settings-icon-box',
          item.comingSoon
            ? 'ticket-settings-icon-box-coming-soon'
            : 'ticket-settings-icon-box-not-coming-soon'
        )}
      >
        <Icon className="ticket-settings-icon" />
      </div>

      <div className="ticket-settings-title-stack">
        <h3
          className={cn(
            'ticket-settings-title-heading',
            item.comingSoon ? 'text-faint' : 'ticket-settings-title-heading-not-coming-soon'
          )}
        >
          {item.title}
        </h3>
        <p
          className={cn(
            'ticket-settings-description-text',
            item.comingSoon ? 'text-faint' : 'text-muted'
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

  const activeMeta = activeKey ? SETTINGS_CATALOG[activeKey] : null

  return (
    <div className="page-stack">
      {!activeKey ? (
        <>
          {/* Header matching AskEva Ticketing Settings */}
          <div className="page-header-center">
            <div className="wrap-row-lg">
              <h1 className="page-title-ink">Ticket Settings</h1>
              <span className="dot-separator-wide">|</span>
              <div className="meta-row">
                <span className="ticket-settings-home-label">Home</span>
                <span>&gt;</span>
                <span className="text-semibold-primary-dark">Ticket Settings</span>
              </div>
            </div>
            <SearchInput
              value={search}
              onChange={setSearch}
              placeholder="Search settings..."
              className="search-width"
            />
          </div>

          {/* Categorized Sections */}
          {SECTIONS.map((sec) => {
            const items = sec.keys
              .map((k) => SETTINGS_CATALOG[k])
              .filter((item) => item && matchesFilter(item))
            if (items.length === 0) return null

            return (
              <section key={sec.title} className="stack-sm">
                <h2 className="ticket-settings-title-heading-2">{sec.title}</h2>
                <div className="card-grid">
                  {items.map((item) => (
                    <SettingCard key={`${sec.title}-${item.key}`} item={item} onClick={openCard} />
                  ))}
                </div>
              </section>
            )
          })}
        </>
      ) : (
        <div className="page-stack-compact">
          {/* Sub-page Header with Back Button */}
          <div className="wrap-bar-lg">
            <div className="stack-xs">
              <div className="wrap-row-lg">
                <h1 className="page-title-ink">Ticket Settings</h1>
                <span className="dot-separator-wide">|</span>
                <div className="meta-row">
                  <button
                    type="button"
                    onClick={() => setActiveKey(null)}
                    className="ticket-settings-active-key-button"
                  >
                    Ticket Settings
                  </button>
                  <span>&gt;</span>
                  <span className="text-semibold-primary-dark">{activeMeta?.title}</span>
                </div>
              </div>
              <Button
                size="sm"
                leftIcon={<ArrowLeft className="icon-sm" />}
                onClick={() => setActiveKey(null)}
              >
                Back
              </Button>
            </div>
          </div>

      {/* Business Hours & Holidays Page */}
      {activeKey === 'business_hours' && (
        <div className="card-roomy">
          <div>
            <h2 className="section-title">Business Hours &amp; Holidays</h2>
            <p className="text-small-muted-spaced">
              Configure multiple shift schedules, timezones, and holidays excluded from SLA.
            </p>
          </div>
        <div className="stack-xl">
          <div className="stack-sm">
            <div className="bar">
              <h3 className="card-title-ink">Business Hour Sets</h3>
              <Button
                size="sm"
                variant="secondary"
                leftIcon={<Plus className="icon-sm" />}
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
              <div key={bh.id} className="ticket-settings-active-default-schedule-panel">
                <div className="ticket-settings-active-default-schedule-bar">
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
                      className="ticket-settings-bh-draft-button"
                    >
                      Set as Active Default
                    </button>
                  )}
                </div>
                <div className="three-column-grid-tight">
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
                    label="Shift Mode"
                    value={bh.shiftMode || 'fixed'}
                    onChange={(e) => {
                      const next = [...bhDraft]
                      next[idx] = {
                        ...bh,
                        shiftMode: e.target.value,
                        rotationCycle: bh.rotationCycle || 'Weekly',
                        rotationalShifts: bh.rotationalShifts || [
                          { name: 'Morning Shift', start: '06:00', end: '14:00' },
                          { name: 'Afternoon Shift', start: '14:00', end: '22:00' },
                          { name: 'Night Shift', start: '22:00', end: '06:00' },
                        ],
                      }
                      setBhDraft(next)
                    }}
                    options={[
                      { value: 'fixed', label: 'Standard Fixed Shift' },
                      { value: 'rotational', label: 'Rotational Shift' },
                    ]}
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
                {bh.shiftMode === 'rotational' && (
                  <div className="ticket-settings-rotational-shift-schedule-card">
                    <div className="wrap-bar">
                      <span className="ticket-settings-rotational-shift-schedule-label">
                        Rotational Shift Schedule
                      </span>
                      <select
                        value={bh.rotationCycle || 'Weekly'}
                        onChange={(e) => {
                          const next = [...bhDraft]
                          next[idx] = { ...bh, rotationCycle: e.target.value }
                          setBhDraft(next)
                        }}
                        className="ticket-settings-daily-rotation-select"
                      >
                        <option value="Daily">Daily Rotation</option>
                        <option value="Weekly">Weekly Rotation</option>
                        <option value="Bi-Weekly">Bi-Weekly Rotation</option>
                        <option value="Monthly">Monthly Rotation</option>
                      </select>
                    </div>
                    <div className="ticket-settings-grid">
                      {(bh.rotationalShifts || [
                        { name: 'Morning Shift', start: '06:00', end: '14:00' },
                        { name: 'Afternoon Shift', start: '14:00', end: '22:00' },
                        { name: 'Night Shift', start: '22:00', end: '06:00' },
                      ]).map((rs, rIdx) => (
                        <div key={rIdx} className="ticket-settings-name-panel">
                          <div className="text-semibold-title">{rs.name}</div>
                          <div className="row-sm">
                            <input
                              type="time"
                              value={rs.start}
                              onChange={(e) => {
                                const next = [...bhDraft]
                                const shifts = [...(bh.rotationalShifts || [])]
                                shifts[rIdx] = { ...rs, start: e.target.value }
                                next[idx] = { ...bh, rotationalShifts: shifts }
                                setBhDraft(next)
                              }}
                              className="ticket-settings-input"
                            />
                            <span className="text-faint">&ndash;</span>
                            <input
                              type="time"
                              value={rs.end}
                              onChange={(e) => {
                                const next = [...bhDraft]
                                const shifts = [...(bh.rotationalShifts || [])]
                                shifts[rIdx] = { ...rs, end: e.target.value }
                                next[idx] = { ...bh, rotationalShifts: shifts }
                                setBhDraft(next)
                              }}
                              className="ticket-settings-input"
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
                <div className="stack-xs">
                  <span className="caps-label-small">
                    Per-Day Shifts & Split Shifts
                  </span>
                  <div className="form-grid-tight">
                    {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((day) => {
                      const rawBlocks = bh.days?.[day] || []
                      const blocks = rawBlocks.map((b) =>
                        Array.isArray(b) ? { start: b[0], end: b[1] } : b
                      )
                      return (
                        <div key={day} className="ticket-settings-day-card">
                          <span className="ticket-settings-day-label">{day}</span>
                          <div className="ticket-settings-row">
                            {blocks.length === 0 ? (
                              <span className="text-faint">Off</span>
                            ) : blocks.length === 1 ? (
                              <div className="row-xs">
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
                                  className="ticket-settings-input-2"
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
                                  className="ticket-settings-input-2"
                                />
                              </div>
                            ) : (
                              blocks.map((b, bi) => (
                                <span key={bi} className="ticket-settings-start-label">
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
                            className="ticket-settings-add-button"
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

          <div className="ticket-settings-attachable-holidays-stack">
            <div className="wrap-bar">
              <h3 className="ticket-settings-attachable-holidays-heading">
                <CalendarDays className="icon-md-primary" />
                Attachable Holidays
              </h3>
              {newHolDate && (
                <span className="ticket-settings-detected-weekday-label">
                  Detected Weekday:{' '}
                  <strong>
                    {new Date(`${newHolDate}T00:00:00`).toLocaleDateString('en-US', { weekday: 'long' })}
                  </strong>
                </span>
              )}
            </div>
            <div className="ticket-settings-add-holiday-grid">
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
                leftIcon={<Plus className="icon-md" />}
                onClick={() => {
                  if (!newHolName.trim() || !newHolDate) return
                  const weekdayShort = new Date(`${newHolDate}T00:00:00`).toLocaleDateString('en-US', { weekday: 'short' })
                  setHolidaysDraft([
                    ...holidaysDraft,
                    { id: `hol-${Date.now()}`, name: newHolName.trim(), date: newHolDate, weekday: weekdayShort },
                  ])
                  setBhDraft((prev) =>
                    prev.map((bh) =>
                      bh.isDefault
                        ? { ...bh, days: { ...(bh.days || {}), [weekdayShort]: [] } }
                        : bh
                    )
                  )
                  setNewHolName('')
                  setNewHolDate('')
                }}
              >
                Add Holiday
              </Button>
            </div>
            <div className="ticket-settings-box">
              {holidaysDraft.map((h) => {
                const wd =
                  h.weekday ||
                  (h.date
                    ? new Date(`${h.date}T00:00:00`).toLocaleDateString('en-US', { weekday: 'short' })
                    : '')
                return (
                <div key={h.id} className="ticket-settings-name-bar">
                  <div className="row">
                    <span className="ticket-settings-name-label">{h.name}</span>
                    <span className="ticket-settings-date-label">{h.date}</span>
                    {wd && <Badge tone="amber">{wd} &middot; Week Off</Badge>}
                  </div>
                  <button
                    type="button"
                    onClick={() => setHolidaysDraft(holidaysDraft.filter((x) => x.id !== h.id))}
                    className="ticket-settings-holidays-draft-button"
                  >
                    <Trash2 className="icon-sm" />
                  </button>
                </div>
                )
              })}
            </div>
          </div>
          </div>
          <div className="ticket-settings-cancel-actions">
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
          </div>
        </div>
      )}

      {/* SLA Policies Page */}
      {activeKey === 'sla_policies' && (
        <div className="card-roomy">
          <div>
            <h2 className="section-title">SLA Policies</h2>
            <p className="text-small-muted-spaced">
              Response &amp; resolution targets, linked business hours, and 50%/80%/breach actions.
            </p>
          </div>
        <div className="stack-md">
          <div className="ticket-settings-supports-first-response-panel">
            <AlarmClock className="ticket-settings-alarm-clock-icon" />
            <span>
              Supports First Response & Resolution SLA targets with automated 50%, 80%, and Breach triggers.
            </span>
          </div>
          {['high', 'medium', 'low'].map((prio) => (
            <div key={prio} className="ticket-settings-prio-panel">
              <div className="ticket-settings-prio-text">
                {prio} Priority Targets
              </div>
              <div className="half-grid">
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
          <div className="ticket-settings-escalation-milestones-panel">
            <div className="ticket-settings-escalation-milestones-text">Escalation Milestones</div>
            <div className="bar-secondary">
              <span>50% Elapsed</span>
              <Badge tone="sky">Notify Owner Agent</Badge>
            </div>
            <div className="bar-secondary">
              <span>80% Elapsed</span>
              <Badge tone="amber">Notify Agent (High Perm) + Audit</Badge>
            </div>
            <div className="bar-secondary">
              <span>100% Breach</span>
              <Badge tone="rose">Mark Escalated + Re-route</Badge>
            </div>
          </div>
        </div>
          <div className="ticket-settings-cancel-actions">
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
          </div>
        </div>
      )}

      {/* Notification Configuration Page */}
      {activeKey === 'alerts' && (
        <NotificationConfigPage
          tplDraft={tplDraft}
          setTplDraft={setTplDraft}
          onSave={() => {
            updateTicketSettings(
              companyId,
              { notificationTemplates: tplDraft },
              'Notification configuration saved'
            )
          }}
        />
      )}

      {/* Assignment & Escalation Rules Page */}
      {activeKey === 'assignment_rules' && (
        <div className="card-roomy">
          <div>
            <h2 className="section-title">Assignment &amp; Escalation Rules</h2>
            <p className="text-small-muted-spaced">
              Priority-to-tier mapping, per-agent capacity caps, and breach actions.
            </p>
          </div>
        <div className="stack-md">
          <Toggle
            checked={assignDraft.autoAssign !== false}
            onChange={(v) => setAssignDraft({ ...assignDraft, autoAssign: v })}
            label="Enable automatic load-balanced routing on ticket creation"
          />
          <div className="ticket-settings-grid-2">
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
          <div className="ticket-settings-cancel-actions">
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
          </div>
        </div>
      )}

      {/* Workflow Settings Page */}
      {activeKey === 'workflow_settings' && (
        <div className="card-roomy">
          <div>
            <h2 className="section-title">Workflow &amp; Review Settings</h2>
            <p className="text-small-muted-spaced">
              Configure Review auto-complete hours, approver role, SLA pause &amp; sticky rules.
            </p>
          </div>
        <div className="stack-md">
          <div className="half-grid">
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
          <div className="ticket-settings-sla-pause-rules-stack">
            <div className="caps-label">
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
          <div className="ticket-settings-sla-pause-rules-stack">
            <div className="caps-label">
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
          <div className="ticket-settings-cancel-actions">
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
          </div>
        </div>
      )}

      {/* Department Configuration Page */}
      {activeKey === 'departments' && (
        <div className="ticket-settings-department-configuration-card">
          <div>
            <h2 className="section-title">Department Configuration</h2>
            <p className="text-small-muted-spaced">
              Customize ticket departments, categories, and routing tags.
            </p>
          </div>
        <div className="stack-md">
          <div className="ticket-settings-add-row">
            <Input
              placeholder="Add department (e.g., DevOps, Billing)..."
              value={newDept}
              onChange={(e) => setNewDept(e.target.value)}
            />
            <Button
              leftIcon={<Plus className="icon-md" />}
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
          <div className="ticket-settings-box">
            {deptDraft.map((d) => (
              <div key={d} className="ticket-settings-bar">
                <span className="ticket-settings-label">{d}</span>
                <button
                  type="button"
                  onClick={() => setDeptDraft(deptDraft.filter((x) => x !== d))}
                  aria-label={`Remove ${d}`}
                  className="ticket-settings-dept-draft-button"
                >
                  <Trash2 className="icon-md" />
                </button>
              </div>
            ))}
          </div>
          </div>
          <div className="ticket-settings-cancel-actions">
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
          </div>
        </div>
      )}

      {/* Ticketing Form Configuration Page */}
      {activeKey === 'ticket_form' && (
        <TicketingFormConfigPage
          settings={settings}
          formDraft={formDraft}
          setFormDraft={setFormDraft}
          onSaveAll={(patch, msg) => updateTicketSettings(companyId, patch, msg)}
          addToast={addToast}
        />
      )}

      {/* Webhook Configuration Page */}
      {activeKey === 'webhook' && (
        <WebhookConfigPage
          webhookDraft={webhookDraft}
          setWebhookDraft={setWebhookDraft}
          onSave={() =>
            updateTicketSettings(companyId, { webhook: webhookDraft }, 'Webhook configuration saved')
          }
          onReset={() =>
            setWebhookDraft({
              enabled: false,
              url: '',
              eventType: 'custom',
              headers: [{ key: 'askeva', value: '123' }],
              events: [],
            })
          }
          addToast={addToast}
        />
      )}

      {/* Quick Reply & Macros Page */}
      {activeKey === 'quick_reply' && (
        <QuickReplyConfigPage
          companyId={companyId}
          companyQuickReplies={companyQuickReplies}
          addCannedReply={addCannedReply}
          settings={settings}
          addMacro={addMacro}
        />
      )}

      {/* Video Note Configuration Page */}
      {activeKey === 'video_note' && (
        <VideoNoteConfigPage
          settings={settings}
          videoDraft={videoDraft}
          setVideoDraft={setVideoDraft}
          onSaveSettings={() =>
            updateTicketSettings(companyId, { videoNote: videoDraft }, 'Video note settings saved')
          }
          onSaveNotes={(nextNotes) =>
            updateTicketSettings(companyId, { videoNotes: nextNotes }, 'Video notes updated')
          }
        />
      )}
        </div>
      )}
    </div>
  )
}
