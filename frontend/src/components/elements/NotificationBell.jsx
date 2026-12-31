import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { Bell, CheckCheck, Ticket } from 'lucide-react'
import { normalizeRole } from '@/utils/domain/permissions'
import { useDispatch, useSelector, useStore } from 'react-redux'
import { markAllRead, markAsRead, selectNotificationsForUser } from '@/redux/slices/notificationsSlice'
import { formatRelativeTime } from '@/utils/helpers/formatters'
import { Button } from '@/components/elements/Button'

export function NotificationBell({ onOpenTicket }) {
  const dispatch = useDispatch()
  const store = useStore()
  const [open, setOpen] = useState(false)
  const ref = useRef(null)
  const navigate = useNavigate()
  const currentUser = useSelector((s) => s.auth.currentUser)
  const notifications = useSelector((s) => s.notifications.notifications)

  // Re-evaluate when notifications array updates
  const userNotifs = currentUser ? selectNotificationsForUser(store.getState(), currentUser) : []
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
    dispatch(markAsRead(notif.id))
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
      <Button
        variant="plain"
        onClick={() => setOpen((o) => !o)}
        aria-label={`Notifications (${unreadCount} unread)`}
        className="text-muted hover-bg-surface-subtle smooth rounded-2 hover-strong notification-bell-open-button"
      >
        <Bell className="icon-lg" />
        {unreadCount > 0 && (
          <span className="row rounded-full text-10px text-semibold pl-1-pr-1 notification-bell-label">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </Button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -6, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.97 }}
            transition={{ duration: 0.16 }}
            className="notification-bell-notifications-box"
          >
            <div className="row between border-bottom-light data-cell-compact">
              <div className="row gap-2">
                <span className="card-title-soft">Notifications</span>
                {unreadCount > 0 && (
                  <span className="text-11px rounded-full text-semibold p-0-5x1-5 text-primary-dark notification-bell-unread-count-label">
                    {unreadCount} new
                  </span>
                )}
              </div>
              {unreadCount > 0 && (
                <Button
                  variant="plain"
                  onClick={() => dispatch(markAllRead(currentUser))}
                  className="inline-row text-small text-primary hover-primary-dark medium notification-bell-mark-read-button"
                >
                  <CheckCheck className="icon-sm" />
                  Mark all read
                </Button>
              )}
            </div>

            <div className="divided-list overflow-y-auto notification-bell-block">
              {userNotifs.length === 0 ? (
                <div className="text-center-muted text-body p-6">
                  No notifications yet.
                </div>
              ) : (
                userNotifs.slice(0, 12).map((n) => (
                  <Button
                    key={n.id}
                    variant="plain"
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
                      <div className="row between gap-2">
                        <span className="text-small ellipsis text-semibold text-strong-2">
                          {n.title}
                        </span>
                        <span className="text-tiny-faint keep-size">
                          {formatRelativeTime(n.createdAt)}
                        </span>
                      </div>
                      <p className="text-small mt-0-5-secondary overflow-hidden notification-bell-message-text">{n.message}</p>
                      {n.ticketId && (
                        <span className="inline-row text-11px text-primary medium mt-1 notification-bell-ticket-id-label">
                          <Ticket className="icon-xs" /> {n.ticketId}
                        </span>
                      )}
                    </div>
                  </Button>
                ))
              )}
            </div>

            <div className="p-2-5x4 text-center border-top-light notification-bell-view-notifications-text">
              <Button
                variant="plain"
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
                className="text-small text-primary hover-primary-dark text-semibold clickable"
              >
                View all notifications
              </Button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
