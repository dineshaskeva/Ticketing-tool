import { BrowserRouter } from 'react-router-dom'
import { MotionConfig } from 'framer-motion'
import { ErrorBoundary } from '@/components/layout/ErrorBoundary'
import { ToastContainer } from '@/components/ui'
import { AppRoutes } from '@/routes/AppRoutes'

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <ErrorBoundary>
        <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
          <ToastContainer />
          <AppRoutes />
        </BrowserRouter>
      </ErrorBoundary>
    </MotionConfig>
  )
}
