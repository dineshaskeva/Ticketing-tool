import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion, useReducedMotion } from 'framer-motion'
import {
  ArrowRight,
  Eye,
  EyeOff,
  Lock,
  Mail,
  User,
} from 'lucide-react'
import { Button, Input, Modal } from '@/components/ui'
import { DEMO_PERSONAS, ROLE_HOME_ROUTES } from '@/utils/domain/permissions'
import { resetAllDemoStorage } from '@/utils/storage/storageService'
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
    <div className="login-welcome-back-column">
      {/* Left Side: Seamless Full-Height Login.png (Exact #0B2D1F Edge Match) */}
      <div className="login-block">
        <img
          src="/Login.png"
          alt="AskEva Ticketing Tool"
          className="login-image"
        />
        <div
          className="login-layer"
          aria-hidden="true"
        />
      </div>

      {/* Right Side: Exact Same #0B2D1F Solid Color (Zero Seam, Non-Scrollable) */}
      <div className="login-ask-eva-ticketing-row">

        <motion.div
          key={shakeKey}
          initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 12 }}
          animate={
            shakeKey > 0 && !shouldReduceMotion
              ? { opacity: 1, y: 0, x: [0, -8, 8, -5, 5, 0] }
              : { opacity: 1, y: 0 }
          }
          transition={{ duration: 0.28 }}
          className="login-ask-eva-ticketing-stack"
        >
          {/* AskEva Ticketing Tool + Welcome Back Header */}
          <div className="login-ask-eva-ticketing-stack-2">
            <div className="login-ask-eva-ticketing-panel">
              <img
                src="/askeva-logo.png"
                alt="AskEva Logo"
                className="login-image-2"
              />
              <span className="login-ask-eva-ticketing-label">
                AskEva Ticketing Tool
              </span>
            </div>
            <h1 className="login-welcome-back-title">Welcome Back</h1>
            <p className="login-sign-multi-tenant-text">
              Sign in to your multi-tenant ticketing workspace
            </p>
          </div>

          {/* Sign In Form */}
          <form onSubmit={handleSubmit} className="stack-md">
            <div className="field-stack">
              <label className="login-work-email-field-label">Work Email</label>
              <div className="anchor">
                <Mail className="login-mail-icon" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value)
                    setError('')
                  }}
                  placeholder="you@company.in"
                  className="login-you-company-input"
                />
              </div>
            </div>

            <div className="field-stack">
              <label className="login-work-email-field-label">Password</label>
              <div className="anchor">
                <Lock className="login-mail-icon" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value)
                    setError('')
                  }}
                  placeholder="Enter password"
                  className="login-enter-password-input"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((s) => !s)}
                  aria-label="Toggle password visibility"
                  className="login-toggle-password-visibility-button"
                >
                  {showPassword ? <Eye className="icon-md" /> : <EyeOff className="icon-md" />}
                </button>
              </div>
            </div>

            <div className="login-keep-me-signed-bar">
              <label className="login-keep-me-signed-field-label">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="login-remember-me-input"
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
                className="login-forgot-password-button"
              >
                Forgot Password?
              </button>
            </div>

            {error && (
              <div className="login-error-panel">
                {error}
              </div>
            )}

            <button
              type="submit"
              className="login-sign-button"
            >
              <span>Sign In</span>
              <ArrowRight className="icon-md" />
            </button>
          </form>

          {/* Quick Demo Logins */}
          <div className="login-quick-demo-login-stack">
            <div className="login-quick-demo-login-bar">
              <span className="login-quick-demo-login-label">
                <User className="icon-xs" /> Quick Demo Login
              </span>
              <button
                type="button"
                onClick={() => {
                  resetAllDemoStorage()
                  window.location.reload()
                }}
                className="login-reset-demo-data-button"
              >
                Reset demo data
              </button>
            </div>
            <div className="chip-list-tight">
              {DEMO_PERSONAS.filter(
                (item) =>
                  ![
                    'INTERNAL_SUPPORT',
                    'INTERNAL_SUPPORT_MANAGER',
                    'INTERNAL_SUPPORT_L1',
                    'INTERNAL_SUPPORT_L2',
                  ].includes(item.role)
              ).map((item) => (
                <button
                  key={item.key}
                  type="button"
                  onClick={() =>
                    switchRole(item.role, navigate, item.tier ? { tier: item.tier } : {})
                  }
                  className="login-switch-role-button"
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
          <div className="login-password-has-been-stack">
            <p className="text-medium-secondary">
              Your password has been updated. You can now sign in with your new credentials.
            </p>
            <Button variant="primary" onClick={() => setForgotOpen(false)}>
              Back to Sign In
            </Button>
          </div>
        ) : (
          <form onSubmit={handleForgotSubmit} className="stack-md">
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
            <div className="form-actions">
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
