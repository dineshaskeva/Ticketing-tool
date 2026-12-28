import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion, useReducedMotion } from 'framer-motion'
import {
  ArrowRight,
  Eye,
  EyeOff,
  Globe,
  Lock,
  Mail,
  User,
} from 'lucide-react'
import { Button, Input, Modal } from '@/components/ui'
import { DEMO_PERSONAS, ROLE_HOME_ROUTES } from '@/services/permissions'
import { resetAllDemoStorage } from '@/services/storageService'
import { useAuthStore } from '@/store/authStore'
import { useToastStore } from '@/store/toastStore'

export default function LoginPage() {
  const navigate = useNavigate()
  const shouldReduceMotion = useReducedMotion()

  const login = useAuthStore((s) => s.login)
  const switchRole = useAuthStore((s) => s.switchRole)
  const addToast = useToastStore((s) => s.addToast)

  const [email, setEmail] = useState('priya@abccompany.in')
  const [password, setPassword] = useState('demo1234')
  const [showPassword, setShowPassword] = useState(false)
  const [rememberMe, setRememberMe] = useState(true)
  const [error, setError] = useState('')
  const [shakeKey, setShakeKey] = useState(0)

  // Forgot Password modal
  const [forgotOpen, setForgotOpen] = useState(false)
  const [forgotStep, setForgotStep] = useState(1)
  const [forgotEmail, setForgotEmail] = useState('')
  const [otp, setOtp] = useState('')
  const [newPassword, setNewPassword] = useState('')

  const handleSubmit = (e) => {
    e.preventDefault()
    if (!email.trim()) {
      setError('Please enter your work email address.')
      setShakeKey((k) => k + 1)
      return
    }
    if (!password.trim()) {
      setError('Please enter your password.')
      setShakeKey((k) => k + 1)
      return
    }
    const res = login(email.trim(), password)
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
    <div className="h-screen w-screen bg-[#0B2D1F] flex flex-col lg:flex-row items-stretch overflow-hidden">
      {/* Left Side: Seamless Full-Height Login.png (Exact #0B2D1F Edge Match) */}
      <div className="hidden lg:block flex-1 min-w-0 h-full relative overflow-hidden bg-[#0B2D1F]">
        <img
          src="/Login.png"
          alt="AskEva Ticketing Tool"
          className="absolute inset-0 w-full h-full object-cover object-center select-none pointer-events-none block"
        />
        <div
          className="absolute inset-y-0 right-0 w-20 bg-gradient-to-r from-transparent to-[#0B2D1F] pointer-events-none"
          aria-hidden="true"
        />
      </div>

      {/* Right Side: Exact Same #0B2D1F Solid Color (Zero Seam, Non-Scrollable) */}
      <div className="w-full lg:w-[420px] shrink-0 h-full relative overflow-hidden bg-[#0B2D1F] flex items-center justify-center px-6 py-4 sm:px-8">

        <motion.div
          key={shakeKey}
          initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 12 }}
          animate={
            shakeKey > 0 && !shouldReduceMotion
              ? { opacity: 1, y: 0, x: [0, -8, 8, -5, 5, 0] }
              : { opacity: 1, y: 0 }
          }
          transition={{ duration: 0.28 }}
          className="relative z-10 w-full max-w-[350px] text-white space-y-4"
        >
          {/* AskEva Ticketing Tool + Welcome Back Header */}
          <div className="text-center space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-400/10 border border-emerald-300/25">
              <img
                src="/askeva-logo.png"
                alt="AskEva Logo"
                className="w-6 h-6 rounded-lg object-cover"
              />
              <span className="text-xs font-extrabold tracking-wide text-emerald-200 uppercase">
                AskEva Ticketing Tool
              </span>
            </div>
            <h1 className="text-2xl font-extrabold tracking-tight text-white">Welcome Back</h1>
            <p className="text-xs text-emerald-100/80">
              Sign in to your multi-tenant ticketing workspace
            </p>
          </div>

          {/* Sign In Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-emerald-100/90">Work Email</label>
              <div className="relative">
                <Mail className="w-4 h-4 text-emerald-300/70 absolute left-3.5 top-3.5" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value)
                    setError('')
                  }}
                  placeholder="you@company.in"
                  className="w-full h-11 pl-10 pr-4 rounded-xl bg-black/30 border border-emerald-400/35 text-sm text-white placeholder:text-emerald-200/40 focus:outline-none focus:ring-2 focus:ring-[#38C948] focus:border-[#38C948]"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-emerald-100/90">Password</label>
              <div className="relative">
                <Lock className="w-4 h-4 text-emerald-300/70 absolute left-3.5 top-3.5" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value)
                    setError('')
                  }}
                  placeholder="Enter password"
                  className="w-full h-11 pl-10 pr-10 rounded-xl bg-black/30 border border-emerald-400/25 text-sm text-white placeholder:text-emerald-200/40 focus:outline-none focus:ring-2 focus:ring-[#38C948] focus:border-[#38C948]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((s) => !s)}
                  aria-label="Toggle password visibility"
                  className="absolute right-3 top-3 text-emerald-200/70 hover:text-white cursor-pointer"
                >
                  {showPassword ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between text-xs pt-0.5">
              <label className="inline-flex items-center gap-2 text-emerald-100/80 cursor-pointer">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="rounded border-emerald-400/40 bg-black/30 text-[#38C948] focus:ring-[#38C948]"
                />
                <span>Keep me signed in</span>
              </label>
              <button
                type="button"
                onClick={() => {
                  setForgotEmail(email)
                  setForgotStep(1)
                  setOtp('')
                  setNewPassword('')
                  setForgotOpen(true)
                }}
                className="text-emerald-300 hover:text-emerald-200 font-semibold hover:underline cursor-pointer"
              >
                Forgot Password?
              </button>
            </div>

            {error && (
              <div className="px-3 py-2 rounded-xl bg-rose-500/20 border border-rose-400/40 text-xs text-rose-100">
                {error}
              </div>
            )}

            <button
              type="submit"
              className="w-full h-11 rounded-xl bg-gradient-to-r from-[#32C242] to-[#4ADE55] hover:from-[#29AD37] hover:to-[#3BD146] text-[#052410] font-bold text-sm inline-flex items-center justify-center gap-2 shadow-lg shadow-emerald-950/50 transition-all cursor-pointer"
            >
              <span>Sign In</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          {/* Public Support Portal CTA (No customer login required) */}
          <button
            type="button"
            onClick={() => navigate('/portal')}
            className="w-full py-2.5 px-4 rounded-xl bg-white/10 hover:bg-white/15 border border-emerald-300/25 text-xs font-semibold text-emerald-50 inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <Globe className="w-3.5 h-3.5 text-emerald-300" />
            <span>Public Support Portal (No Login)</span>
          </button>

          {/* Quick Demo Logins */}
          <div className="pt-4 border-t border-white/10 space-y-2.5">
            <div className="flex items-center justify-between text-[11px] text-emerald-200/70">
              <span className="font-semibold uppercase tracking-wider flex items-center gap-1">
                <User className="w-3 h-3" /> Quick Demo Login
              </span>
              <button
                type="button"
                onClick={() => {
                  resetAllDemoStorage()
                  window.location.reload()
                }}
                className="hover:text-white cursor-pointer"
              >
                Reset demo data
              </button>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {DEMO_PERSONAS.map((item) => (
                <button
                  key={item.key}
                  type="button"
                  onClick={() =>
                    switchRole(item.role, navigate, item.tier ? { tier: item.tier } : {})
                  }
                  className="px-2.5 py-1 rounded-lg bg-white/10 hover:bg-[#38C948] hover:text-[#052410] border border-white/15 text-[11px] font-medium text-emerald-50 transition-colors cursor-pointer"
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>
        </motion.div>
      </div>

      {/* Forgot Password Modal */}
      <Modal
        open={forgotOpen}
        onClose={() => setForgotOpen(false)}
        title="Reset Password"
        description={
          forgotStep === 1
            ? 'Enter your registered email to receive a 6-digit OTP.'
            : forgotStep === 2
            ? 'Enter the 6-digit OTP sent to your email (demo: 123456).'
            : forgotStep === 3
            ? 'Set a new password for your account.'
            : 'Password reset completed!'
        }
        size="sm"
      >
        {forgotStep === 4 ? (
          <div className="space-y-4 text-center py-2">
            <p className="text-sm text-slate-600">
              Your password has been updated. You can now sign in with your new credentials.
            </p>
            <Button variant="primary" onClick={() => setForgotOpen(false)}>
              Back to Sign In
            </Button>
          </div>
        ) : (
          <form onSubmit={handleForgotSubmit} className="space-y-4">
            {forgotStep === 1 && (
              <Input
                label="Email Address"
                type="email"
                value={forgotEmail}
                onChange={(e) => setForgotEmail(e.target.value)}
                placeholder="you@company.in"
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
                required
              />
            )}
            {forgotStep === 3 && (
              <Input
                label="New Password"
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Enter new password"
                required
              />
            )}
            <div className="flex justify-end gap-2">
              <Button variant="secondary" type="button" onClick={() => setForgotOpen(false)}>
                Cancel
              </Button>
              <Button variant="primary" type="submit">
                {forgotStep === 3 ? 'Update Password' : 'Continue'}
              </Button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  )
}
