import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion, useReducedMotion } from 'framer-motion'
import { ArrowRight, CheckCircle2, KeyRound, Lock, Mail, Sparkles, Ticket } from 'lucide-react'
import { Button, Checkbox, Input, Modal } from '@/components/ui'
import { ROLE_HOME_ROUTES } from '@/services/permissions'
import { useAuthStore } from '@/store/authStore'
import { useToastStore } from '@/store/toastStore'

const DEMO_LOGINS = [
  { role: 'superadmin', label: 'Superadmin' },
  { role: 'admin', label: 'Admin' },
  { role: 'manager', label: 'Manager' },
  { role: 'tl', label: 'TL' },
  { role: 'agent', label: 'Agent' },
  { role: 'customer', label: 'Customer' },
]

export default function LoginPage() {
  const navigate = useNavigate()
  const shouldReduceMotion = useReducedMotion()
  const login = useAuthStore((s) => s.login)
  const switchRole = useAuthStore((s) => s.switchRole)
  const addToast = useToastStore((s) => s.addToast)

  const [email, setEmail] = useState('priya@nexoratech.in')
  const [password, setPassword] = useState('demo1234')
  const [rememberMe, setRememberMe] = useState(true)
  const [error, setError] = useState('')
  const [shakeKey, setShakeKey] = useState(0)
  const [forgotOpen, setForgotOpen] = useState(false)
  const [forgotStep, setForgotStep] = useState(1) // 1: Email, 2: OTP, 3: New Password, 4: Done
  const [forgotEmail, setForgotEmail] = useState('')
  const [otp, setOtp] = useState('')
  const [newPassword, setNewPassword] = useState('')

  const handleSubmit = (e) => {
    e.preventDefault()
    if (!email.trim() || !password.trim()) {
      setError('Please enter both your email address and password.')
      setShakeKey((k) => k + 1)
      return
    }
    const res = login(email)
    if (!res.ok) {
      setError(res.error)
      setShakeKey((k) => k + 1)
      return
    }
    setError('')
    navigate(res.homeRoute || ROLE_HOME_ROUTES[res.user.role] || '/')
  }

  const handleForgotSubmit = (e) => {
    e.preventDefault()
    if (forgotStep === 1) {
      if (!forgotEmail.trim()) return
      setForgotStep(2)
      addToast({
        title: '6-digit OTP sent',
        message: `Use demo code 123456 sent to ${forgotEmail.trim()}.`,
        type: 'info',
      })
    } else if (forgotStep === 2) {
      if (otp.trim().length !== 6) return
      setForgotStep(3)
    } else if (forgotStep === 3) {
      if (newPassword.trim().length < 4) return
      setForgotStep(4)
      addToast({
        title: 'Password updated',
        message: 'You can now sign in with your updated password.',
        type: 'success',
      })
    }
  }

  return (
    <div className="min-h-screen bg-[#EEF8EC] grid grid-cols-1 lg:grid-cols-12">
      {/* Cyber-Green Left Brand Panel */}
      <div className="relative hidden lg:flex lg:col-span-6 flex-col justify-between p-12 overflow-hidden askeva-sidebar-bg text-white">
        {/* Subtle floating geometric shapes */}
        {!shouldReduceMotion && (
          <>
            <motion.div
              animate={{ y: [0, -14, 0], x: [0, 8, 0] }}
              transition={{ duration: 7, repeat: Infinity, ease: 'easeInOut' }}
              className="absolute -top-16 -right-16 w-72 h-72 rounded-full bg-white/10 blur-xl pointer-events-none"
            />
            <motion.div
              animate={{ y: [0, 16, 0], x: [0, -10, 0] }}
              transition={{ duration: 9, repeat: Infinity, ease: 'easeInOut' }}
              className="absolute bottom-12 -left-20 w-80 h-80 rounded-full bg-brand-400/20 blur-2xl pointer-events-none"
            />
            <motion.div
              animate={{ rotate: [0, 12, 0] }}
              transition={{ duration: 10, repeat: Infinity, ease: 'easeInOut' }}
              className="absolute top-1/3 right-12 w-24 h-24 rounded-2xl border border-white/15 bg-white/5 backdrop-blur-sm pointer-events-none"
            />
          </>
        )}

        <div className="relative z-10 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-white/15 border border-white/25 flex items-center justify-center">
            <Ticket className="w-5 h-5 text-white" />
          </div>
          <div>
            <span className="text-lg font-semibold tracking-tight">AskEva</span>
            <span className="block text-xs text-brand-100">Enterprise Support Cloud</span>
          </div>
        </div>

        <div className="relative z-10 max-w-md space-y-6">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-white/20 text-xs font-medium text-brand-100">
            <Sparkles className="w-3.5 h-3.5" /> Multi-tenant SaaS Ticketing
          </div>
          <h1 className="text-4xl font-semibold tracking-tight leading-tight">
            Resolve customer issues faster with SLA intelligence.
          </h1>
          <p className="text-sm text-brand-100 leading-relaxed">
            Unified triage queues, automated SLA escalations, Jira engineering handoffs, and a crystal-clear customer portal — scoped cleanly per tenant.
          </p>
          <div className="grid grid-cols-3 gap-4 pt-4 border-t border-white/15">
            <div>
              <div className="text-2xl font-semibold">4h</div>
              <div className="text-xs text-brand-100">High Priority SLA</div>
            </div>
            <div>
              <div className="text-2xl font-semibold">99.4%</div>
              <div className="text-xs text-brand-100">On-time Resolution</div>
            </div>
            <div>
              <div className="text-2xl font-semibold">6 Roles</div>
              <div className="text-xs text-brand-100">Granular RBAC</div>
            </div>
          </div>
        </div>

        <div className="relative z-10 text-xs text-brand-200">
          AskEva Ticketing Tool · Demo Workspace: Nexora Tech
        </div>
      </div>

      {/* Right Form Panel */}
      <div className="lg:col-span-6 flex items-center justify-center p-6 sm:p-10">
        <motion.div
          key={shakeKey}
          animate={
            shakeKey > 0 && !shouldReduceMotion
              ? { x: [0, -8, 8, -6, 6, 0] }
              : undefined
          }
          transition={{ duration: 0.28 }}
          className="w-full max-w-md bg-white rounded-2xl border border-slate-200 shadow-sm p-8 space-y-6"
        >
          <div className="space-y-1.5">
            <div className="lg:hidden flex items-center gap-2 mb-4">
              <div className="w-8 h-8 rounded-lg bg-brand-600 text-white flex items-center justify-center">
                <Ticket className="w-4 h-4" />
              </div>
              <span className="font-semibold text-slate-900">AskEva Ticketing</span>
            </div>
            <h2 className="text-2xl font-semibold text-slate-900">Sign in to your workspace</h2>
            <p className="text-sm text-slate-500">
              Use your company email or choose a quick demo role below.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <Input
              label="Work Email"
              type="email"
              placeholder="name@company.in"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              leftIcon={<Mail className="w-4 h-4" />}
              required
            />
            <Input
              label="Password"
              type="password"
              placeholder="Enter password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              leftIcon={<Lock className="w-4 h-4" />}
              required
            />

            {error && (
              <div className="px-3.5 py-2.5 rounded-lg bg-rose-50 border border-rose-200 text-xs font-medium text-rose-700">
                {error}
              </div>
            )}

            <div className="flex items-center justify-between text-xs">
              <Checkbox
                checked={rememberMe}
                onChange={setRememberMe}
                label="Remember me"
              />
              <button
                type="button"
                onClick={() => {
                  setForgotEmail(email)
                  setForgotStep(1)
                  setOtp('')
                  setNewPassword('')
                  setForgotOpen(true)
                }}
                className="font-medium text-brand-600 hover:text-brand-700"
              >
                Forgot password?
              </button>
            </div>

            <Button type="submit" size="lg" className="w-full" rightIcon={<ArrowRight className="w-4 h-4" />}>
              Sign In
            </Button>
          </form>

          {/* Quick Demo Login Row */}
          <div className="pt-5 border-t border-slate-200 space-y-2.5">
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">
                Quick demo login
              </p>
              <button
                type="button"
                onClick={() => {
                  Object.keys(localStorage)
                    .filter((k) => k.startsWith('askeva-'))
                    .forEach((k) => localStorage.removeItem(k))
                  sessionStorage.removeItem('askeva-auth')
                  window.location.reload()
                }}
                className="text-[11px] font-medium text-slate-400 hover:text-slate-600 transition-colors"
              >
                Reset demo data
              </button>
            </div>
            <div className="flex flex-wrap gap-2">
              {DEMO_LOGINS.map((item) => (
                <button
                  key={item.role}
                  type="button"
                  onClick={() => switchRole(item.role, navigate)}
                  className="px-3 py-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-brand-50 hover:border-brand-200 hover:text-brand-700 text-xs font-medium text-slate-700 transition-colors cursor-pointer"
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>
        </motion.div>
      </div>

      {/* 3-Step Forgot Password Modal */}
      <Modal
        open={forgotOpen}
        onClose={() => setForgotOpen(false)}
        title="Reset your password"
        description={
          forgotStep === 1
            ? 'Step 1 of 3 — Enter your registered company email.'
            : forgotStep === 2
            ? 'Step 2 of 3 — Enter the 6-digit OTP sent to your email.'
            : forgotStep === 3
            ? 'Step 3 of 3 — Choose a new password.'
            : 'Password reset complete.'
        }
        size="sm"
      >
        {forgotStep === 4 ? (
          <div className="text-center space-y-3 py-2">
            <div className="w-12 h-12 rounded-full bg-brand-100 text-brand-600 flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <p className="text-sm font-medium text-ink-900">Password reset successful</p>
            <p className="text-xs text-slate-500">
              Account <span className="font-medium text-slate-700">{forgotEmail}</span> is ready to sign in.
            </p>
            <Button className="w-full mt-2" onClick={() => setForgotOpen(false)}>
              Back to Sign In
            </Button>
          </div>
        ) : (
          <form onSubmit={handleForgotSubmit} className="space-y-4">
            {forgotStep === 1 && (
              <Input
                label="Registered Email"
                type="email"
                value={forgotEmail}
                onChange={(e) => setForgotEmail(e.target.value)}
                placeholder="you@company.in"
                leftIcon={<Mail className="w-4 h-4" />}
                required
              />
            )}
            {forgotStep === 2 && (
              <Input
                label="6-Digit OTP"
                type="text"
                maxLength={6}
                value={otp}
                onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
                placeholder="123456"
                hint="Demo OTP: enter any 6 digits (e.g. 123456)"
                leftIcon={<KeyRound className="w-4 h-4" />}
                required
              />
            )}
            {forgotStep === 3 && (
              <Input
                label="New Password"
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Minimum 4 characters"
                leftIcon={<Lock className="w-4 h-4" />}
                required
              />
            )}
            <div className="flex justify-end gap-2">
              <Button variant="secondary" onClick={() => setForgotOpen(false)}>
                Cancel
              </Button>
              <Button type="submit">
                {forgotStep === 1 ? 'Send OTP' : forgotStep === 2 ? 'Verify OTP' : 'Update Password'}
              </Button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  )
}
