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
} from '@/components/tabs/TicketSettingsTabs'
import {
  Badge,
  Button,
  Checkbox,
  Input,
  SearchInput,
  Select,
  Textarea,
  Toggle,
} from '@/components/elements'
import { useDispatch, useSelector, useStore } from 'react-redux'
import { addMacro, selectTicketSettings, updateTicketSettings } from '@/redux/slices/financeSlice'
import { addCannedReply } from '@/redux/slices/ticketsSlice'
import { addToast } from '@/redux/slices/toastsSlice'
import { cn } from '@/utils/helpers/cn'
import { getTicketSettingsSections } from '@/utils/entities/settingsUtils'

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

const SECTIONS = getTicketSettingsSections()

function SettingCard({ item, onClick }) {
  const Icon = item.icon
  return (
    <Button
      variant="plain"
      onClick={() => onClick(item)}
      className={cn(
        'ticket-settings-click-button',
        item.comingSoon
          ? 'clickable ticket-settings-click-button-coming-soon'
          : 'clickable shadow ticket-settings-click-button-not-coming-soon hover-group'
      )}
    >
      {item.comingSoon && (
        <span className="text-10px bold caps pb-1 pad-top ticket-settings-coming-soon-label">
          COMING SOON
        </span>
      )}

      <div
        className={cn(
          'row rounded-3 smooth size-10-justify-center',
          item.comingSoon
            ? 'bg-primary-50 ticket-settings-icon-box-coming-soon'
            : 'ticket-settings-icon-box-not-coming-soon'
        )}
      >
        <Icon className="ticket-settings-icon" />
      </div>

      <div className="stack-tight ticket-settings-title-stack">
        <h3
          className={cn(
            'text-body text-semibold',
            item.comingSoon ? 'text-faint' : 'ticket-settings-title-heading-not-coming-soon'
          )}
        >
          {item.title}
        </h3>
        <p
          className={cn(
            'text-small-leading-1-625',
            item.comingSoon ? 'text-faint' : 'text-muted'
          )}
        >
          {item.description}
        </p>
      </div>
    </Button>
  )
}

