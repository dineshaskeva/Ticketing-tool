import { useRef, useState } from 'react'
import { Ban, Bot, FileText, Globe, PanelLeft, RotateCcw, Save, Store } from 'lucide-react'
import { Button } from '@/components/ui'
import BusinessProfileSettingsPage from '@/pages/admin/settings/BusinessProfileSettingsPage'
import BrandingAppearancePage from '@/pages/admin/settings/BrandingAppearancePage'
import SidebarCustomizationPage from '@/pages/admin/settings/SidebarCustomizationPage'
import PortalBrandingPage from '@/pages/admin/settings/PortalBrandingPage'
import TicketRaisingPoliciesPage from '@/pages/admin/settings/TicketRaisingPoliciesPage'
import TicketCancellationPoliciesPage from '@/pages/admin/settings/TicketCancellationPoliciesPage'
import { useAuthStore } from '@/store/authStore'
import { useFinanceStore } from '@/store/financeStore'
import { useToastStore } from '@/store/toastStore'

const MODULES = [
  { key: 'profile', group: 'businessProfile', label: 'Business Profile & Tax', icon: Store, Component: BusinessProfileSettingsPage },
  { key: 'branding', group: 'brandingSettings', label: 'Branding & Appearance', icon: Bot, Component: BrandingAppearancePage },
  { key: 'sidebar', group: 'sidebarSettings', label: 'Sidebar Customization', icon: PanelLeft, Component: SidebarCustomizationPage },
  { key: 'portal', group: 'portalBranding', label: 'Customer Portal Branding', icon: Globe, Component: PortalBrandingPage },
  { key: 'raising', group: 'ticketRaisingPolicies', label: 'Ticket Raising Policies', icon: FileText, Component: TicketRaisingPoliciesPage },
  { key: 'cancellation', group: 'ticketCancellationPolicies', label: 'Ticket Cancellation Policies', icon: Ban, Component: TicketCancellationPoliciesPage },
]

export default function BusinessSettingsPage() {
  const containerRef = useRef(null)
  const [resetTick, setResetTick] = useState(0)
  const currentUser = useAuthStore((s) => s.currentUser)
  const resetTenantSettingsGroup = useFinanceStore((s) => s.resetTenantSettingsGroup)
  const addToast = useToastStore((s) => s.addToast)
  const companyId = currentUser?.companyId

  const handleSaveAll = () => {
    const forms = containerRef.current?.querySelectorAll('form') || []
    forms.forEach((f) => f.requestSubmit())
  }

  const handleResetAll = () => {
    MODULES.forEach((m) => {
      resetTenantSettingsGroup(companyId, m.group)
    })
    setResetTick((t) => t + 1)
    addToast({
      title: 'Settings reset',
      message: 'All business settings restored to defaults.',
      type: 'info',
    })
  }

  return (
    <div ref={containerRef} className="stack-xl">
      <div className="page-header">
        <div>
          <div className="stat-label">
            Administrator <span className="dot-separator">/</span>{' '}
            <span className="text-medium-weight-title">Business Settings</span>
          </div>
          <h1 className="page-title">Business Settings</h1>
          <p className="page-subtitle">
            Manage your business profile, branding, sidebar layout, customer portal, and ticket policies in one place
          </p>
        </div>
        <div className="business-settings-reset-row">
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
              className="business-settings-label-section"
            >
              <div className="business-settings-label-row">
                <div className="business-settings-icon-box">
                  <Icon className="icon-md" />
                </div>
                <h2 className="section-title">{mod.label}</h2>
              </div>
              <Section embedded />
            </section>
          )
        })}
      </div>
    </div>
  )
}
