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
import { images } from '@/assets/assets'
import { DEMO_PERSONAS, ROLE_HOME_ROUTES } from '@/utils/domain/permissions'
import { resetAllDemoStorage } from '@/store/storageService'
import { useDispatch } from 'react-redux'
import { login, switchRole } from '@/redux/slices/authSlice'
import { addToast } from '@/redux/slices/toastsSlice'
import { ResetPasswordModal } from '@/components/modals/authentication/ResetPasswordModal'
import { Button, Checkbox, Form, Input } from '@/components/elements'

export default function LoginPage() {
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const shouldReduceMotion = useReducedMotion()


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
    const res = dispatch(login(email.trim(), password))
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
      dispatch(addToast({
        title: '6-digit OTP sent',
        message: `Use demo code 123456 sent to ${forgotEmail.trim()}.`,
        type: 'info',
      }))
    } else if (forgotStep === 2) {
      if (otp.trim().length !== 6) return
      setForgotStep(3)
    } else if (forgotStep === 3) {
      if (newPassword.trim().length < 4) return
      setForgotStep(4)
      dispatch(addToast({
        title: 'Password updated',
        message: 'You can now sign in with your updated password.',
        type: 'success',
      }))
    }
  }

  return (
    <div className="overflow-hidden stack-column align-stretch login-welcome-back-column">
      {/* Left Side: Seamless Full-Height Login.png (Exact #0B2D1F Edge Match) */}
      <div className="is-hidden overflow-hidden fill-shrink anchor h-100 login-block">
        <img
          src={images.loginBanner}
          alt="AskEva Ticketing Tool"
          className="block full-width pointer-events-none absolute fit-cover login-image"
        />
        <div
          className="pointer-events-none absolute login-layer"
          aria-hidden="true"
        />
      </div>

      {/* Right Side: Exact Same #0B2D1F Solid Color (Zero Seam, Non-Scrollable) */}
      <div className="row p-4x6 overflow-hidden relative-full-width keep-size login-ask-eva-ticketing-row">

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
          <div className="stack-xs text-center">
            <div className="inline-row rounded-full gap-2 p-1x3 login-ask-eva-ticketing-panel">
              <img
                src={images.logo}
                alt="AskEva Logo"
                className="icon-xl rounded-2 fit-cover"
              />
              <span className="text-small uppercase extrabold text-success-200 login-ask-eva-ticketing-label">
                AskEva Ticketing Tool
              </span>
            </div>
            <h1 className="login-welcome-back-title">Welcome Back</h1>
            <p className="text-small text-success-100-80">
              Sign in to your multi-tenant ticketing workspace
            </p>
          </div>

          {/* Sign In Form */}
          <Form onSubmit={handleSubmit} className="stack-md">
            <div className="field-stack">
              <label className="text-small block text-semibold login-work-email-field-label">Work Email</label>
              <div className="anchor">
                <Mail className="icon-md absolute login-mail-icon" />
                <Input
                  bare
                  type="email"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value)
                    setError('')
                  }}
                  placeholder="you@company.in"
                  className="text-body full-width rounded-3 focus-no-outline pr-4 login-you-company-input"
                />
              </div>
            </div>

            <div className="field-stack">
              <label className="text-small block text-semibold login-work-email-field-label">Password</label>
              <div className="anchor">
                <Lock className="icon-md absolute login-mail-icon" />
                <Input
                  bare
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value)
                    setError('')
                  }}
                  placeholder="Enter password"
                  className="text-body full-width rounded-3 focus-no-outline on-primary login-enter-password-input"
                />
                <Button
                  variant="plain"
                  onClick={() => setShowPassword((s) => !s)}
                  aria-label="Toggle password visibility"
                  className="clickable hover-white absolute login-toggle-password-visibility-button"
                >
                  {showPassword ? <Eye className="icon-md" /> : <EyeOff className="icon-md" />}
                </Button>
              </div>
            </div>

            <div className="row text-small between pt-0-5">
              <Checkbox
                className="text-success-100-80"
                checked={rememberMe}
                onChange={setRememberMe}
              >
                Keep me signed in
              </Checkbox>
              <Button
                variant="plain"
                onClick={() => {
                  setForgotEmail(email)
                  setForgotStep(1)
                  setOtp('')
                  setNewPassword('')
                  setForgotOpen(true)
                }}
                className="text-semibold hover-underline clickable login-forgot-password-button"
              >
                Forgot Password?
              </Button>
            </div>

            {error && (
              <div className="text-small rounded-3 p-2x3 login-error-panel">
                {error}
              </div>
            )}

            <Button
              variant="plain"
              type="submit"
              className="inline-row text-body bold full-width clickable login-sign-button"
            >
              <span>Sign In</span>
              <ArrowRight className="icon-md" />
            </Button>
          </Form>

          {/* Quick Demo Logins */}
          <div className="stack-sm-tight pt-4 login-quick-demo-login-stack">
            <div className="row text-11px between login-quick-demo-login-bar">
              <span className="row text-semibold caps gap-1">
                <User className="icon-xs" /> Quick Demo Login
              </span>
              <Button
                variant="plain"
                onClick={() => {
                  resetAllDemoStorage()
                  window.location.reload()
                }}
                className="clickable hover-white"
              >
                Reset demo data
              </Button>
            </div>
            <div className="gap-1-5 wrap flex">
              {DEMO_PERSONAS.filter(
                (item) =>
                  ![
                    'INTERNAL_SUPPORT',
                    'INTERNAL_SUPPORT_MANAGER',
                    'INTERNAL_SUPPORT_L1',
                    'INTERNAL_SUPPORT_L2',
                  ].includes(item.role)
              ).map((item) => (
                <Button
                  key={item.key}
                  variant="plain"
                  onClick={() =>
                    dispatch(switchRole(item.role, navigate, item.tier ? { tier: item.tier } : {}))
                  }
                  className="text-11px medium clickable smooth rounded-2 login-switch-role-button"
                >
                  {item.label}
                </Button>
              ))}
            </div>
          </div>
        </motion.div>
      </div>

      {/* Forgot Password Modal */}
      <ResetPasswordModal
        forgotOpen={forgotOpen}
        setForgotOpen={setForgotOpen}
        forgotStep={forgotStep}
        forgotEmail={forgotEmail}
        setForgotEmail={setForgotEmail}
        otp={otp}
        setOtp={setOtp}
        newPassword={newPassword}
        setNewPassword={setNewPassword}
        handleForgotSubmit={handleForgotSubmit}
      />
    </div>
  )
}
