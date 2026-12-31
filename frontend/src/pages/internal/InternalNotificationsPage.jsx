import { Bell, CheckCheck } from 'lucide-react'
import { Badge, Button } from '@/components/ui'
import { useAuthStore } from '@/store/authStore'
import { useInternalSupportStore } from '@/store/internalSupportStore'
import { formatRelativeTime } from '@/utils/helpers/formatters'

export default function InternalNotificationsPage() {
  const currentUser = useAuthStore((s) => s.currentUser)
  const notifications = useInternalSupportStore((s) => s.notifications)
  const markNotificationRead = useInternalSupportStore((s) => s.markNotificationRead)
  const markAllNotificationsRead = useInternalSupportStore((s) => s.markAllNotificationsRead)

  const visible = notifications.filter(
    (n) =>
      (n.userId && n.userId === currentUser?.id) ||
      (!n.userId && n.roleTarget.includes(currentUser?.role))
  )

  return (
    <div className="internal-notifications-stack">
      <div className="bar-gap-wide">
        <div>
          <h1 className="page-title">Internal Notifications</h1>
          <p className="page-subtitle">Updates on assignments, escalations, and ticket status</p>
        </div>
        <Button
          variant="secondary"
          size="sm"
          leftIcon={<CheckCheck className="icon-md" />}
          onClick={() => markAllNotificationsRead(currentUser)}
        >
          Mark All Read
        </Button>
      </div>

      <div className="internal-notifications-box">
        {visible.length === 0 ? (
          <div className="empty-message">No notifications yet.</div>
        ) : (
          visible.map((n) => (
            <div
              key={n.id}
              onClick={() => markNotificationRead(n.id)}
              className={`internal-notifications-mark-notification-read-bar ${
                !n.read ? 'internal-notifications-mark-notification-read-bar-not-read' : ''
              }`}
            >
              <div className="row-top">
                <Bell className="internal-notifications-bell-icon" />
                <div>
                  <div className="card-title-soft">{n.title}</div>
                  <div className="internal-notifications-message-text">{n.message}</div>
                  <div className="internal-notifications-text">{formatRelativeTime(n.createdAt)}</div>
                </div>
              </div>
              {!n.read && <Badge tone="emerald">New</Badge>}
            </div>
          ))
        )}
      </div>
    </div>
  )
}
