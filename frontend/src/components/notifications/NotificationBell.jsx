import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { Bell, CheckCheck, Ticket } from 'lucide-react'
import { normalizeRole } from '@/utils/domain/permissions'
import { useAuthStore } from '@/store/authStore'
import { useNotificationStore } from '@/store/notificationStore'
import { formatRelativeTime } from '@/utils/helpers/formatters'

export function NotificationBell({ onOpenTicket }) {
  const [open, setOpen] = useState(false)
  const ref = useRef(null)
  const navigate = useNavigate()
  const currentUser = useAuthStore((s) => s.currentUser)
  const notifications = useNotificationStore((s) => s.notifications)
  const getForUser = useNotificationStore((s) => s.getForUser)
  const markAsRead = useNotificationStore((s) => s.markAsRead)
  const markAllRead = useNotificationStore((s) => s.markAllRead)

  // Re-evaluate when notifications array updates
  const userNotifs = currentUser ? getForUser(currentUser) : []
  const unreadCount = userNotifs.filter((n) => !n.read).length

  useEffect(() => {
    if (!open) return
    const handleOutside = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false)
    }
    const handleEsc = (e) => {
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('mousedown', handleOutside)
    window.addEventListener('keydown', handleEsc)
    return () => {
      document.removeEventListener('mousedown', handleOutside)
      window.removeEventListener('keydown', handleEsc)
    }
  }, [open, notifications])

  const handleClickNotif = (notif) => {
    markAsRead(notif.id)
    setOpen(false)
    if (!notif.ticketId) return
    if (onOpenTicket) {
      onOpenTicket(notif.ticketId)
      return
    }
    const cleanId = notif.ticketId.replace('#', '')
    const role = normalizeRole(currentUser?.role, currentUser?.tier)
    if (role === 'CUSTOMER') {
      navigate(`/track/${cleanId}`)
    } else if (role === 'L1_AGENT') {
      navigate(`/l1?ticket=${encodeURIComponent(notif.ticketId)}`)
    } else if (role === 'L2_AGENT') {
      navigate(`/l2?ticket=${encodeURIComponent(notif.ticketId)}`)
    } else if (role === 'BUSINESS_OWNER') {
      navigate(`/owner/tickets?ticket=${encodeURIComponent(notif.ticketId)}`)
    } else if (role === 'MANAGER') {
      navigate(`/manager/kanban?ticket=${encodeURIComponent(notif.ticketId)}`)
    }
  }

  return (
    <div ref={ref} className="anchor">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-label={`Notifications (${unreadCount} unread)`}
        className="notification-bell-open-button"
      >
        <Bell className="icon-lg" />
        {unreadCount > 0 && (
          <span className="notification-bell-label">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -6, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.97 }}
            transition={{ duration: 0.16 }}
            className="notification-bell-notifications-box"
          >
            <div className="notification-bell-notifications-bar">
              <div className="row">
                <span className="card-title-soft">Notifications</span>
                {unreadCount > 0 && (
                  <span className="notification-bell-unread-count-label">
                    {unreadCount} new
                  </span>
                )}
              </div>
              {unreadCount > 0 && (
                <button
                  type="button"
                  onClick={() => markAllRead(currentUser)}
                  className="notification-bell-mark-read-button"
                >
                  <CheckCheck className="icon-sm" />
                  Mark all read
                </button>
              )}
            </div>

            <div className="notification-bell-block">
              {userNotifs.length === 0 ? (
                <div className="notification-bell-notifications-yet-text">
                  No notifications yet.
                </div>
              ) : (
                userNotifs.slice(0, 12).map((n) => (
                  <button
                    key={n.id}
                    type="button"
                    onClick={() => handleClickNotif(n)}
                    className={`notification-bell-click-notif-button ${
                      !n.read ? 'notification-bell-click-notif-button-not-read' : ''
                    }`}
                  >
                    <div
                      className={`notification-bell-dot ${
                        !n.read ? 'bar-primary' : 'notification-bell-dot-read'
                      }`}
                    />
                    <div className="fill-shrink">
                      <div className="bar-gap">
                        <span className="text-small-semibold-strong-clipped">
                          {n.title}
                        </span>
                        <span className="notification-bell-label-2">
                          {formatRelativeTime(n.createdAt)}
                        </span>
                      </div>
                      <p className="notification-bell-message-text">{n.message}</p>
                      {n.ticketId && (
                        <span className="notification-bell-ticket-id-label">
                          <Ticket className="icon-xs" /> {n.ticketId}
                        </span>
                      )}
                    </div>
                  </button>
                ))
              )}
            </div>

            <div className="notification-bell-view-notifications-text">
              <button
                type="button"
                onClick={() => {
                  setOpen(false)
                  if (!currentUser) return
                  const role = normalizeRole(currentUser.role, currentUser.tier)
                  const prefix =
                    role === 'SUPER_ADMIN'
                      ? '/superadmin'
                      : role === 'BUSINESS_OWNER'
                      ? '/owner'
                      : role === 'MANAGER'
                      ? '/manager'
                      : role === 'L1_AGENT'
                      ? '/l1'
                      : role === 'L2_AGENT'
                      ? '/l2'
                      : role === 'PLATFORM_SUPPORT'
                      ? '/platform-support'
                      : role === 'INTERNAL_SUPPORT'
                      ? '/internal/support'
                      : role === 'INTERNAL_SUPPORT_MANAGER'
                      ? '/internal/manager'
                      : role === 'INTERNAL_SUPPORT_L1'
                      ? '/internal/l1'
                      : role === 'INTERNAL_SUPPORT_L2'
                      ? '/internal/l2'
                      : '/customer'
                  navigate(`${prefix}/notifications`)
                }}
                className="notification-bell-view-notifications-button"
              >
                View all notifications
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
