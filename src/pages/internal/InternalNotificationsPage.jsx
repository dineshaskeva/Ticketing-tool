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
    <div className="space-y-5 max-w-3xl">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Internal Notifications</h1>
          <p className="text-sm text-slate-500 mt-0.5">Updates on assignments, escalations, and ticket status</p>
        </div>
        <Button
          variant="secondary"
          size="sm"
          leftIcon={<CheckCheck className="w-4 h-4" />}
          onClick={() => markAllNotificationsRead(currentUser)}
        >
          Mark All Read
        </Button>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm divide-y divide-slate-100">
        {visible.length === 0 ? (
          <div className="p-10 text-center text-xs text-slate-500">No notifications yet.</div>
        ) : (
          visible.map((n) => (
            <div
              key={n.id}
              onClick={() => markNotificationRead(n.id)}
              className={`p-4 flex items-start justify-between gap-4 cursor-pointer hover:bg-slate-50 ${
                !n.read ? 'bg-emerald-50/40' : ''
              }`}
            >
              <div className="flex items-start gap-3">
                <Bell className="w-4 h-4 text-brand-600 mt-0.5 shrink-0" />
                <div>
                  <div className="text-sm font-semibold text-slate-900">{n.title}</div>
                  <div className="text-xs text-slate-600 mt-0.5">{n.message}</div>
                  <div className="text-[11px] text-slate-400 mt-1">{formatRelativeTime(n.createdAt)}</div>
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
