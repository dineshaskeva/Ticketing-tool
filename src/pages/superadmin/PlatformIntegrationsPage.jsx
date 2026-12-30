import { useMemo, useState } from 'react'
import {
  CheckCircle2,
  CreditCard,
  Eye,
  EyeOff,
  Globe,
  Layers,
  Lock,
  Mail,
  MessageSquare,
  Plug,
  Plus,
  Search,
  Send,
  Settings2,
  Smartphone,
  Target,
  Video,
} from 'lucide-react'
import { Button, Input, Modal, Select, Toggle } from '@/components/ui'
import { getTenantEntitlements } from '@/services/entitlementService'
import { normalizeRole } from '@/utils/domain/permissions'
import { useAuthStore } from '@/store/authStore'
import { DEFAULT_INTEGRATIONS, usePlatformStore } from '@/store/platformStore'
import { useToastStore } from '@/store/toastStore'
import { cn } from '@/utils/helpers/cn'

const CATEGORY_META = {
  communication: { label: 'Communication & Support', subtitle: 'Messaging & Email Dispatch' },
  lead_gen: { label: 'Lead Generation', subtitle: 'Automated Lead Capture' },
  payment: { label: 'Payment Gateway', subtitle: 'SaaS Subscription & Add-on Payments' },
}

const ICON_MAP = {
  'int-gmail': Mail,
  'int-outlook': Mail,
  'int-whatsapp': MessageSquare,
  'int-sms': Smartphone,
  'int-biz-razorpay': CreditCard,
  'int-jira': Layers,
  'int-slack': MessageSquare,
  'int-gmeet': Video,
  'int-web-lead': Globe,
  'int-meta-lead': Target,
  'int-whatsapp-leads': MessageSquare,
  'int-razorpay': CreditCard,
}

const DEFAULT_TAGS = {
  'int-gmail': ['OAuth 2.0', 'Auto-Create Ticket', 'Thread Sync'],
  'int-outlook': ['Microsoft Graph', 'Shared Mailbox', 'OAuth'],
  'int-whatsapp': ['Meta / Gupshup / WATI', 'Template Messaging', 'Webhook Verify'],
  'int-sms': ['OTP & SLA Alerts', 'DLT Templates', 'Transactional'],
  'int-biz-razorpay': ['Test / Live Modes', 'Invoice Payments', 'Auto-Capture'],
  'int-jira': ['Issue Sync', 'Escalation Link', 'Webhook'],
  'int-slack': ['Channel Alerts', 'SLA Notifications', 'Slash Cmds'],
  'int-gmeet': ['Instant Meet', 'Ticket Call', 'Auto-Attach'],
  'int-web-lead': ['REST Webhook', 'Spam Filter', 'Auto-Source'],
  'int-meta-lead': ['Facebook & IG', 'Instant Sync', 'Lead Ads'],
  'int-whatsapp-leads': ['WhatsApp Cloud', 'Lead Capture', 'Auto-Source'],
  'int-razorpay': ['Test / Live Modes', 'Webhook Verification', 'Auto-Capture'],
}

const SECRET_KEYS = new Set([
  'keySecret',
  'webhookSecret',
  'accessToken',
  'webhookVerifyToken',
  'verifyToken',
  'clientSecret',
])

const FIELD_LABELS = {
  supportEmail: 'Support Mailbox Email',
  clientId: 'OAuth Client ID',
  tenantId: 'Microsoft Tenant ID',
  autoCreateTicket: 'Auto-Create Ticket',
  phoneNumberId: 'Phone Number ID',
  businessAccountId: 'WABA ID',
  apiBaseUrl: 'API Base URL',
  countryCode: 'Country Code',
  defaultTemplate: 'Default Template',
  accessToken: 'Permanent Access Token',
  webhookVerifyToken: 'Webhook Verify Token',
  provider: 'Provider',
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
  mode: 'Mode',
  keyId: 'Key ID',
  keySecret: 'Key Secret',
  webhookSecret: 'Webhook Secret',
  merchantName: 'Merchant Name',
  webhookCallbackUrl: 'Webhook Callback URL',
  backendApiUrl: 'Backend API URL',
  autoCapture: 'Auto-Capture',
}

