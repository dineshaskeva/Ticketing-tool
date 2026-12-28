import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Bell, CheckCheck, ExternalLink, Ticket, Trash2 } from 'lucide-react'
import { Badge, Button, EmptyState, Tabs } from '@/components/ui'
import { useAuthStore } from '@/store/authStore'
import { useNotificationStore } from '@/store/notificationStore'
import { cn } from '@/utils/cn'
import { formatDateTime, formatRelativeTime } from '@/utils/formatters'

export default function NotificationsPage() {
  const navigate = useNavigate()
  const currentUser = useAuthStore((s) => s.currentUser)
  const notifications = useNotificationStore((s) => s.notifications)
  const getForUser = useNotificationStore((s) => s.getForUser)
  const markAsRead = useNotificationStore((s) => s.markAsRead)
  const markAllRead = useNotificationStore((s) => s.markAllRead)
  const deleteNotification = useNotificationStore((s) => s.deleteNotification)

  const [tab, setTab] = useState('all')

  const userNotifs = useMemo(
    () => (currentUser ? getForUser(currentUser) : []),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [currentUser, notifications, getForUser]
  )

  const unreadList = useMemo(() => userNotifs.filter((n) => !n.read), [userNotifs])
  const displayed = tab === 'unread' ? unreadList : userNotifs

  const openTicket = (notif) => {
    markAsRead(notif.id)
    if (!notif.ticketId || !currentUser) return
    const cleanId = notif.ticketId.replace('#', '')
    if (currentUser.role === 'customer') navigate(`/track/${cleanId}`)
    else if (currentUser.role === 'agent') navigate(`/agent?ticket=${encodeURIComponent(notif.ticketId)}`)
    else if (currentUser.role === 'admin') navigate(`/admin/tickets?ticket=${encodeURIComponent(notif.ticketId)}`)
    else if (['manager', 'tl'].includes(currentUser.role)) {
      navigate(`/manager/kanban?ticket=${encodeURIComponent(notif.ticketId)}`)
    }
  }

  return (
    <div className="space-y-6 w-full">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold text-ink-900">Notifications</h1>
          <p className="text-sm text-slate-600 mt-0.5">
            Real-time ticket assignments, SLA escalations, developer approvals, and customer updates.
          </p>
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

      <Tabs
        activeTab={tab}
        onChange={setTab}
        tabs={[
          { key: 'all', label: 'All Notifications', count: userNotifs.length },
          { key: 'unread', label: 'Unread', count: unreadList.length },
        ]}
      />

      {displayed.length === 0 ? (
        <EmptyState
          icon={<Bell className="w-6 h-6" />}
          title={tab === 'unread' ? 'All caught up!' : 'No notifications yet'}
          description="Incoming ticket alerts, SLA risk warnings, and approvals will appear here."
        />
      ) : (
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm divide-y divide-slate-100 overflow-hidden">
          {displayed.map((n) => (
            <div
              key={n.id}
              className={cn(
                'p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-colors',
                !n.read && 'bg-brand-50/40'
              )}
            >
              <div className="flex items-start gap-3.5 min-w-0">
                <div
                  className={cn(
                    'w-9 h-9 rounded-xl flex items-center justify-center shrink-0 mt-0.5',
                    !n.read
                      ? 'bg-brand-100 text-brand-700'
                      : 'bg-slate-100 text-slate-500'
                  )}
                >
                  <Ticket className="w-4 h-4" />
                </div>
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-semibold text-ink-900">{n.title}</span>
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

              <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                {n.ticketId && (
                  <Button
                    size="sm"
                    variant="secondary"
                    rightIcon={<ExternalLink className="w-3.5 h-3.5" />}
                    onClick={() => openTicket(n)}
                  >
                    Open
                  </Button>
                )}
                {!n.read && (
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => markAsRead(n.id)}
                  >
                    Mark read
                  </Button>
                )}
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
          ))}
        </div>
      )}
    </div>
  )
}
