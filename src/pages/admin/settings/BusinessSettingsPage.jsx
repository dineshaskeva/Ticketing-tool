import { useState } from 'react'
import { Ban, Bot, FileText, Globe, PanelLeft, Store } from 'lucide-react'
import BusinessProfileSettingsPage from '@/pages/admin/settings/BusinessProfileSettingsPage'
import BrandingAppearancePage from '@/pages/admin/settings/BrandingAppearancePage'
import SidebarCustomizationPage from '@/pages/admin/settings/SidebarCustomizationPage'
import PortalBrandingPage from '@/pages/admin/settings/PortalBrandingPage'
import TicketRaisingPoliciesPage from '@/pages/admin/settings/TicketRaisingPoliciesPage'
import TicketCancellationPoliciesPage from '@/pages/admin/settings/TicketCancellationPoliciesPage'
import { cn } from '@/utils/cn'

const TABS = [
  { key: 'profile', label: 'Business Profile & Tax', icon: Store },
  { key: 'branding', label: 'Branding & Appearance', icon: Bot },
  { key: 'sidebar', label: 'Sidebar Customization', icon: PanelLeft },
  { key: 'portal', label: 'Customer Portal Branding', icon: Globe },
  { key: 'raising', label: 'Ticket Raising Policies', icon: FileText },
  { key: 'cancellation', label: 'Ticket Cancellation Policies', icon: Ban },
]

export default function BusinessSettingsPage() {
  const [activeTab, setActiveTab] = useState('profile')

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 pb-3">
        {TABS.map((tab) => {
          const Icon = tab.icon
          const active = activeTab === tab.key
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveTab(tab.key)}
              className={cn(
                'inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold border transition-colors cursor-pointer',
                active
                  ? 'bg-brand-600 text-white border-brand-600 shadow-sm'
                  : 'bg-white text-slate-600 border-slate-200 hover:border-brand-300 hover:text-slate-900'
              )}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{tab.label}</span>
            </button>
          )
        })}
      </div>

      {activeTab === 'profile' && <BusinessProfileSettingsPage />}
      {activeTab === 'branding' && <BrandingAppearancePage />}
      {activeTab === 'sidebar' && <SidebarCustomizationPage />}
      {activeTab === 'portal' && <PortalBrandingPage />}
      {activeTab === 'raising' && <TicketRaisingPoliciesPage />}
      {activeTab === 'cancellation' && <TicketCancellationPoliciesPage />}
    </div>
  )
}
