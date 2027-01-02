import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Alert } from 'antd'
import { Plus } from 'lucide-react'
import { Button } from '@/components/elements'
import { RequestIntegrationModal } from '@/components/modals/settings/RequestIntegrationModal'
import { IntegrationGrid } from '@/components/tabs/IntegrationGrid'
import { useBusinessIntegrations } from '@/hooks/useBusinessIntegrations'

export default function MyIntegrationsPage() {
  const navigate = useNavigate()
  const { entitlement, integrations } = useBusinessIntegrations()
  const [requestId, setRequestId] = useState(null) // '' opens the form with nothing chosen
  const included = integrations.filter((item) => !item.access).length
  const planName = entitlement.isTrial ? 'free trial' : `${entitlement.plan?.name || 'current'} plan`

  return (
    <div className="stack-lg full-width">
      <div className="stack-column-gap-4 between page-header-center">
        <div>
          <h1 className="page-title-small-bold">My Integrations</h1>
          <p className="text-body text-muted mt-0-5">
            {entitlement.isActive
              ? `You can use ${included} of ${integrations.length} integrations on your ${planName}.`
              : 'Connect the apps your team uses.'}
          </p>
        </div>
        <Button leftIcon={<Plus className="icon-md" />} disabled={!entitlement.isActive} onClick={() => setRequestId('')}>
          Request Integration
        </Button>
      </div>

      {!entitlement.isActive && (
        <Alert
          type="warning"
          showIcon
          title="Your plan is not active"
          description="Integrations work again once your plan is active."
          action={<Button size="sm" onClick={() => navigate('/owner/subscriptions/plans')}>View My Plan</Button>}
        />
      )}

      <IntegrationGrid
        items={integrations}
        lockedAction={(item) =>
          item.access === 'pending' ? (
            <Button size="sm" variant="secondary" onClick={() => navigate('/owner/integrations/requests')}>View Request</Button>
          ) : (
            <Button size="sm" disabled={!entitlement.isActive} onClick={() => setRequestId(item.id)}>Request Access</Button>
          )
        }
      />

      <RequestIntegrationModal open={requestId !== null} integrations={integrations} initialId={requestId} onClose={() => setRequestId(null)} />
    </div>
  )
}
