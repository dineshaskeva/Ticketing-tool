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
    <div ref={containerRef} className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <div className="text-xs text-slate-500 mb-1">
            Administrator <span className="mx-1.5 text-slate-300">/</span>{' '}
            <span className="text-slate-800 font-medium">Business Settings</span>
          </div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Business Settings</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Manage your business profile, branding, sidebar layout, customer portal, and ticket policies in one place
          </p>
        </div>
        <div className="flex items-center gap-2.5 shrink-0">
          <Button
            type="button"
            variant="secondary"
            leftIcon={<RotateCcw className="w-4 h-4" />}
            onClick={handleResetAll}
          >
            Reset All
          </Button>
          <Button
            type="button"
            leftIcon={<Save className="w-4 h-4" />}
            onClick={handleSaveAll}
          >
            Save Changes
          </Button>
        </div>
      </div>

      <div className="space-y-6">
        {MODULES.map((mod) => {
          const Icon = mod.icon
          const Section = mod.Component
          return (
            <section
              key={`${mod.key}-${resetTick}`}
              className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-5 sm:p-6 space-y-5"
            >
              <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100">
                <div className="w-8 h-8 rounded-lg bg-brand-50 text-brand-700 flex items-center justify-center">
                  <Icon className="w-4 h-4" />
                </div>
                <h2 className="text-base font-bold text-slate-900">{mod.label}</h2>
              </div>
              <Section embedded />
            </section>
          )
        })}
      </div>
    </div>
  )
}
