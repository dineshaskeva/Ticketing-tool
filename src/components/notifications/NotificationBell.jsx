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
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-label={`Notifications (${unreadCount} unread)`}
        className="relative p-2 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors"
      >
        <Bell className="w-5 h-5" />
        {unreadCount > 0 && (
          <span className="absolute top-1 right-1 min-w-[17px] h-[17px] px-1 rounded-full bg-rose-500 text-white text-[10px] font-semibold flex items-center justify-center ring-2 ring-white">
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
            className="absolute right-0 mt-2 w-80 sm:w-96 rounded-xl bg-white border border-slate-200 shadow-xl z-50 overflow-hidden"
          >
            <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="text-sm font-semibold text-slate-900">Notifications</span>
                {unreadCount > 0 && (
                  <span className="px-1.5 py-0.5 rounded-full bg-brand-50 text-brand-700 text-[11px] font-semibold">
                    {unreadCount} new
                  </span>
                )}
              </div>
              {unreadCount > 0 && (
                <button
                  type="button"
                  onClick={() => markAllRead(currentUser)}
                  className="inline-flex items-center gap-1 text-xs font-medium text-brand-600 hover:text-brand-700"
                >
                  <CheckCheck className="w-3.5 h-3.5" />
                  Mark all read
                </button>
              )}
            </div>

            <div className="max-h-80 overflow-y-auto divide-y divide-slate-100">
              {userNotifs.length === 0 ? (
                <div className="p-6 text-center text-sm text-slate-500">
                  No notifications yet.
                </div>
              ) : (
                userNotifs.slice(0, 12).map((n) => (
                  <button
                    key={n.id}
                    type="button"
                    onClick={() => handleClickNotif(n)}
                    className={`w-full text-left px-4 py-3 hover:bg-slate-50 transition-colors flex items-start gap-3 ${
                      !n.read ? 'bg-brand-50/35' : ''
                    }`}
                  >
                    <div
                      className={`mt-1 w-2 h-2 rounded-full shrink-0 ${
                        !n.read ? 'bg-brand-600' : 'bg-transparent'
                      }`}
                    />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-slate-900 truncate">
                          {n.title}
                        </span>
                        <span className="text-[11px] text-slate-400 shrink-0">
                          {formatRelativeTime(n.createdAt)}
                        </span>
                      </div>
                      <p className="text-xs text-slate-600 mt-0.5 line-clamp-2">{n.message}</p>
                      {n.ticketId && (
                        <span className="inline-flex items-center gap-1 text-[11px] font-medium text-brand-600 mt-1">
                          <Ticket className="w-3 h-3" /> {n.ticketId}
                        </span>
                      )}
                    </div>
                  </button>
                ))
              )}
            </div>

            <div className="px-4 py-2.5 border-t border-slate-100 bg-slate-50/60 text-center">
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
                className="text-xs font-semibold text-brand-600 hover:text-brand-700 cursor-pointer"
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
