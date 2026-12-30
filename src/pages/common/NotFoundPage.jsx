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
    <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center p-6">
      <div className="max-w-md w-full bg-white rounded-2xl border border-slate-200 shadow-sm p-8 text-center space-y-4">
        <div className="w-12 h-12 rounded-xl bg-brand-50 text-brand-600 flex items-center justify-center mx-auto">
          <Compass className="w-6 h-6" />
        </div>
        <div className="text-xs font-semibold uppercase tracking-wider text-brand-600">404</div>
        <h1 className="text-xl font-semibold text-slate-900">Page not found</h1>
        <p className="text-sm text-slate-600">
          The page you requested does not exist or has moved to another route.
        </p>
        <div className="pt-2 flex justify-center">
          <Button leftIcon={<ArrowLeft className="w-4 h-4" />} onClick={() => navigate(home)}>
            Back to Workspace
          </Button>
        </div>
      </div>
    </div>
  )
}
