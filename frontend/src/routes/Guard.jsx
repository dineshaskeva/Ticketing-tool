import { useSelector } from 'react-redux'
import { useNavigate } from 'react-router-dom'
import { Button } from '@/components/elements'
import { normalizeRole, ROLE_HOME_ROUTES } from '@/utils/domain/permissions'

/** 403 screen shown when a signed-in user opens a page they cannot access. */
export function AccessDenied({ message = 'You do not have permission to open this page.' }) {
  const navigate = useNavigate()
  const currentUser = useSelector((s) => s.auth.currentUser)
  const role = currentUser ? normalizeRole(currentUser.role, currentUser.tier) : null

  return (
    <div className="row p-6 justify-center access-denied-row">
      <div className="stack-md card-p-6 full-width text-center max-w-112">
        <div className="row text-xl rounded-full text-semibold bg-danger-50 error-boundary-icon-box">403</div>
        <h1 className="text-xl text-semibold text-strong-2">Access denied</h1>
        <p className="text-body text-secondary">{message}</p>
        <Button onClick={() => navigate(ROLE_HOME_ROUTES[role] || '/login', { replace: true })}>
          Go to my dashboard
        </Button>
      </div>
    </div>
  )
}
