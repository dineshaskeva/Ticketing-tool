import { useMemo } from 'react'
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { LogOut, MessageSquareHeart, Plus, Search, Ticket } from 'lucide-react'
import { Avatar, Button, Dropdown } from '@/components/ui'
import { NotificationBell } from '@/components/layout/NotificationBell'
import { RoleSwitcher } from '@/components/layout/RoleSwitcher'
import { useAuthStore } from '@/store/authStore'
import { useUserStore } from '@/store/userStore'
import { cn } from '@/utils/cn'

const NAV_LINKS = [
  { to: '/customer', label: 'My Tickets', icon: Ticket, end: true },
  { to: '/track', label: 'Track', icon: Search },
  { to: '/customer/feedback', label: 'Feedback', icon: MessageSquareHeart },
]

export function CustomerLayout() {
  const location = useLocation()
  const navigate = useNavigate()
  const shouldReduceMotion = useReducedMotion()

  const currentUser = useAuthStore((s) => s.currentUser)
  const logout = useAuthStore((s) => s.logout)
  const companies = useUserStore((s) => s.companies)

  const companyName = useMemo(
    () => companies.find((c) => c.id === currentUser?.companyId)?.name || 'Support Portal',
    [companies, currentUser]
  )

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  return (
    <div className="min-h-screen bg-[#EEF8EC] flex flex-col">
      <header className="sticky top-0 z-30 h-16 bg-white/95 backdrop-blur-md border-b border-slate-200/80">
        <div className="max-w-5xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-6">
            <NavLink to="/customer" className="flex items-center gap-2.5 shrink-0">
              <div className="w-8 h-8 rounded-lg bg-brand-700 text-white flex flex-col items-center justify-center font-bold leading-none tracking-tighter">
                <span className="text-[8px]">ASK</span>
                <span className="text-[8px]">EVA</span>
              </div>
              <div>
                <span className="text-sm font-semibold text-slate-900 block leading-none">
                  AskEva
                </span>
                <span className="text-[11px] text-slate-500">{companyName}</span>
              </div>
            </NavLink>

            <nav className="hidden md:flex items-center gap-1" aria-label="Customer Navigation">
              {NAV_LINKS.map((link) => {
                const Icon = link.icon
                return (
                  <NavLink
                    key={link.to}
                    to={link.to}
                    end={link.end}
                    className={({ isActive }) =>
                      cn(
                        'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium transition-colors',
                        isActive
                          ? 'bg-brand-50 text-brand-700'
                          : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                      )
                    }
                  >
                    <Icon className="w-4 h-4" />
                    <span>{link.label}</span>
                  </NavLink>
                )
              })}
            </nav>
          </div>

          <div className="flex items-center gap-2.5">
            <Button
              size="sm"
              leftIcon={<Plus className="w-4 h-4" />}
              onClick={() => navigate('/customer/raise')}
            >
              <span className="hidden sm:inline">Raise Ticket</span>
              <span className="sm:hidden">Raise</span>
            </Button>

            <div className="hidden sm:block w-36">
              <RoleSwitcher compact />
            </div>

            <NotificationBell />

            <Dropdown
              trigger={
                <button
                  type="button"
                  className="p-1 rounded-full hover:bg-slate-100 transition-colors"
                  aria-label="Customer account menu"
                >
                  <Avatar name={currentUser?.name} size="sm" />
                </button>
              }
              items={[
                { label: currentUser?.name || 'Customer', disabled: true },
                { label: currentUser?.organization || companyName, disabled: true },
                { divider: true },
                {
                  label: 'Sign out',
                  icon: <LogOut className="w-4 h-4" />,
                  danger: true,
                  onClick: handleLogout,
                },
              ]}
            />
          </div>
        </div>
      </header>

      {/* Mobile bottom/secondary nav */}
      <nav
        className="md:hidden bg-white border-b border-slate-200 px-4 py-2 flex items-center justify-around gap-2"
        aria-label="Mobile Customer Navigation"
      >
        {NAV_LINKS.map((link) => {
          const Icon = link.icon
          return (
            <NavLink
              key={link.to}
              to={link.to}
              end={link.end}
              className={({ isActive }) =>
                cn(
                  'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium',
                  isActive ? 'bg-brand-50 text-brand-700' : 'text-slate-600'
                )
              }
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{link.label}</span>
            </NavLink>
          )
        })}
      </nav>

      <main className="flex-1 w-full max-w-5xl mx-auto p-4 sm:p-6">
        <AnimatePresence mode="wait">
          <motion.div
            key={location.pathname}
            initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: -4 }}
            transition={{ duration: 0.2, ease: 'easeOut' }}
          >
            <Outlet />
          </motion.div>
        </AnimatePresence>
      </main>
    </div>
  )
}
