import { useMemo, useState } from 'react'
import {
  CheckCircle2,
  CreditCard,
  FileSpreadsheet,
  Globe,
  Mail,
  MessageSquare,
  Plug,
  Search,
  Settings2,
  Smartphone,
  Target,
} from 'lucide-react'
import { Badge, Button, Input, Modal, Toggle } from '@/components/ui'
import { DEFAULT_INTEGRATIONS, usePlatformStore } from '@/store/platformStore'
import { cn } from '@/utils/cn'

const CATEGORY_META = {
  communication: { label: 'Communication & Support', tone: 'sky' },
  lead_gen: { label: 'Lead Generation', tone: 'brand' },
  payment: { label: 'Payment Gateway', tone: 'amber' },
}

const ICON_MAP = {
  'int-gmail': Mail,
  'int-outlook': Mail,
  'int-whatsapp': MessageSquare,
  'int-sms': Smartphone,
  'int-web-lead': Globe,
  'int-meta-lead': Target,
  'int-linkedin-lead': Target,
  'int-google-forms': Globe,
  'int-csv-import': FileSpreadsheet,
  'int-razorpay': CreditCard,
}

const FIELD_LABELS = {
  supportEmail: 'Support Mailbox Email',
  clientId: 'OAuth Client ID',
  tenantId: 'Microsoft Tenant ID',
  autoCreateTicket: 'Auto-Create Ticket',
  phoneNumberId: 'WhatsApp Phone Number ID',
  businessAccountId: 'WhatsApp Business Account ID',
  webhookVerifyToken: 'Webhook Verify Token',
  provider: 'SMS Gateway Provider',
  senderId: 'Sender ID',
  route: 'SMS Route',
  webhookUrl: 'Webhook Endpoint URL',
  defaultSource: 'Default Lead Source',
  pageId: 'Meta Page ID',
  adAccountId: 'Ad Account ID',
  verifyToken: 'Verify Token',
  organizationUrn: 'LinkedIn Organization URN',
  formId: 'Form ID',
  sheetSyncEmail: 'Google Sync Account Email',
  duplicateHandling: 'Duplicate Handling Rule',
  defaultStatus: 'Default Lead Status',
  mode: 'Environment Mode (Test / Live)',
  keyId: 'Razorpay Key ID',
  webhookSecret: 'Razorpay Webhook Secret',
}

export default function PlatformIntegrationsPage() {
  const storedIntegrations = usePlatformStore((s) => s.integrations)
  const toggleIntegration = usePlatformStore((s) => s.toggleIntegration)
  const updateIntegrationConfig = usePlatformStore((s) => s.updateIntegrationConfig)

  const integrations = useMemo(
    () => (Array.isArray(storedIntegrations) && storedIntegrations.length > 0 ? storedIntegrations : DEFAULT_INTEGRATIONS),
    [storedIntegrations]
  )

  const [categoryTab, setCategoryTab] = useState('all')
  const [search, setSearch] = useState('')
  const [configTarget, setConfigTarget] = useState(null)
  const [draftConfig, setDraftConfig] = useState({})

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return integrations.filter((item) => {
      if (categoryTab !== 'all' && item.category !== categoryTab) return false
      if (!q) return true
      return (
        item.name.toLowerCase().includes(q) ||
        item.purpose.toLowerCase().includes(q)
      )
    })
  }, [integrations, categoryTab, search])

  const counts = useMemo(() => ({
    all: integrations.length,
    communication: integrations.filter((i) => i.category === 'communication').length,
    lead_gen: integrations.filter((i) => i.category === 'lead_gen').length,
    payment: integrations.filter((i) => i.category === 'payment').length,
  }), [integrations])

  const openConfigure = (item) => {
    setConfigTarget(item)
    setDraftConfig({ ...(item.config || {}) })
  }

  const handleSaveConfig = (e) => {
    e.preventDefault()
    if (!configTarget) return
    updateIntegrationConfig(configTarget.id, draftConfig)
    setConfigTarget(null)
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <div className="text-xs text-slate-500 mb-1">
            Super Admin <span className="mx-1.5 text-slate-300">/</span>{' '}
            <span className="text-slate-800 font-medium">Integrations</span>
          </div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            Platform Integrations
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Configure email, messaging, lead generation, and Razorpay payment gateway integrations
          </p>
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search integrations..."
            className="w-full h-9 pl-9 pr-3 rounded-xl border border-slate-200 bg-white text-xs focus:outline-none focus:ring-2 focus:ring-brand-500"
          />
        </div>
      </div>

      {/* Category Filter Tabs */}
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 pb-3">
        {[
          { key: 'all', label: `All Integrations (${counts.all})` },
          { key: 'communication', label: `Communication & Support (${counts.communication})` },
          { key: 'lead_gen', label: `Lead Generation (${counts.lead_gen})` },
          { key: 'payment', label: `Payment Gateway (${counts.payment})` },
        ].map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setCategoryTab(tab.key)}
            className={cn(
              'px-3.5 py-1.5 rounded-full text-xs font-semibold border transition-colors cursor-pointer',
              categoryTab === tab.key
                ? 'bg-brand-600 text-white border-brand-600'
                : 'bg-white text-slate-600 border-slate-200 hover:border-brand-300'
            )}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Integration Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {filtered.map((item) => {
          const Icon = ICON_MAP[item.id] || Plug
          const catMeta = CATEGORY_META[item.category] || { label: item.category, tone: 'slate' }
          return (
            <div
              key={item.id}
              className="bg-white rounded-2xl border border-slate-200/90 shadow-sm p-5 flex flex-col justify-between gap-4 hover:border-brand-300 transition-colors"
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-brand-50 text-brand-700 border border-brand-200/70 flex items-center justify-center shrink-0">
                      <Icon className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="text-sm font-bold text-slate-900">{item.name}</h3>
                      <Badge tone={catMeta.tone} className="mt-1">
                        {catMeta.label}
                      </Badge>
                    </div>
                  </div>
                  <Toggle
                    checked={Boolean(item.enabled)}
                    onChange={() => toggleIntegration(item.id)}
                  />
                </div>

                <p className="text-xs text-slate-600 leading-relaxed">{item.purpose}</p>
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                {item.enabled && item.configured ? (
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Connected
                  </span>
                ) : item.enabled ? (
                  <span className="text-xs font-semibold text-amber-600">Setup Required</span>
                ) : (
                  <span className="text-xs font-medium text-slate-400">Disabled</span>
                )}

                <Button
                  size="sm"
                  variant="secondary"
                  leftIcon={<Settings2 className="w-3.5 h-3.5" />}
                  onClick={() => openConfigure(item)}
                >
                  Configure
                </Button>
              </div>
            </div>
          )
        })}
      </div>

      {/* Configure Modal */}
      <Modal
        open={Boolean(configTarget)}
        onClose={() => setConfigTarget(null)}
        title={`Configure ${configTarget?.name || ''}`}
        description={configTarget?.purpose}
        size="md"
      >
        {configTarget && (
          <form onSubmit={handleSaveConfig} className="space-y-4">
            {Object.entries(draftConfig).map(([key, val]) => (
              <Input
                key={key}
                label={FIELD_LABELS[key] || key}
                value={val ?? ''}
                onChange={(e) =>
                  setDraftConfig((prev) => ({ ...prev, [key]: e.target.value }))
                }
                placeholder={`Enter ${FIELD_LABELS[key] || key}...`}
              />
            ))}
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="secondary" type="button" onClick={() => setConfigTarget(null)}>
                Cancel
              </Button>
              <Button variant="primary" type="submit">
                Save Configuration
              </Button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  )
}
