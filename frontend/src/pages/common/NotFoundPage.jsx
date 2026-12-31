import { useNavigate } from 'react-router-dom'
import { ArrowLeft, Compass } from 'lucide-react'
import { Button } from '@/components/ui'
import { ROLE_HOME_ROUTES } from '@/utils/domain/permissions'
import { useAuthStore } from '@/store/authStore'

export default function NotFoundPage() {
  const navigate = useNavigate()
  const currentUser = useAuthStore((s) => s.currentUser)
  const home = currentUser ? ROLE_HOME_ROUTES[currentUser.role] || '/login' : '/login'

  return (
    <div className="not-found-page-found-row">
      <div className="not-found-page-found-card">
        <div className="not-found-icon-box">
          <Compass className="icon-xl" />
        </div>
        <div className="not-found-text">404</div>
        <h1 className="page-title-small">Page not found</h1>
        <p className="text-medium-secondary">
          The page you requested does not exist or has moved to another route.
        </p>
        <div className="not-found-back-workspace-row">
          <Button leftIcon={<ArrowLeft className="icon-md" />} onClick={() => navigate(home)}>
            Back to Workspace
          </Button>
        </div>
      </div>
    </div>
  )
}
