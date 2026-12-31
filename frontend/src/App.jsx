import { BrowserRouter } from 'react-router-dom'
import { MotionConfig } from 'framer-motion'
import { ErrorBoundary } from '@/components/layout/ErrorBoundary'
import { ToastContainer } from '@/components/elements'
import { TicketingRouter } from '@/routes/TicketingRouter'

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <ErrorBoundary>
        <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
          <ToastContainer />
          <TicketingRouter />
        </BrowserRouter>
      </ErrorBoundary>
    </MotionConfig>
  )
}
