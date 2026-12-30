import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  AlarmClock,
  Archive,
  Bell,
  CheckCheck,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Search,
  SlidersHorizontal,
  Ticket,
  Trash2,
} from 'lucide-react'
import { Badge, Button, Checkbox, EmptyState, Tabs } from '@/components/ui'
import { useAuthStore } from '@/store/authStore'
import { useNotificationStore } from '@/store/notificationStore'
import { useToastStore } from '@/store/toastStore'
import { normalizeRole } from '@/utils/domain/permissions'
import { cn } from '@/utils/helpers/cn'
import { formatDateTime, formatRelativeTime } from '@/utils/helpers/formatters'

const CATEGORIES = ['all', 'Ticket Updates', 'SLA Alerts', 'Subscription', 'Payments', 'System Updates']
const PREFS_KEY = 'askeva-notification-prefs-v1'
const DEFAULT_PREFS = {
  'Ticket Updates': { inApp: true, email: true, whatsapp: false },
  'SLA Alerts': { inApp: true, email: true, whatsapp: true },
  Subscription: { inApp: true, email: true, whatsapp: false },
  Payments: { inApp: true, email: true, whatsapp: false },
  'System Updates': { inApp: true, email: false, whatsapp: false },
}

function inferCategory(n) {
  if (n.category && CATEGORIES.includes(n.category)) return n.category
  const text = `${n.title || ''} ${n.message || ''}`.toLowerCase()
  if (text.includes('sla') || text.includes('breach') || text.includes('escalat')) return 'SLA Alerts'
  if (text.includes('payment') || text.includes('invoice') || text.includes('proof')) return 'Payments'
  if (text.includes('subscription') || text.includes('trial') || text.includes('plan')) return 'Subscription'
  if (text.includes('system') || text.includes('maintenance') || text.includes('permission')) return 'System Updates'
  return 'Ticket Updates'
}

