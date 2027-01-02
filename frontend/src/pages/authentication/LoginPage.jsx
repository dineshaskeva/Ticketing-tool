import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion, useReducedMotion } from 'framer-motion'
import {
  ArrowRight,
  CircleCheck,
  Eye,
  EyeOff,
  Headset,
  Lock,
  Mail,
  MessageCircle,
  Ticket,
} from 'lucide-react'
import { images } from '@/assets/assets'
import { DEMO_PERSONAS, ROLE_HOME_ROUTES } from '@/utils/domain/permissions'
import { resetAllDemoStorage } from '@/store/storageService'
import { useDispatch } from 'react-redux'
import { login, switchRole } from '@/redux/slices/authSlice'
import { addToast } from '@/redux/slices/toastsSlice'
import { ResetPasswordModal } from '@/components/modals/authentication/ResetPasswordModal'
import { Button, Checkbox, Form, Input } from '@/components/elements'

const ORBIT_ICONS = [Ticket, MessageCircle, CircleCheck, Headset]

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
    <div className="login-page">
      {/* Left side: animated logo */}
      <section className="login-brand">
        <motion.div
          initial={shouldReduceMotion ? false : { opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ type: 'spring', stiffness: 120, damping: 16 }}
          className="login-logo-stage"
        >
          <div className="login-orbit" aria-hidden="true">
            {ORBIT_ICONS.map((Icon, idx) => (
              <span key={idx} className="login-orbit-spot">
                <span className="login-orbit-icon">
                  <Icon className="icon-lg" />
                </span>
              </span>
            ))}
          </div>
          <div className="login-orbit login-orbit-inner" aria-hidden="true" />
          <span className="login-pulse" aria-hidden="true" />
          <span className="login-pulse login-pulse-late" aria-hidden="true" />
          <div className="login-float">
            <img src={images.logo} alt="AskEva" className="login-logo" />
          </div>
        </motion.div>
        <div>
          <div className="login-brand-title">AskEva Ticketing Tool</div>
          <p className="login-brand-text">
            Raise, track and resolve every support request in one place.
          </p>
        </div>
      </section>

      {/* Right side: sign-in card and demo card */}
      <main className="login-side">
        <motion.div
          key={shakeKey}
          initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 12 }}
          animate={
            shakeKey > 0 && !shouldReduceMotion
              ? { opacity: 1, y: 0, x: [0, -8, 8, -5, 5, 0] }
              : { opacity: 1, y: 0 }
          }
          transition={{ duration: 0.28 }}
          className="login-cards"
        >
          <div className="login-card login-card-main">
            <img src={images.logo} alt="AskEva" className="login-card-logo" />
            <div className="login-title" role="heading" aria-level={1}>Welcome back</div>
            <p className="text-body text-muted mt-1">Sign in to your ticketing workspace</p>

            {/* Sign In Form */}
            <Form onSubmit={handleSubmit} className="stack-md login-form">
              <div className="field-stack">
                <label className="text-small block text-semibold login-field-label">Work Email</label>
                <div className="anchor">
                  <Mail className="icon-md absolute login-field-icon" />
                  <Input
                    bare
                    type="email"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value)
                      setError('')
                    }}
                    placeholder="you@company.in"
                    className="text-body full-width rounded-3 focus-no-outline login-input"
                  />
                </div>
              </div>

              <div className="field-stack">
                <label className="text-small block text-semibold login-field-label">Password</label>
                <div className="anchor">
                  <Lock className="icon-md absolute login-field-icon" />
                  <Input
                    bare
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value)
                      setError('')
                    }}
                    placeholder="Enter password"
                    className="text-body full-width rounded-3 focus-no-outline login-input login-input-password"
                  />
                  <Button
                    variant="plain"
                    onClick={() => setShowPassword((s) => !s)}
                    aria-label="Toggle password visibility"
                    className="clickable absolute login-show-password"
                  >
                    {showPassword ? <Eye className="icon-md" /> : <EyeOff className="icon-md" />}
                  </Button>
                </div>
              </div>

              <div className="row text-small between pt-0-5">
                <Checkbox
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
                  className="text-semibold hover-underline clickable login-link"
                >
                  Forgot Password?
                </Button>
              </div>

              {error && (
                <div role="alert" className="text-small rounded-3 p-2x3 login-error">
                  {error}
                </div>
              )}

              <Button
                variant="plain"
                type="submit"
                className="inline-row text-body bold full-width clickable login-submit"
              >
                <span>Sign In</span>
                <ArrowRight className="icon-md" />
              </Button>
            </Form>
          </div>

          {/* Quick Demo Logins */}
          <div className="login-card">
            <div className="row text-small between">
              <span className="text-semibold login-field-label">Quick demo login</span>
              <Button
                variant="plain"
                onClick={() => {
                  resetAllDemoStorage()
                  window.location.reload()
                }}
                className="text-semibold hover-underline clickable login-link"
              >
                Reset demo data
              </Button>
            </div>
            <div className="login-demo-grid">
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
                  className="text-small medium clickable smooth rounded-3 login-demo-button"
                >
                  {item.label}
                </Button>
              ))}
            </div>
          </div>
        </motion.div>
      </main>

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
