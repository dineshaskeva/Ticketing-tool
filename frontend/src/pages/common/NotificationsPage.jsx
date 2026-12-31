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
    <div className="page-stack-compact">
      {/* Header + Search + Bulk Actions (Change 64) */}
      <div className="notifications-column">
        <div>
          <h1 className="page-title-ink">Notifications</h1>
          <p className="page-subtitle-dark">
            Real-time ticket assignments, SLA escalations, developer approvals, and customer updates.
          </p>
        </div>

        <div className="wrap-row">
          <div className="notifications-block">
            <Search className="search-icon-small" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value)
                setPage(1)
              }}
              placeholder="Search notifications..."
              className="notifications-search-notifications-input"
            />
          </div>
          {unreadList.length > 0 && (
            <Button
              variant="secondary"
              size="sm"
              leftIcon={<CheckCheck className="icon-md-primary" />}
              onClick={() => markAllRead(currentUser)}
            >
              Mark all read ({unreadList.length})
            </Button>
          )}
        </div>
      </div>

      {/* Tabs + Category Filters (Change 59) */}
      <div className="notifications-column-2">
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

        <div className="wrap-row-sm">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => {
                setCategoryFilter(cat)
                setPage(1)
              }}
              className={cn(
                'notifications-categories-button',
                categoryFilter === cat
                  ? 'fill-primary'
                  : 'notifications-categories-button-not-category-filter'
              )}
            >
              {cat === 'all' ? 'All Categories' : cat}
            </button>
          ))}
        </div>
      </div>

      {/* Notification Preferences */}
      <div className="notifications-hide-preferences-card">
        <div className="align-end-center">
          <Button
            size="sm"
            variant="secondary"
            leftIcon={<SlidersHorizontal className="icon-sm" />}
            onClick={() => setPrefsOpen((v) => !v)}
          >
            {prefsOpen ? 'Hide Preferences' : 'Notification Preferences'}
          </Button>
        </div>

        {prefsOpen && (
          <div className="notifications-event-category-scroll">
            <table className="notifications-event-category-table">
              <thead>
                <tr className="notifications-event-category-table-row">
                  <th className="notifications-event-category-table-heading">Event Category</th>
                  <th className="notifications-app-table-heading">In-App</th>
                  <th className="notifications-app-table-heading">Email</th>
                  <th className="notifications-app-table-heading">WhatsApp</th>
                </tr>
              </thead>
              <tbody className="divided-list">
                {CATEGORIES.filter((c) => c !== 'all').map((cat) => (
                  <tr key={cat}>
                    <td className="notifications-cat-table-cell">{cat}</td>
                    {['inApp', 'email', 'whatsapp'].map((ch) => (
                      <td key={ch} className="notifications-table-cell">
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
          icon={<Bell className="icon-xl" />}
          title={tab === 'unread' ? 'All caught up!' : 'No notifications found'}
          description="Incoming ticket alerts, SLA risk warnings, and approvals will appear here."
        />
      ) : (
        <div className="notifications-box">
          {paginated.map((n) => {
            const cat = inferCategory(n)
            return (
              <div
                key={n.id}
                onClick={() => openNotificationTarget(n)}
                className={cn(
                  'notifications-open-notification-target-column',
                  !n.read && 'notifications-open-notification-target-column-not-read'
                )}
              >
                <div className="notifications-ticket-id-row">
                  <div
                    className={cn(
                      'notifications-icon-box',
                      !n.read ? 'tone-primary' : 'notifications-icon-box-read'
                    )}
                  >
                    <Ticket className="icon-md" />
                  </div>
                  <div className="stack-tight-shrink">
                    <div className="wrap-row">
                      <span className="card-title-ink">{n.title}</span>
                      <Badge tone="slate">{cat}</Badge>
                      {!n.read && <Badge tone="emerald">New</Badge>}
                      {n.ticketId && (
                        <span className="notifications-ticket-id-label">
                          {n.ticketId}
                        </span>
                      )}
                    </div>
                    <p className="text-small-secondary-relaxed">{n.message}</p>
                    <div className="text-tiny-faint">
                      {formatRelativeTime(n.createdAt)} · {formatDateTime(n.createdAt)}
                    </div>
                  </div>
                </div>

                {/* Snooze, Archive, Mark Read, Open (Changes 61 & 62) */}
                <div
                  className="notifications-ticket-id-row-2"
                  onClick={(e) => e.stopPropagation()}
                >
                  {n.ticketId && (
                    <Button
                      size="sm"
                      variant="secondary"
                      rightIcon={<ExternalLink className="icon-sm" />}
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
                      className="notifications-snooze-notification-button"
                    >
                      <AlarmClock className="icon-md" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => archiveNotification(n.id, !n.archived)}
                    title={n.archived ? 'Unarchive' : 'Archive'}
                    aria-label={n.archived ? 'Unarchive notification' : 'Archive notification'}
                    className="notifications-archive-notification-button"
                  >
                    <Archive className="icon-md" />
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteNotification(n.id)}
                    title="Delete notification"
                    aria-label="Delete notification"
                    className="notifications-delete-notification-button"
                  >
                    <Trash2 className="icon-md" />
                  </button>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* Pagination (Change 63) */}
      {filtered.length > pageSize && (
        <div className="bar-secondary">
          <span>
            Showing {(safePage - 1) * pageSize + 1}–{Math.min(safePage * pageSize, filtered.length)} of{' '}
            {filtered.length} notifications
          </span>
          <div className="row-sm">
            <Button
              size="sm"
              variant="secondary"
              disabled={safePage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
            >
              <ChevronLeft className="icon-md" />
            </Button>
            <span className="notifications-page-label">
              Page {safePage} / {totalPages}
            </span>
            <Button
              size="sm"
              variant="secondary"
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            >
              <ChevronRight className="icon-md" />
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