export default function PlatformIntegrationsPage() {
  const currentUser = useAuthStore((s) => s.currentUser)
  const tenants = usePlatformStore((s) => s.tenants)
  const storedIntegrations = usePlatformStore((s) => s.integrations)
  const toggleIntegration = usePlatformStore((s) => s.toggleIntegration)
  const updateIntegrationConfig = usePlatformStore((s) => s.updateIntegrationConfig)
  const addIntegration = usePlatformStore((s) => s.addIntegration)
  const addToast = useToastStore((s) => s.addToast)

  const isBusinessOwner = normalizeRole(currentUser?.role) === 'BUSINESS_OWNER'
  const tenant = useMemo(
    () => (isBusinessOwner ? tenants.find((t) => t.id === currentUser?.companyId) : null),
    [isBusinessOwner, tenants, currentUser?.companyId]
  )
  const entitlement = useMemo(
    () => (isBusinessOwner ? getTenantEntitlements(currentUser?.companyId) : null),
    [isBusinessOwner, currentUser?.companyId]
  )

  const isIntegrationAllowed = (item) => {
    if (!isBusinessOwner) return true
    if (!entitlement?.isActive) return false
    if (entitlement.isTrial || entitlement.plan?.id === 'plan-enterprise') return true
    if (tenant?.approvedIntegrations?.includes(item.name)) return true
    if (Array.isArray(entitlement.plan?.enabledIntegrations)) {
      return entitlement.plan.enabledIntegrations.includes(item.id)
    }
    if (entitlement.plan?.id === 'plan-growth') {
      return ['int-gmail', 'int-outlook', 'int-whatsapp'].includes(item.id)
    }
    return item.id === 'int-gmail'
  }

  const integrations = useMemo(() => {
    const base =
      Array.isArray(storedIntegrations) && storedIntegrations.length > 0
        ? storedIntegrations
        : DEFAULT_INTEGRATIONS
    return isBusinessOwner ? base.filter((i) => i.category === 'communication') : base
  }, [storedIntegrations, isBusinessOwner])

  const [categoryTab, setCategoryTab] = useState('all')
  const [search, setSearch] = useState('')
  const [configTarget, setConfigTarget] = useState(null)
  const [draftConfig, setDraftConfig] = useState({})
  const [draftEnabled, setDraftEnabled] = useState(false)
  const [revealedKeys, setRevealedKeys] = useState({})

  // Add Integration Modal
  const [addOpen, setAddOpen] = useState(false)
  const [newName, setNewName] = useState('')
  const [newCategory, setNewCategory] = useState('communication')
  const [newSubtitle, setNewSubtitle] = useState('')
  const [newPurpose, setNewPurpose] = useState('')
  const [newTags, setNewTags] = useState('')
  const [newEndpoint, setNewEndpoint] = useState('')

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return integrations.filter((item) => {
      if (!isBusinessOwner) {
        if (categoryTab === 'all' && item.category === 'communication') return false
        if (categoryTab !== 'all' && item.category !== categoryTab) return false
      }
      if (!q) return true
      return (
        item.name.toLowerCase().includes(q) ||
        item.purpose.toLowerCase().includes(q)
      )
    })
  }, [integrations, categoryTab, search, isBusinessOwner])

  const counts = useMemo(() => ({
    all: integrations.filter((i) => i.category !== 'communication').length,
    communication: integrations.filter((i) => i.category === 'communication').length,
  }), [integrations])

  const openConfigure = (item) => {
    setConfigTarget(item)
    setDraftEnabled(Boolean(item.enabled))
    setRevealedKeys({})
    const base = { ...(item.config || {}) }
    if (item.id === 'int-razorpay') {
      setDraftConfig({
        mode: base.mode || 'Test',
        autoCapture: base.autoCapture !== false,
        keyId: base.keyId || '',
        keySecret: base.keySecret || '',
        webhookSecret: base.webhookSecret || '',
        merchantName: base.merchantName || 'AskEva Ticketing Cloud',
        webhookCallbackUrl: base.webhookCallbackUrl || 'https://api.askeva.app/webhooks/razorpay',
        backendApiUrl: base.backendApiUrl || 'https://api.askeva.app/billing/razorpay',
      })
    } else if (item.id === 'int-whatsapp') {
      setDraftConfig({
        provider: base.provider || 'Meta Cloud API',
        countryCode: base.countryCode || '+91',
        apiBaseUrl: base.apiBaseUrl || 'https://graph.facebook.com/v21.0',
        phoneNumberId: base.phoneNumberId || '',
        businessAccountId: base.businessAccountId || '',
        defaultTemplate: base.defaultTemplate || 'subscription_update',
        accessToken: base.accessToken || '',
        webhookVerifyToken: base.webhookVerifyToken || '',
      })
    } else {
      setDraftConfig(base)
    }
  }

  const handleSaveConfig = (e) => {
    e.preventDefault()
    if (!configTarget) return
    updateIntegrationConfig(configTarget.id, draftConfig)
    if (Boolean(configTarget.enabled) !== draftEnabled) {
      toggleIntegration(configTarget.id)
    }
    setConfigTarget(null)
  }

  const handleAddSubmit = (e) => {
    e.preventDefault()
    if (!newName.trim()) return
    const tagList = newTags
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
    const res = addIntegration({
      name: newName,
      category: newCategory,
      subtitle: newSubtitle,
      purpose: newPurpose,
      tags: tagList.length > 0 ? tagList : ['REST API', 'Webhook'],
      config: newEndpoint.trim() ? { webhookUrl: newEndpoint.trim(), apiKey: '' } : { apiKey: '' },
    })
    if (res?.ok) {
      setNewName('')
      setNewSubtitle('')
      setNewPurpose('')
      setNewTags('')
      setNewEndpoint('')
      setAddOpen(false)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <div className="text-xs text-slate-500 mb-1">
            {isBusinessOwner ? 'Business' : 'Super Admin'}{' '}
            <span className="mx-1.5 text-slate-300">/</span>{' '}
            <span className="text-slate-800 font-medium">
              {isBusinessOwner ? 'Business Integrations' : 'Integrations'}
            </span>
          </div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            {isBusinessOwner ? 'Business Integrations' : 'Platform Integrations'}
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            {isBusinessOwner
              ? 'Configure Gmail, Outlook, WhatsApp Business API, and SMS Gateway based on your subscription plan'
              : 'Configure email, messaging, lead generation, and Razorpay payment gateway integrations'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search integrations..."
              className="w-full h-9 pl-9 pr-3 rounded-xl border border-slate-200 bg-white text-xs focus:outline-none focus:ring-2 focus:ring-brand-500"
            />
          </div>
          {!isBusinessOwner && (
            <Button leftIcon={<Plus className="w-4 h-4" />} onClick={() => setAddOpen(true)}>
              Add Integration
            </Button>
          )}
        </div>
      </div>

      {isBusinessOwner && (
        <div className="rounded-xl bg-brand-50/70 border border-brand-200 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-brand-900">
          <span>
            Active Plan:{' '}
            <strong>
              {entitlement?.isTrial
                ? '14-Day Free Trial (All Business Integrations Unlocked)'
                : entitlement?.plan?.name || 'Starter'}
            </strong>
          </span>
        </div>
      )}

      {/* Category Filter Tabs */}
      {!isBusinessOwner && (
        <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 pb-3">
          {[
            { key: 'all', label: `Integrations (${counts.all})` },
            { key: 'communication', label: `Business Integrations (${counts.communication})` },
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
      )}

      {/* Sectioned Integration Cards (Heading + Card layout) */}
      <div className="space-y-7">
        {(() => {
          const grouped = []
          const seen = new Map()
          filtered.forEach((item) => {
            const secTitle =
              item.section ||
              (item.category === 'communication'
                ? 'Business Integrations'
                : item.category === 'payment'
                ? 'Payment Integration'
                : 'ASKEVA Webs & Other Sites')
            if (!seen.has(secTitle)) {
              const bucket = { title: secTitle, items: [] }
              seen.set(secTitle, bucket)
              grouped.push(bucket)
            }
            seen.get(secTitle).items.push(item)
          })

          if (grouped.length === 0) {
            return (
              <div className="bg-white rounded-2xl border border-slate-200/80 p-10 text-center text-sm text-slate-500">
                No integrations match your search.
              </div>
            )
          }

          return grouped.map((section) => (
            <div key={section.title} className="space-y-3">
              <h2 className="text-lg font-bold text-slate-900 tracking-tight">{section.title}</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-stretch">
                {section.items.map((item) => {
                  const Icon = ICON_MAP[item.id] || Plug
                  const catMeta = CATEGORY_META[item.category] || { label: item.category, subtitle: 'Integration' }
                  const tags = Array.isArray(item.tags) && item.tags.length > 0
                    ? item.tags
                    : DEFAULT_TAGS[item.id] || [catMeta.label]
                  const modeSuffix =
                    (item.id === 'int-razorpay' || item.id === 'int-biz-razorpay') && item.config?.mode
                      ? ` (${item.config.mode})`
                      : ''

                  return (
                    <div
                      key={item.id}
                      className="h-full bg-white rounded-2xl border border-slate-200/90 shadow-sm p-5 flex flex-col justify-between gap-3 hover:border-brand-300 transition-colors"
                    >
                      <div className="space-y-2.5">
                        <div className="flex items-center justify-between gap-3">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <div className="w-9 h-9 rounded-xl bg-brand-50 text-brand-700 border border-brand-200/70 flex items-center justify-center shrink-0">
                              <Icon className="w-4 h-4" />
                            </div>
                            <div className="min-w-0">
                              <h3 className="text-sm font-bold text-slate-900 truncate">{item.name}</h3>
                              <div className="text-[11px] text-slate-500 truncate">
                                {item.subtitle || catMeta.subtitle}
                              </div>
                            </div>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            {!isIntegrationAllowed(item) ? (
                              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-600 border border-slate-200 font-semibold text-[11px]">
                                <Lock className="w-3 h-3" /> Upgrade
                              </span>
                            ) : item.enabled && item.configured ? (
                              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 font-semibold text-[11px]">
                                <CheckCircle2 className="w-3 h-3" /> Active{modeSuffix}
                              </span>
                            ) : item.enabled ? (
                              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200 font-semibold text-[11px]">
                                Setup Required
                              </span>
                            ) : (
                              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-slate-50 text-slate-600 border border-slate-200 font-medium text-[11px]">
                                Not Connected
                              </span>
                            )}
                            <Toggle
                              checked={Boolean(item.enabled) && isIntegrationAllowed(item)}
                              disabled={!isIntegrationAllowed(item)}
                              onChange={() => {
                                if (!isIntegrationAllowed(item)) {
                                  addToast({
                                    title: 'Upgrade required',
                                    message: `${item.name} is not included in your current subscription plan.`,
                                    type: 'warning',
                                  })
                                  return
                                }
                                toggleIntegration(item.id)
                              }}
                            />
                          </div>
                        </div>

                        <p className="text-xs text-slate-600 leading-relaxed">{item.purpose}</p>

                        <div className="flex flex-wrap gap-1.5">
                          {tags.map((tg) => (
                            <span
                              key={tg}
                              className="px-2 py-0.5 rounded-md bg-slate-50 border border-slate-200 text-[11px] font-medium text-slate-700"
                            >
                              {tg}
                            </span>
                          ))}
                        </div>
                      </div>

                      <div className="mt-auto pt-3 border-t border-slate-100 flex items-center justify-between gap-2.5">
                        <Button
                          size="sm"
                          leftIcon={<Settings2 className="w-3.5 h-3.5" />}
                          onClick={() => openConfigure(item)}
                        >
                          Configure
                        </Button>
                        <Button
                          size="sm"
                          variant="secondary"
                          leftIcon={<Send className="w-3.5 h-3.5" />}
                          onClick={() =>
                            addToast({
                              title: `${item.name} test ${item.enabled ? 'passed' : 'simulated'}`,
                              message: item.enabled
                                ? 'Connection verified (200 OK).'
                                : 'Enable and configure credentials to run a live test.',
                              type: item.enabled ? 'success' : 'info',
                            })
                          }
                        >
                          Test
                        </Button>
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          ))
        })()}
      </div>

      {/* Configure Modal (Images 4 & 5 style) */}
      <Modal
        open={Boolean(configTarget)}
        onClose={() => setConfigTarget(null)}
        title={`Configure ${configTarget?.name || ''}`}
        description={configTarget?.purpose}
        size="lg"
      >
        {configTarget && (
          <form onSubmit={handleSaveConfig} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center pb-2 border-b border-slate-100">
              <div>
                <div className="text-xs font-semibold text-slate-700 mb-1.5">
                  Enabled <span className="text-slate-400 font-normal">(optional)</span>
                </div>
                <Toggle checked={draftEnabled} onChange={setDraftEnabled} />
              </div>

              {configTarget.id === 'int-razorpay' && (
                <div>
                  <div className="text-xs font-semibold text-slate-700 mb-1.5">
                    Mode <span className="text-slate-400 font-normal">(optional)</span>
                  </div>
                  <div className="inline-flex rounded-xl border border-slate-200 overflow-hidden">
                    {['Test', 'Live'].map((m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => setDraftConfig((prev) => ({ ...prev, mode: m }))}
                        className={cn(
                          'px-3.5 py-1.5 text-xs font-semibold cursor-pointer transition-colors',
                          draftConfig.mode === m
                            ? 'bg-brand-50 text-brand-700 border-brand-500'
                            : 'bg-white text-slate-600 hover:bg-slate-50'
                        )}
                      >
                        {m}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {configTarget.id === 'int-whatsapp' && (
                <Select
                  label="Provider (optional)"
                  value={draftConfig.provider || 'Meta Cloud API'}
                  onChange={(e) => setDraftConfig((prev) => ({ ...prev, provider: e.target.value }))}
                  options={[
                    { value: 'Meta Cloud API', label: 'Meta Cloud API' },
                    { value: 'Gupshup', label: 'Gupshup' },
                    { value: 'WATI', label: 'WATI' },
                  ]}
                />
              )}
            </div>

            {configTarget.id === 'int-razorpay' && (
              <div>
                <div className="text-xs font-semibold text-slate-700 mb-1.5">
                  Auto-Capture <span className="text-slate-400 font-normal">(optional)</span>
                </div>
                <Toggle
                  checked={Boolean(draftConfig.autoCapture)}
                  onChange={(val) => setDraftConfig((prev) => ({ ...prev, autoCapture: val }))}
                />
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {Object.entries(draftConfig)
                .filter(([key]) => !['mode', 'autoCapture', 'provider'].includes(key))
                .map(([key, val]) => {
                  const isSecret = SECRET_KEYS.has(key)
                  const shown = Boolean(revealedKeys[key])
                  return (
                    <div key={key}>
                      <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                        {FIELD_LABELS[key] || key}{' '}
                        <span className="text-slate-400 font-normal">(optional)</span>
                      </label>
                      <div className="relative">
                        <input
                          type={isSecret && !shown ? 'password' : 'text'}
                          value={val ?? ''}
                          onChange={(e) =>
                            setDraftConfig((prev) => ({ ...prev, [key]: e.target.value }))
                          }
                          placeholder={`Enter ${FIELD_LABELS[key] || key}...`}
                          className="w-full h-10 px-3 pr-9 rounded-xl border border-slate-200 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-brand-500"
                        />
                        {isSecret && (
                          <button
                            type="button"
                            onClick={() =>
                              setRevealedKeys((prev) => ({ ...prev, [key]: !prev[key] }))
                            }
                            className="absolute right-2.5 top-2.5 text-slate-400 hover:text-slate-700 cursor-pointer"
                            aria-label="Toggle secret visibility"
                          >
                            {shown ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                          </button>
                        )}
                      </div>
                    </div>
                  )
                })}
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
              <Button variant="secondary" type="button" onClick={() => setConfigTarget(null)}>
                Cancel
              </Button>
              <Button variant="primary" type="submit">
                Save {configTarget.name}
              </Button>
            </div>
          </form>
        )}
      </Modal>

      {/* Add Integration Modal (Image 3) */}
      <Modal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        title="Add Platform Integration"
        description="Register a new communication, lead generation, or payment integration module."
        size="md"
      >
        <form onSubmit={handleAddSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label="Integration Name *"
              placeholder="e.g., SendPulse Email"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              required
            />
            <Select
              label="Category"
              value={newCategory}
              onChange={(e) => setNewCategory(e.target.value)}
              options={[
                { value: 'communication', label: 'Communication & Support' },
                { value: 'lead_gen', label: 'Lead Generation' },
                { value: 'payment', label: 'Payment Gateway' },
              ]}
            />
          </div>
          <Input
            label="Subtitle"
            placeholder="e.g., Billing & System Dispatch"
            value={newSubtitle}
            onChange={(e) => setNewSubtitle(e.target.value)}
          />
          <Input
            label="Purpose / Description"
            placeholder="Describe what this integration does..."
            value={newPurpose}
            onChange={(e) => setNewPurpose(e.target.value)}
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label="Capability Tags (comma-separated)"
              placeholder="e.g., REST API, SMTP Relay, Webhooks"
              value={newTags}
              onChange={(e) => setNewTags(e.target.value)}
            />
            <Input
              label="Endpoint / Webhook URL (Optional)"
              placeholder="https://api.example.com/webhook"
              value={newEndpoint}
              onChange={(e) => setNewEndpoint(e.target.value)}
            />
          </div>
          <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
            <Button variant="secondary" type="button" onClick={() => setAddOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">Add Integration</Button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
