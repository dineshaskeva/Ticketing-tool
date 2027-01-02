import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useSelector } from 'react-redux'
import { Eye, Plus } from 'lucide-react'
import { Button } from '@/components/elements'
import { IntegrationRequestDetailsModal } from '@/components/modals/settings/IntegrationRequestDetailsModal'
import { RequestIntegrationModal } from '@/components/modals/settings/RequestIntegrationModal'
import { IntegrationRequestTable } from '@/components/tabs/IntegrationRequestTable'
import { useBusinessIntegrations } from '@/hooks/useBusinessIntegrations'
import { useIntegrationRequests } from '@/hooks/useIntegrationRequests'

export default function IntegrationRequestsPage() {
  const navigate = useNavigate()
  const companyId = useSelector((s) => s.auth.currentUser?.companyId)
  const requests = useIntegrationRequests(companyId)
  const { entitlement, integrations } = useBusinessIntegrations()
  const [requesting, setRequesting] = useState(false)
  const [viewedId, setViewedId] = useState(null)
  const viewed = requests.find((r) => r.id === viewedId)
  const isReady = (row) => row?.state === 'approved' && row.exists

  return (
    <div className="stack-lg full-width">
      <div className="stack-column-gap-4 between page-header-center">
        <div>
          <h1 className="page-title-small-bold">Integration Requests</h1>
          <p className="text-body text-muted mt-0-5">Ask for an integration your plan does not include, and follow its approval.</p>
        </div>
        <Button leftIcon={<Plus className="icon-md" />} disabled={!entitlement.isActive} onClick={() => setRequesting(true)}>
          Request Integration
        </Button>
      </div>

      <IntegrationRequestTable
        rows={requests}
        searchKeys={['integration', 'notes']}
        searchPlaceholder="Search integration or reason"
        emptyText="No integration requests yet. Use Request Integration to send the first one."
        renderActions={(row) => (
          <>
            <Button size="sm" variant="secondary" leftIcon={<Eye className="icon-sm" />} onClick={() => setViewedId(row.id)}>View</Button>
            {isReady(row) && <Button size="sm" onClick={() => navigate('/owner/integrations')}>Connect</Button>}
          </>
        )}
      />

      <IntegrationRequestDetailsModal
        request={viewed}
        onClose={() => setViewedId(null)}
        actions={isReady(viewed) && <Button onClick={() => navigate('/owner/integrations')}>Connect</Button>}
      />
      <RequestIntegrationModal open={requesting} integrations={integrations} onClose={() => setRequesting(false)} />
    </div>
  )
}
