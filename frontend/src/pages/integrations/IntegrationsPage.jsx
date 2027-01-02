import { useState } from 'react'
import { useSelector } from 'react-redux'
import { useSearchParams } from 'react-router-dom'
import { Plus } from 'lucide-react'
import { Button } from '@/components/elements'
import { AddIntegrationModal } from '@/components/modals/settings/AddIntegrationModal'
import { IntegrationGrid } from '@/components/tabs/IntegrationGrid'
import { BUSINESS_CATEGORY } from '@/utils/entities/integrationUtils'

/** Super Admin: the integrations ASKEVA uses, or with `isBusiness` the ones offered to business owners. */
export default function IntegrationsPage({ isBusiness = false }) {
  const integrations = useSelector((s) => s.platform.integrations)
  const items = integrations.filter((item) => (item.category === BUSINESS_CATEGORY) === isBusiness)

  // ?add=Name opens the form with that name filled in
  const [params, setParams] = useSearchParams()
  const requestedName = params.get('add')
  const [adding, setAdding] = useState(false)
  const close = () => {
    setAdding(false)
    setParams({}, { replace: true })
  }

  return (
    <div className="stack-lg">
      <div className="stack-column-gap-4 between page-header-center">
        <div>
          <h1 className="page-title">{isBusiness ? 'Business Integrations' : 'Platform Integrations'}</h1>
          <p className="text-body text-muted mt-0-5">
            {isBusiness
              ? 'Apps that business owners can connect to their workspace.'
              : 'Apps ASKEVA uses to collect leads and subscription payments.'}
          </p>
        </div>
        <Button leftIcon={<Plus className="icon-md" />} onClick={() => setAdding(true)}>Add Integration</Button>
      </div>

      <IntegrationGrid items={items} />

      <AddIntegrationModal open={adding || requestedName !== null} isBusiness={isBusiness} initialName={requestedName} onClose={close} />
    </div>
  )
}
