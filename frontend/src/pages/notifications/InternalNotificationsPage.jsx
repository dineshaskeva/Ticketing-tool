import { Bell, CheckCheck } from 'lucide-react'
import { Badge, Button } from '@/components/elements'
import { useDispatch, useSelector } from 'react-redux'
import { markAllNotificationsRead, markNotificationRead } from '@/redux/slices/internalSupportSlice'
import { formatRelativeTime } from '@/utils/helpers/formatters'

export default function InternalNotificationsPage() {
  const dispatch = useDispatch()
  const currentUser = useSelector((s) => s.auth.currentUser)
  const notifications = useSelector((s) => s.internalSupport.notifications)

  const visible = notifications.filter(
    (n) =>
      (n.userId && n.userId === currentUser?.id) ||
      (!n.userId && n.roleTarget.includes(currentUser?.role))
  )

  return (
    <div className="stack-lg internal-notifications-stack">
      <div className="row between gap-4">
        <div>
          <h1 className="page-title">Internal Notifications</h1>
          <p className="text-body text-muted mt-0-5">Updates on assignments, escalations, and ticket status</p>
        </div>
        <Button
          variant="secondary"
          size="sm"
          leftIcon={<CheckCheck className="icon-md" />}
          onClick={() => dispatch(markAllNotificationsRead(currentUser))}
        >
          Mark All Read
        </Button>
      </div>

      <div className="divided-list rounded-4-border-80 bg-surface-shadow">
        {visible.length === 0 ? (
          <div className="text-center-muted text-small empty-message">No notifications yet.</div>
        ) : (
          visible.map((n) => (
            <div
              key={n.id}
              onClick={() => dispatch(markNotificationRead(n.id))}
              className={`internal-notifications-mark-notification-read-bar ${
                !n.read ? 'internal-notifications-mark-notification-read-bar-not-read' : ''
              }`}
            >
              <div className="row-top gap-3">
                <Bell className="icon-md text-primary mt-0-5 keep-size" />
                <div>
                  <div className="card-title-soft">{n.title}</div>
                  <div className="text-small mt-0-5-secondary">{n.message}</div>
                  <div className="text-tiny-faint mt-1">{formatRelativeTime(n.createdAt)}</div>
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
