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
import { Badge, Button, Checkbox, EmptyState, Input, Table, Tabs } from '@/components/elements'
import { useDispatch, useSelector, useStore } from 'react-redux'
import {
  archiveNotification,
  deleteNotification,
  markAllRead,
  markAsRead,
  selectNotificationsForUser,
  snoozeNotification,
} from '@/redux/slices/notificationsSlice'
import { addToast } from '@/redux/slices/toastsSlice'
import { normalizeRole } from '@/utils/domain/permissions'
import { cn } from '@/utils/helpers/cn'
import { safeRead, safeWrite, STORAGE_KEYS } from '@/store/storageService'
import { formatDateTime, formatRelativeTime } from '@/utils/helpers/formatters'
import {
  getDefaultNotificationPrefs,
  getNotificationCategories,
} from '@/utils/entities/notificationUtils'

const CATEGORIES = getNotificationCategories()
const DEFAULT_PREFS = getDefaultNotificationPrefs()

function inferCategory(n) {
  if (n.category && CATEGORIES.includes(n.category)) return n.category
  const text = `${n.title || ''} ${n.message || ''}`.toLowerCase()
  if (text.includes('sla') || text.includes('breach') || text.includes('escalat')) return 'SLA Alerts'
  if (text.includes('payment') || text.includes('invoice') || text.includes('proof')) return 'Payments'
  if (text.includes('subscription') || text.includes('trial') || text.includes('plan')) return 'Subscription'
  if (text.includes('system') || text.includes('maintenance') || text.includes('permission')) return 'System Updates'
  return 'Ticket Updates'
}

const PREF_CHANNELS = [
  { key: 'inApp', label: 'In-App' },
  { key: 'email', label: 'Email' },
  { key: 'whatsapp', label: 'WhatsApp' },
]