export default function TicketSettingsPage() {
  const dispatch = useDispatch()
  const store = useStore()
  const currentUser = useSelector((s) => s.auth.currentUser)
  const cannedReplies = useSelector((s) => s.tickets.cannedReplies)

  const companyId = currentUser?.companyId || 'comp-nexora'
  const settings = selectTicketSettings(store.getState(), companyId)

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
    const fresh = selectTicketSettings(store.getState(), companyId)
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
    dispatch(updateTicketSettings(companyId, { recentKeys: updatedRecent }, null))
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
    <div className="stack-xl full-width">
      {!activeKey ? (
        <>
          {/* Header matching AskEva Ticketing Settings */}
          <div className="stack-column-gap-4 between page-header-center">
            <div className="row gap-3 wrap">
              <h1 className="page-title-ink">Ticket Settings</h1>
              <span className="is-hidden text-pale dot-separator-wide">|</span>
              <div className="row text-small text-muted gap-1-5">
                <span className="text-primary medium">Home</span>
                <span>&gt;</span>
                <span className="text-semibold text-primary-dark">Ticket Settings</span>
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
                <h2 className="text-large text-semibold text-body-2">{sec.title}</h2>
                <div className="grid-1 gap-4 card-grid">
                  {items.map((item) => (
                    <SettingCard key={`${sec.title}-${item.key}`} item={item} onClick={openCard} />
                  ))}
                </div>
              </section>
            )
          })}
        </>
      ) : (
        <div className="stack-lg full-width">
          {/* Sub-page Header with Back Button */}
          <div className="row between gap-3 wrap">
            <div className="stack-xs">
              <div className="row gap-3 wrap">
                <h1 className="page-title-ink">Ticket Settings</h1>
                <span className="is-hidden text-pale dot-separator-wide">|</span>
                <div className="row text-small text-muted gap-1-5">
                  <Button
                    variant="plain"
                    onClick={() => setActiveKey(null)}
                    className="text-primary medium hover-underline clickable"
                  >
                    Ticket Settings
                  </Button>
                  <span>&gt;</span>
                  <span className="text-semibold text-primary-dark">{activeMeta?.title}</span>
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
        <div className="stack-lg rounded-4-border-80 p-6-bg-surface-shadow">
          <div>
            <h2 className="text-large bold text-strong-2">Business Hours &amp; Holidays</h2>
            <p className="text-small text-muted mt-0-5">
              Configure multiple shift schedules, timezones, and holidays excluded from SLA.
            </p>
          </div>
        <div className="stack-xl">
          <div className="stack-sm">
            <div className="row between">
              <h3 className="text-body semibold-ink">Business Hour Sets</h3>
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
              <div key={bh.id} className="stack-sm rounded-3-border p-4 bg-surface-muted-70">
                <div className="row between pb-1 gap-2">
                  <Badge tone={bh.isDefault ? 'emerald' : 'slate'}>
                    {bh.isDefault ? 'Active Default Schedule' : 'Secondary Schedule'}
                  </Badge>
                  {!bh.isDefault && (
                    <Button
                      variant="plain"
                      onClick={() =>
                        setBhDraft(
                          bhDraft.map((item) => ({ ...item, isDefault: item.id === bh.id }))
                        )
                      }
                      className="text-small text-semibold hover-underline clickable text-primary-dark"
                    >
                      Set as Active Default
                    </Button>
                  )}
                </div>
                <div className="grid-1 gap-3 three-column-grid-tight">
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
                  <div className="stack-sm p-3-5-bg-surface rounded-3 ticket-settings-rotational-shift-schedule-card">
                    <div className="row between wrap-gap-2">
                      <span className="text-11px text-semibold caps text-primary-dark">
                        Rotational Shift Schedule
                      </span>
                      <Select
                        bare
                        size="small"
                        value={bh.rotationCycle || 'Weekly'}
                        onChange={(e) => {
                          const next = [...bhDraft]
                          next[idx] = { ...bh, rotationCycle: e.target.value }
                          setBhDraft(next)
                        }}
                      >
                        <option value="Daily">Daily Rotation</option>
                        <option value="Weekly">Weekly Rotation</option>
                        <option value="Bi-Weekly">Bi-Weekly Rotation</option>
                        <option value="Monthly">Monthly Rotation</option>
                      </Select>
                    </div>
                    <div className="grid-1 gap-2-5 ticket-settings-grid">
                      {(bh.rotationalShifts || [
                        { name: 'Morning Shift', start: '06:00', end: '14:00' },
                        { name: 'Afternoon Shift', start: '14:00', end: '22:00' },
                        { name: 'Night Shift', start: '22:00', end: '06:00' },
                      ]).map((rs, rIdx) => (
                        <div key={rIdx} className="field-stack text-small rounded-2-border p-2-5 bg-surface-muted-70">
                          <div className="text-semibold-title">{rs.name}</div>
                          <div className="row gap-1-5">
                            <Input
                              bare
                              type="time"
                              value={rs.start}
                              onChange={(e) => {
                                const next = [...bhDraft]
                                const shifts = [...(bh.rotationalShifts || [])]
                                shifts[rIdx] = { ...rs, start: e.target.value }
                                next[idx] = { ...bh, rotationalShifts: shifts }
                                setBhDraft(next)
                              }}
                              className="text-11px bg-surface code-text rounded-1-border ticket-settings-input"
                            />
                            <span className="text-faint">&ndash;</span>
                            <Input
                              bare
                              type="time"
                              value={rs.end}
                              onChange={(e) => {
                                const next = [...bhDraft]
                                const shifts = [...(bh.rotationalShifts || [])]
                                shifts[rIdx] = { ...rs, end: e.target.value }
                                next[idx] = { ...bh, rotationalShifts: shifts }
                                setBhDraft(next)
                              }}
                              className="text-11px bg-surface code-text rounded-1-border ticket-settings-input"
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
                <div className="stack-xs">
                  <span className="text-11px text-muted text-semibold caps">
                    Per-Day Shifts & Split Shifts
                  </span>
                  <div className="grid-1 gap-2 form-grid-tight">
                    {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((day) => {
                      const rawBlocks = bh.days?.[day] || []
                      const blocks = rawBlocks.map((b) =>
                        Array.isArray(b) ? { start: b[0], end: b[1] } : b
                      )
                      return (
                        <div key={day} className="row text-small rounded-2-border between p-2-5 ticket-settings-day-card">
                          <span className="semibold-ink ticket-settings-day-label">{day}</span>
                          <div className="row fill-space wrap gap-1">
                            {blocks.length === 0 ? (
                              <span className="text-faint">Off</span>
                            ) : blocks.length === 1 ? (
                              <div className="row gap-1">
                                <Input
                                  bare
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
                                  className="text-10px code-text rounded-1-border text-primary-800 ticket-settings-input-2"
                                />
                                <span>–</span>
                                <Input
                                  bare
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
                                  className="text-10px code-text rounded-1-border text-primary-800 ticket-settings-input-2"
                                />
                              </div>
                            ) : (
                              blocks.map((b, bi) => (
                                <span key={bi} className="text-10px p-0-5x1-5 bg-primary-50 code-text rounded-1 ticket-settings-start-label">
                                  {b.start}–{b.end}
                                </span>
                              ))
                            )}
                          </div>
                          <Button
                            variant="plain"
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
                            className="text-10px medium hover-underline clickable keep-size ticket-settings-add-button"
                          >
                            {blocks.length === 0 ? '+Add' : blocks.length === 1 ? 'Split' : 'Set Off'}
                          </Button>
                        </div>
                      )
                    })}
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="stack-sm pt-2-border-top">
            <div className="row between wrap-gap-2">
              <h3 className="row text-body semibold-ink gap-2">
                <CalendarDays className="icon-md text-primary" />
                Attachable Holidays
              </h3>
              {newHolDate && (
                <span className="text-small medium text-primary-dark bg-primary-50 rounded-2 ticket-settings-detected-weekday-label">
                  Detected Weekday:{' '}
                  <strong>
                    {new Date(`${newHolDate}T00:00:00`).toLocaleDateString('en-US', { weekday: 'long' })}
                  </strong>
                </span>
              )}
            </div>
            <div className="grid-1 gap-2 ticket-settings-add-holiday-grid">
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
            <div className="divided-list rounded-3-border bg-surface">
              {holidaysDraft.map((h) => {
                const wd =
                  h.weekday ||
                  (h.date
                    ? new Date(`${h.date}T00:00:00`).toLocaleDateString('en-US', { weekday: 'short' })
                    : '')
                return (
                <div key={h.id} className="row text-small between p-2-5x4">
                  <div className="row gap-2">
                    <span className="semibold-ink">{h.name}</span>
                    <span className="text-muted code-text">{h.date}</span>
                    {wd && <Badge tone="amber">{wd} &middot; Week Off</Badge>}
                  </div>
                  <Button
                    variant="plain"
                    onClick={() => setHolidaysDraft(holidaysDraft.filter((x) => x.id !== h.id))}
                    className="text-faint p-1 hover-danger-600"
                  >
                    <Trash2 className="icon-sm" />
                  </Button>
                </div>
                )
              })}
            </div>
          </div>
          </div>
          <div className="justify-end flex-gap-2 pt-4 border-top-light">
            <Button variant="secondary" onClick={() => setActiveKey(null)}>
              Cancel
            </Button>
            <Button
              onClick={() => {
                const defaultSet = bhDraft.find((b) => b.isDefault) || bhDraft[0]
                dispatch(updateTicketSettings(
                  companyId,
                  {
                    businessHours: bhDraft,
                    holidays: holidaysDraft,
                    ...(defaultSet
                      ? { sla: { ...settings.sla, businessHoursId: defaultSet.id, businessHourId: defaultSet.id } }
                      : {}),
                  },
                  'Business hours & holidays saved'
                ))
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
        <div className="stack-lg rounded-4-border-80 p-6-bg-surface-shadow">
          <div>
            <h2 className="text-large bold text-strong-2">SLA Policies</h2>
            <p className="text-small text-muted mt-0-5">
              Response &amp; resolution targets, linked business hours, and 50%/80%/breach actions.
            </p>
          </div>
        <div className="stack-md">
          <div className="row text-small gap-3 rounded-3 p-3-5 ticket-settings-supports-first-response-panel">
            <AlarmClock className="icon-md keep-size text-primary-dark" />
            <span>
              Supports First Response & Resolution SLA targets with automated 50%, 80%, and Breach triggers.
            </span>
          </div>
          {['high', 'medium', 'low'].map((prio) => (
            <div key={prio} className="rounded-3-border stack-sm-tight p-3-5 ticket-settings-prio-panel">
              <div className="text-small bold caps text-ink">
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
          <div className="stack-xs rounded-3-border p-3-5">
            <div className="text-small semibold-ink">Escalation Milestones</div>
            <div className="row text-small between text-secondary">
              <span>50% Elapsed</span>
              <Badge tone="sky">Notify Owner Agent</Badge>
            </div>
            <div className="row text-small between text-secondary">
              <span>80% Elapsed</span>
              <Badge tone="amber">Notify Agent (High Perm) + Audit</Badge>
            </div>
            <div className="row text-small between text-secondary">
              <span>100% Breach</span>
              <Badge tone="rose">Mark Escalated + Re-route</Badge>
            </div>
          </div>
        </div>
          <div className="justify-end flex-gap-2 pt-4 border-top-light">
            <Button variant="secondary" onClick={() => setActiveKey(null)}>
              Cancel
            </Button>
            <Button
              onClick={() => {
                dispatch(updateTicketSettings(companyId, { sla: slaDraft }, 'SLA policies updated'))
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
            dispatch(updateTicketSettings(
              companyId,
              { notificationTemplates: tplDraft },
              'Notification configuration saved'
            ))
          }}
        />
      )}

      {/* Assignment & Escalation Rules Page */}
      {activeKey === 'assignment_rules' && (
        <div className="stack-lg rounded-4-border-80 p-6-bg-surface-shadow">
          <div>
            <h2 className="text-large bold text-strong-2">Assignment &amp; Escalation Rules</h2>
            <p className="text-small text-muted mt-0-5">
              Priority-to-tier mapping, per-agent capacity caps, and breach actions.
            </p>
          </div>
        <div className="stack-md">
          <Toggle
            checked={assignDraft.autoAssign !== false}
            onChange={(v) => setAssignDraft({ ...assignDraft, autoAssign: v })}
            label="Enable automatic load-balanced routing on ticket creation"
          />
          <div className="gap-2-5 grid-cols-3">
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
          <div className="justify-end flex-gap-2 pt-4 border-top-light">
            <Button variant="secondary" onClick={() => setActiveKey(null)}>
              Cancel
            </Button>
            <Button
              onClick={() => {
                dispatch(updateTicketSettings(
                  companyId,
                  { assignment: assignDraft },
                  'Assignment & escalation rules saved'
                ))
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
        <div className="stack-lg rounded-4-border-80 p-6-bg-surface-shadow">
          <div>
            <h2 className="text-large bold text-strong-2">Workflow &amp; Review Settings</h2>
            <p className="text-small text-muted mt-0-5">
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
          <div className="stack-sm-tight pt-2-border-top-light">
            <div className="text-small text-muted text-semibold caps">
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
          <div className="stack-sm-tight pt-2-border-top-light">
            <div className="text-small text-muted text-semibold caps">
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
          <div className="justify-end flex-gap-2 pt-4 border-top-light">
            <Button variant="secondary" onClick={() => setActiveKey(null)}>
              Cancel
            </Button>
            <Button
              onClick={() => {
                dispatch(updateTicketSettings(companyId, { workflow: wfDraft }, 'Workflow settings saved'))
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
        <div className="stack-lg rounded-4-border-80 max-w-168 p-6-bg-surface-shadow">
          <div>
            <h2 className="text-large bold text-strong-2">Department Configuration</h2>
            <p className="text-small text-muted mt-0-5">
              Customize ticket departments, categories, and routing tags.
            </p>
          </div>
        <div className="stack-md">
          <div className="flex-gap-2">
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
          <div className="divided-list rounded-3-border bg-surface">
            {deptDraft.map((d) => (
              <div key={d} className="row between data-cell-compact">
                <span className="text-body medium text-ink">{d}</span>
                <Button
                  variant="plain"
                  onClick={() => setDeptDraft(deptDraft.filter((x) => x !== d))}
                  aria-label={`Remove ${d}`}
                  className="p-1-5-rounded-2 text-faint hover-bg-danger-50 hover-danger-600"
                >
                  <Trash2 className="icon-md" />
                </Button>
              </div>
            ))}
          </div>
          </div>
          <div className="justify-end flex-gap-2 pt-4 border-top-light">
            <Button variant="secondary" onClick={() => setActiveKey(null)}>
              Cancel
            </Button>
            <Button
              onClick={() => {
                dispatch(updateTicketSettings(companyId, { departments: deptDraft }, 'Departments updated'))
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
          onSaveAll={(patch, msg) => dispatch(updateTicketSettings(companyId, patch, msg))}
          addToast={(...args) => dispatch(addToast(...args))}
        />
      )}

      {/* Webhook Configuration Page */}
      {activeKey === 'webhook' && (
        <WebhookConfigPage
          webhookDraft={webhookDraft}
          setWebhookDraft={setWebhookDraft}
          onSave={() =>
            dispatch(updateTicketSettings(companyId, { webhook: webhookDraft }, 'Webhook configuration saved'))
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
          addToast={(...args) => dispatch(addToast(...args))}
        />
      )}

      {/* Quick Reply & Macros Page */}
      {activeKey === 'quick_reply' && (
        <QuickReplyConfigPage
          companyId={companyId}
          companyQuickReplies={companyQuickReplies}
          addCannedReply={(...args) => dispatch(addCannedReply(...args))}
          settings={settings}
          addMacro={(...args) => dispatch(addMacro(...args))}
        />
      )}

      {/* Video Note Configuration Page */}
      {activeKey === 'video_note' && (
        <VideoNoteConfigPage
          settings={settings}
          videoDraft={videoDraft}
          setVideoDraft={setVideoDraft}
          onSaveSettings={() =>
            dispatch(updateTicketSettings(companyId, { videoNote: videoDraft }, 'Video note settings saved'))
          }
          onSaveNotes={(nextNotes) =>
            dispatch(updateTicketSettings(companyId, { videoNotes: nextNotes }, 'Video notes updated'))
          }
        />
      )}
        </div>
      )}
    </div>
  )
}
