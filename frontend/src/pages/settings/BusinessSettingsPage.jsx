import { useRef, useState } from 'react'
import { Ban, Bot, FileText, Globe, PanelLeft, RotateCcw, Save, Store } from 'lucide-react'
import { Button } from '@/components/elements'
import BusinessProfileSettingsPage from '@/pages/settings/BusinessProfileSettingsPage'
import BrandingAppearancePage from '@/pages/settings/BrandingAppearancePage'
import SidebarCustomizationPage from '@/pages/settings/SidebarCustomizationPage'
import PortalBrandingPage from '@/pages/settings/PortalBrandingPage'
import TicketRaisingPoliciesPage from '@/pages/settings/TicketRaisingPoliciesPage'
import TicketCancellationPoliciesPage from '@/pages/settings/TicketCancellationPoliciesPage'
import { useDispatch, useSelector } from 'react-redux'
import { resetTenantSettingsGroup } from '@/redux/slices/financeSlice'
import { addToast } from '@/redux/slices/toastsSlice'

const MODULES = [
  { key: 'profile', group: 'businessProfile', label: 'Business Profile & Tax', icon: Store, Component: BusinessProfileSettingsPage },
  { key: 'branding', group: 'brandingSettings', label: 'Branding & Appearance', icon: Bot, Component: BrandingAppearancePage },
  { key: 'sidebar', group: 'sidebarSettings', label: 'Sidebar Customization', icon: PanelLeft, Component: SidebarCustomizationPage },
  { key: 'portal', group: 'portalBranding', label: 'Customer Portal Branding', icon: Globe, Component: PortalBrandingPage },
  { key: 'raising', group: 'ticketRaisingPolicies', label: 'Ticket Raising Policies', icon: FileText, Component: TicketRaisingPoliciesPage },
  { key: 'cancellation', group: 'ticketCancellationPolicies', label: 'Ticket Cancellation Policies', icon: Ban, Component: TicketCancellationPoliciesPage },
]

export default function BusinessSettingsPage() {
  const dispatch = useDispatch()
  const containerRef = useRef(null)
  const [resetTick, setResetTick] = useState(0)
  const currentUser = useSelector((s) => s.auth.currentUser)
  const companyId = currentUser?.companyId

  const handleSaveAll = () => {
    const forms = containerRef.current?.querySelectorAll('form') || []
    forms.forEach((f) => f.requestSubmit())
  }

  const handleResetAll = () => {
    MODULES.forEach((m) => {
      dispatch(resetTenantSettingsGroup(companyId, m.group))
    })
    setResetTick((t) => t + 1)
    dispatch(addToast({
      title: 'Settings reset',
      message: 'All business settings restored to defaults.',
      type: 'info',
    }))
  }

  return (
    <div ref={containerRef} className="stack-xl">
      <div className="stack-column-gap-4 between page-header">
        <div>
          <div className="text-small text-muted mb-1">
            Administrator <span className="text-pale dot-separator">/</span>{' '}
            <span className="medium text-title">Business Settings</span>
          </div>
          <h1 className="page-title">Business Settings</h1>
          <p className="text-body text-muted mt-0-5">
            Manage your business profile, branding, sidebar layout, customer portal, and ticket policies in one place
          </p>
        </div>
        <div className="row keep-size gap-2-5">
          <Button
            type="button"
            variant="secondary"
            leftIcon={<RotateCcw className="icon-md" />}
            onClick={handleResetAll}
          >
            Reset All
          </Button>
          <Button
            type="button"
            leftIcon={<Save className="icon-md" />}
            onClick={handleSaveAll}
          >
            Save Changes
          </Button>
        </div>
      </div>

      <div className="stack-xl">
        {MODULES.map((mod) => {
          const Icon = mod.icon
          const Section = mod.Component
          return (
            <section
              key={`${mod.key}-${resetTick}`}
              className="stack-lg p-5-bg-surface-shadow rounded-4-border-80 business-settings-label-section"
            >
              <div className="row border-bottom-light gap-2-5 pb-3">
                <div className="row size-8 text-primary-dark bg-primary-50 rounded-2 business-settings-icon-box">
                  <Icon className="icon-md" />
                </div>
                <h2 className="text-large bold text-strong-2">{mod.label}</h2>
              </div>
              <Section embedded />
            </section>
          )
        })}
      </div>
    </div>
  )
}