export default function NotificationsPage() {
  const dispatch = useDispatch()
  const store = useStore()
  const navigate = useNavigate()
  const currentUser = useSelector((s) => s.auth.currentUser)
  const notifications = useSelector((s) => s.notifications.notifications)

  const [tab, setTab] = useState('all')
  const [categoryFilter, setCategoryFilter] = useState('all')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [prefsOpen, setPrefsOpen] = useState(false)
  const prefsKey = `${STORAGE_KEYS.NOTIFICATION_PREFS}-${currentUser?.id || 'default'}`
  const [prefs, setPrefs] = useState(() => ({ ...DEFAULT_PREFS, ...safeRead(prefsKey, {}) }))

  const pageSize = 8

  const userNotifs = useMemo(
    () => (currentUser ? selectNotificationsForUser(store.getState(), currentUser) : []),
    // oxlint-disable-next-line react/exhaustive-deps
    [currentUser, notifications, store]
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
      safeWrite(prefsKey, next)
      return next
    })
    dispatch(addToast({ title: 'Notification preference saved', message: `${cat} (${channel}) updated.`, type: 'success' }))
  }

  // Clickable notification redirect (Change 61)
  const openNotificationTarget = (notif) => {
    dispatch(markAsRead(notif.id))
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
    if (/^integration request/i.test(notif.title) && ['BUSINESS_OWNER', 'SUPER_ADMIN'].includes(role)) {
      navigate(role === 'SUPER_ADMIN' ? '/superadmin/integrations/approvals' : '/owner/integrations/requests')
    } else if (cat === 'Payments' && role === 'BUSINESS_OWNER') {
      navigate('/owner/billing/invoices')
    } else if (cat === 'Subscription' && role === 'BUSINESS_OWNER') {
      navigate(/plan request/i.test(notif.title) ? '/owner/subscriptions/requests' : '/owner/subscriptions/plans')
    } else if (cat === 'Payments' && role === 'SUPER_ADMIN') {
      navigate(`/superadmin/finance?tab=${/ready to invoice/i.test(notif.title) ? 'ready' : 'payments'}`)
    } else if (cat === 'Subscription' && role === 'SUPER_ADMIN') {
      navigate('/superadmin/approvals')
    } else if (cat === 'System Updates' && role === 'BUSINESS_OWNER') {
      navigate('/owner/audit')
    }
  }

  return (
    <div className="stack-lg full-width">
      {/* Header + Search + Bulk Actions (Change 64) */}
      <div className="stack-column-gap-4 between notifications-column">
        <div>
          <h1 className="page-title-ink">Notifications</h1>
          <p className="text-body mt-0-5-secondary">
            Real-time ticket assignments, SLA escalations, developer approvals, and customer updates.
          </p>
        </div>

        <div className="row wrap-gap-2">
          <div className="anchor notifications-block">
            <Search className="icon-sm text-faint pointer-events-none absolute-left-3 top-2-5" />
            <Input
              bare
              size="small"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value)
                setPage(1)
              }}
              placeholder="Search notifications..."
              className="full-width-pl-8"
            />
          </div>
          {unreadList.length > 0 && (
            <Button
              variant="secondary"
              size="sm"
              leftIcon={<CheckCheck className="icon-md text-primary" />}
              onClick={() => dispatch(markAllRead(currentUser))}
            >
              Mark all read ({unreadList.length})
            </Button>
          )}
        </div>
      </div>

      {/* Tabs + Category Filters (Change 59) */}
      <div className="between gap-3 stack-column notifications-column-2">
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
            <Button
              key={cat}
              variant="plain"
              onClick={() => {
                setCategoryFilter(cat)
                setPage(1)
              }}
              className={cn(
                'text-small rounded-full medium clickable smooth notifications-categories-button',
                categoryFilter === cat
                  ? 'fill-primary'
                  : 'border-border text-secondary bg-surface hover-bg-surface-muted outlined'
              )}
            >
              {cat === 'all' ? 'All Categories' : cat}
            </Button>
          ))}
        </div>
      </div>

      {/* Notification Preferences */}
      <div className="stack-sm toolbar-box">
        <div className="row justify-end">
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
          <div className="pt-3-border-top-light table-scroll">
            <Table
              columns={[
                {
                  key: 'category',
                  label: 'Event Category',
                  headerClassName: 'pt-2-pb-2 text-semibold pr-4',
                  className: 'pt-2-pb-2 medium text-title pr-4',
                },
                ...PREF_CHANNELS.map((ch) => ({
                  key: ch.key,
                  label: ch.label,
                  headerClassName: 'text-semibold p-2x4',
                  className: 'p-2x4',
                  render: ({ category }) => (
                    <Checkbox
                      aria-label={`${category} ${ch.label}`}
                      checked={Boolean(prefs[category]?.[ch.key])}
                      onChange={() => togglePref(category, ch.key)}
                    />
                  ),
                })),
              ]}
              data={CATEGORIES.filter((c) => c !== 'all').map((category) => ({ category }))}
              rowKey="category"
              headerRowClassName="text-muted border-bottom-light"
              className="text-small"
            />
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
        <div className="divided-list table-card-small">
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
                <div className="row-top gap-3 can-shrink">
                  <div
                    className={cn(
                      'row mt-0-5 size-9-justify-center no-shrink-rounded-3',
                      !n.read ? 'tone-primary' : 'text-muted bg-surface-subtle'
                    )}
                  >
                    <Ticket className="icon-md" />
                  </div>
                  <div className="stack-tight can-shrink">
                    <div className="row wrap-gap-2">
                      <span className="text-body semibold-ink">{n.title}</span>
                      <Badge tone="slate">{cat}</Badge>
                      {!n.read && <Badge tone="emerald">New</Badge>}
                      {n.ticketId && (
                        <span className="text-small mono-semibold-primary-dark bg-primary-50 p-0-5x2 rounded-1">
                          {n.ticketId}
                        </span>
                      )}
                    </div>
                    <p className="text-small-leading-1-625 text-secondary">{n.message}</p>
                    <div className="text-tiny-faint">
                      {formatRelativeTime(n.createdAt)} · {formatDateTime(n.createdAt)}
                    </div>
                  </div>
                </div>

                {/* Snooze, Archive, Mark Read, Open (Changes 61 & 62) */}
                <div
                  className="row gap-1-5 keep-size notifications-ticket-id-row-2"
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
                    <Button size="sm" variant="ghost" onClick={() => dispatch(markAsRead(n.id))}>
                      Mark read
                    </Button>
                  )}
                  {!n.archived && (
                    <Button
                      variant="plain"
                      onClick={() => {
                        dispatch(snoozeNotification(n.id, 2))
                        dispatch(addToast({ title: 'Notification snoozed', message: 'Snoozed for 2 hours.', type: 'info' }))
                      }}
                      title="Snooze 2h"
                      aria-label="Snooze notification"
                      className="p-1-5-rounded-2 text-faint clickable smooth notifications-snooze-notification-button"
                    >
                      <AlarmClock className="icon-md" />
                    </Button>
                  )}
                  <Button
                    variant="plain"
                    onClick={() => dispatch(archiveNotification(n.id, !n.archived))}
                    title={n.archived ? 'Unarchive' : 'Archive'}
                    aria-label={n.archived ? 'Unarchive notification' : 'Archive notification'}
                    className="p-1-5-rounded-2 text-faint clickable hover-bg-surface-subtle smooth notifications-archive-notification-button"
                  >
                    <Archive className="icon-md" />
                  </Button>
                  <Button
                    variant="plain"
                    onClick={() => dispatch(deleteNotification(n.id))}
                    title="Delete notification"
                    aria-label="Delete notification"
                    className="p-1-5-rounded-2 delete-button hover-bg-danger-50 smooth"
                  >
                    <Trash2 className="icon-md" />
                  </Button>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* Pagination (Change 63) */}
      {filtered.length > pageSize && (
        <div className="row text-small between text-secondary">
          <span>
            Showing {(safePage - 1) * pageSize + 1}–{Math.min(safePage * pageSize, filtered.length)} of{' '}
            {filtered.length} notifications
          </span>
          <div className="row gap-1-5">
            <Button
              size="sm"
              variant="secondary"
              disabled={safePage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
            >
              <ChevronLeft className="icon-md" />
            </Button>
            <span className="text-semibold pl-2-pr-2">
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
