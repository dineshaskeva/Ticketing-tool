import { Button, Form, Input, Modal } from '@/components/elements'

export function ResetPasswordModal({
  forgotOpen,
  setForgotOpen,
  forgotStep,
  forgotEmail,
  setForgotEmail,
  otp,
  setOtp,
  newPassword,
  setNewPassword,
  handleForgotSubmit,
}) {
  return (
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
        <div className="stack-md pt-2-pb-2 text-center">
          <p className="text-body text-secondary">
            Your password has been updated. You can now sign in with your new credentials.
          </p>
          <Button variant="primary" onClick={() => setForgotOpen(false)}>
            Back to Sign In
          </Button>
        </div>
      ) : (
        <Form onSubmit={handleForgotSubmit} className="stack-md">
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
          <div className="justify-end flex-gap-2">
            <Button variant="secondary" type="button" onClick={() => setForgotOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" type="submit">
              {forgotStep === 3 ? 'Update Password' : 'Continue'}
            </Button>
          </div>
        </Form>
      )}
    </Modal>
  )
}