export default function NotificationsPage() {
  const navigate = useNavigate()
  const currentUser = useAuthStore((s) => s.currentUser)
  const notifications = useNotificationStore((s) => s.notifications)
  const getForUser = useNotificationStore((s) => s.getForUser)
  const markAsRead = useNotificationStore((s) => s.markAsRead)
  const markAllRead = useNotificationStore((s) => s.markAllRead)
  const snoozeNotification = useNotificationStore((s) => s.snoozeNotification)
  const archiveNotification = useNotificationStore((s) => s.archiveNotification)
  const deleteNotification = useNotificationStore((s) => s.deleteNotification)
  const bulkMarkAsRead = useNotificationStore((s) => s.bulkMarkAsRead)
  const bulkDeleteNotifications = useNotificationStore((s) => s.bulkDeleteNotifications)
  const addToast = useToastStore((s) => s.addToast)

  const [tab, setTab] = useState('all')
  const [categoryFilter, setCategoryFilter] = useState('all')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [prefsOpen, setPrefsOpen] = useState(false)
  const [prefs, setPrefs] = useState(() => {
    try {
      const raw = localStorage.getItem(`${PREFS_KEY}-${currentUser?.id || 'default'}`)
      return raw ? { ...DEFAULT_PREFS, ...JSON.parse(raw) } : DEFAULT_PREFS
    } catch {
      return DEFAULT_PREFS
    }
  })

  const pageSize = 8

  const userNotifs = useMemo(
    () => (currentUser ? getForUser(currentUser) : []),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [currentUser, notifications, getForUser]
  )

  const activeNotifs = useMemo(
    () =>
      userNotifs.filter(
        (n) => !n.archived && (!n.snoozedUntil || new Date(n.snoozedUntil).getTime() <= Date.now())
      ),
    [userNotifs]
  )
  const unreadList = useMemo(() => activeNotifs.filter((n) => !n.read), [activeNotifs])
  const archivedList = useMemo(() => userNotifs.filter((n) => n.archived), [userNotifs])

  const filtered = useMemo(() => {
    const base = tab === 'unread' ? unreadList : tab === 'archived' ? archivedList : activeNotifs
    const q = search.trim().toLowerCase()
    return base.filter((n) => {
      if (categoryFilter !== 'all' && inferCategory(n) !== categoryFilter) return false
      if (!q) return true
      return (
        (n.title || '').toLowerCase().includes(q) ||
        (n.message || '').toLowerCase().includes(q) ||
        (n.ticketId || '').toLowerCase().includes(q)
      )
    })
  }, [tab, unreadList, archivedList, activeNotifs, categoryFilter, search])

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize))
  const safePage = Math.min(page, totalPages)
  const paginated = useMemo(
    () => filtered.slice((safePage - 1) * pageSize, safePage * pageSize),
    [filtered, safePage]
  )

  const togglePref = (cat, channel) => {
    setPrefs((prev) => {
      const next = {
        ...prev,
        [cat]: { ...(prev[cat] || {}), [channel]: !prev[cat]?.[channel] },
      }
      try {
        localStorage.setItem(`${PREFS_KEY}-${currentUser?.id || 'default'}`, JSON.stringify(next))
      } catch {
        // ignore
      }
      return next
    })
    addToast({ title: 'Notification preference saved', message: `${cat} (${channel}) updated.`, type: 'success' })
  }

  // Clickable notification redirect (Change 61)
  const openNotificationTarget = (notif) => {
    markAsRead(notif.id)
    if (!currentUser) return
    const role = normalizeRole(currentUser.role, currentUser.tier)
    const cat = inferCategory(notif)
    if (notif.ticketId) {
      const q = encodeURIComponent(notif.ticketId)
      if (role === 'CUSTOMER') navigate(`/customer/track?ticket=${q}`)
      else if (role === 'L1_AGENT') navigate(`/l1/tickets?ticket=${q}`)
      else if (role === 'L2_AGENT') navigate(`/l2/tickets?ticket=${q}`)
      else if (role === 'MANAGER') navigate(`/manager/kanban?ticket=${q}`)
      else if (role === 'BUSINESS_OWNER') navigate(`/owner/tickets?ticket=${q}`)
      else if (role === 'SUPER_ADMIN') navigate(`/superadmin`)
      return
    }
    if ((cat === 'Subscription' || cat === 'Payments') && role === 'BUSINESS_OWNER') {
      navigate('/owner/subscription')
    } else if (cat === 'System Updates' && role === 'BUSINESS_OWNER') {
      navigate('/owner/audit-logs')
    }
  }

  return (
    <div className="space-y-5 w-full">
      {/* Header + Search + Bulk Actions (Change 64) */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold text-ink-900">Notifications</h1>
          <p className="text-sm text-slate-600 mt-0.5">
            Real-time ticket assignments, SLA escalations, developer approvals, and customer updates.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative w-56">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value)
                setPage(1)
              }}
              placeholder="Search notifications..."
              className="w-full h-9 pl-8 pr-3 rounded-xl border border-slate-200 bg-white text-xs"
            />
          </div>
          {unreadList.length > 0 && (
            <Button
              variant="secondary"
              size="sm"
              leftIcon={<CheckCheck className="w-4 h-4 text-brand-600" />}
              onClick={() => markAllRead(currentUser)}
            >
              Mark all read ({unreadList.length})
            </Button>
          )}
        </div>
      </div>

      {/* Tabs + Category Filters (Change 59) */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <Tabs
          activeTab={tab}
          onChange={(next) => {
            setTab(next)
            setPage(1)
          }}
          tabs={[
            { key: 'all', label: 'All Notifications', count: activeNotifs.length },
            { key: 'unread', label: 'Unread', count: unreadList.length },
            { key: 'archived', label: 'Archived', count: archivedList.length },
          ]}
        />

        <div className="flex flex-wrap items-center gap-1.5">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => {
                setCategoryFilter(cat)
                setPage(1)
              }}
              className={cn(
                'px-2.5 py-1 rounded-full text-xs font-medium transition-colors cursor-pointer',
                categoryFilter === cat
                  ? 'bg-brand-600 text-white'
                  : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
              )}
            >
              {cat === 'all' ? 'All Categories' : cat}
            </button>
          ))}
        </div>
      </div>

      {/* Notification Preferences */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-3.5 shadow-sm space-y-3">
        <div className="flex items-center justify-end">
          <Button
            size="sm"
            variant="secondary"
            leftIcon={<SlidersHorizontal className="w-3.5 h-3.5" />}
            onClick={() => setPrefsOpen((v) => !v)}
          >
            {prefsOpen ? 'Hide Preferences' : 'Notification Preferences'}
          </Button>
        </div>

        {prefsOpen && (
          <div className="pt-3 border-t border-slate-100 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="text-slate-500 border-b border-slate-100">
                  <th className="py-2 pr-4 font-semibold">Event Category</th>
                  <th className="py-2 px-4 font-semibold">In-App</th>
                  <th className="py-2 px-4 font-semibold">Email</th>
                  <th className="py-2 px-4 font-semibold">WhatsApp</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {CATEGORIES.filter((c) => c !== 'all').map((cat) => (
                  <tr key={cat}>
                    <td className="py-2 pr-4 font-medium text-slate-800">{cat}</td>
                    {['inApp', 'email', 'whatsapp'].map((ch) => (
                      <td key={ch} className="py-2 px-4">
                        <Checkbox
                          checked={Boolean(prefs[cat]?.[ch])}
                          onChange={() => togglePref(cat, ch)}
                        />
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Notification List */}
      {paginated.length === 0 ? (
        <EmptyState
          icon={<Bell className="w-6 h-6" />}
          title={tab === 'unread' ? 'All caught up!' : 'No notifications found'}
          description="Incoming ticket alerts, SLA risk warnings, and approvals will appear here."
        />
      ) : (
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm divide-y divide-slate-100 overflow-hidden">
          {paginated.map((n) => {
            const cat = inferCategory(n)
            return (
              <div
                key={n.id}
                onClick={() => openNotificationTarget(n)}
                className={cn(
                  'p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-colors cursor-pointer hover:bg-slate-50/80',
                  !n.read && 'bg-brand-50/40'
                )}
              >
                <div className="flex items-start gap-3 min-w-0">
                  <div
                    className={cn(
                      'w-9 h-9 rounded-xl flex items-center justify-center shrink-0 mt-0.5',
                      !n.read ? 'bg-brand-100 text-brand-700' : 'bg-slate-100 text-slate-500'
                    )}
                  >
                    <Ticket className="w-4 h-4" />
                  </div>
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-semibold text-ink-900">{n.title}</span>
                      <Badge tone="slate">{cat}</Badge>
                      {!n.read && <Badge tone="emerald">New</Badge>}
                      {n.ticketId && (
                        <span className="font-mono text-xs font-semibold text-brand-700 bg-brand-50 px-2 py-0.5 rounded">
                          {n.ticketId}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-600 leading-relaxed">{n.message}</p>
                    <div className="text-[11px] text-slate-400">
                      {formatRelativeTime(n.createdAt)} · {formatDateTime(n.createdAt)}
                    </div>
                  </div>
                </div>

                {/* Snooze, Archive, Mark Read, Open (Changes 61 & 62) */}
                <div
                  className="flex items-center gap-1.5 shrink-0 self-end sm:self-center"
                  onClick={(e) => e.stopPropagation()}
                >
                  {n.ticketId && (
                    <Button
                      size="sm"
                      variant="secondary"
                      rightIcon={<ExternalLink className="w-3.5 h-3.5" />}
                      onClick={() => openNotificationTarget(n)}
                    >
                      Open
                    </Button>
                  )}
                  {!n.read && (
                    <Button size="sm" variant="ghost" onClick={() => markAsRead(n.id)}>
                      Mark read
                    </Button>
                  )}
                  {!n.archived && (
                    <button
                      type="button"
                      onClick={() => {
                        snoozeNotification(n.id, 2)
                        addToast({ title: 'Notification snoozed', message: 'Snoozed for 2 hours.', type: 'info' })
                      }}
                      title="Snooze 2h"
                      aria-label="Snooze notification"
                      className="p-1.5 rounded-lg text-slate-400 hover:text-amber-600 hover:bg-amber-50 transition-colors cursor-pointer"
                    >
                      <AlarmClock className="w-4 h-4" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => archiveNotification(n.id, !n.archived)}
                    title={n.archived ? 'Unarchive' : 'Archive'}
                    aria-label={n.archived ? 'Unarchive notification' : 'Archive notification'}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-slate-800 hover:bg-slate-100 transition-colors cursor-pointer"
                  >
                    <Archive className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteNotification(n.id)}
                    title="Delete notification"
                    aria-label="Delete notification"
                    className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* Pagination (Change 63) */}
      {filtered.length > pageSize && (
        <div className="flex items-center justify-between text-xs text-slate-600">
          <span>
            Showing {(safePage - 1) * pageSize + 1}–{Math.min(safePage * pageSize, filtered.length)} of{' '}
            {filtered.length} notifications
          </span>
          <div className="flex items-center gap-1.5">
            <Button
              size="sm"
              variant="secondary"
              disabled={safePage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
            >
              <ChevronLeft className="w-4 h-4" />
            </Button>
            <span className="px-2 font-semibold">
              Page {safePage} / {totalPages}
            </span>
            <Button
              size="sm"
              variant="secondary"
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            >
              <ChevronRight className="w-4 h-4" />
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
