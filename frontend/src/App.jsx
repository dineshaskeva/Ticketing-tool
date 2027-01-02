import { BrowserRouter } from 'react-router-dom'
import { MotionConfig } from 'framer-motion'
import { ToastContainer } from '@/components/elements'
import { useScheduledPlans } from '@/hooks/useScheduledPlans'
import { TicketingRouter } from '@/routes/TicketingRouter'

export default function App() {
  useScheduledPlans()

  return (
    <MotionConfig reducedMotion="user">
      <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
        <ToastContainer />
        <TicketingRouter />
      </BrowserRouter>
    </MotionConfig>
  )
}
