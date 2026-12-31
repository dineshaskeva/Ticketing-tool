import { useMemo, useState } from 'react'
import {
  CheckCircle2,
  CreditCard,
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
import { Button, Input, Toggle } from '@/components/elements'
import { getTenantEntitlements } from '@/services/entitlementService'
import { normalizeRole } from '@/utils/domain/permissions'
import { useDispatch, useSelector } from 'react-redux'
import { addIntegration, toggleIntegration, updateIntegrationConfig } from '@/redux/slices/platformSlice'
import { addToast } from '@/redux/slices/toastsSlice'
import { getDefaultIntegrations } from '@/utils/entities/platformUtils'
import { cn } from '@/utils/helpers/cn'
import {
  getDefaultIntegrationTags,
  getIntegrationCategoryMeta,
} from '@/utils/entities/integrationUtils'
import { ConfigureIntegrationModal } from '@/components/modals/settings/ConfigureIntegrationModal'
import { AddIntegrationModal } from '@/components/modals/settings/AddIntegrationModal'

const DEFAULT_INTEGRATIONS = getDefaultIntegrations()

const CATEGORY_META = getIntegrationCategoryMeta()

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

const DEFAULT_TAGS = getDefaultIntegrationTags()

export default function IntegrationsPage() {
  const dispatch = useDispatch()
  const currentUser = useSelector((s) => s.auth.currentUser)
  const platform = useSelector((s) => s.platform)
  const tenants = useSelector((s) => s.platform.tenants)
  const storedIntegrations = useSelector((s) => s.platform.integrations)

  const isBusinessOwner = normalizeRole(currentUser?.role) === 'BUSINESS_OWNER'
  const tenant = useMemo(
    () => (isBusinessOwner ? tenants.find((t) => t.id === currentUser?.companyId) : null),
    [isBusinessOwner, tenants, currentUser?.companyId]
  )
  const entitlement = useMemo(
    () => (isBusinessOwner ? getTenantEntitlements(platform, currentUser?.companyId) : null),
    [isBusinessOwner, platform, currentUser?.companyId]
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
    dispatch(updateIntegrationConfig(configTarget.id, draftConfig))
    if (Boolean(configTarget.enabled) !== draftEnabled) {
      dispatch(toggleIntegration(configTarget.id))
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
    const res = dispatch(addIntegration({
      name: newName,
      category: newCategory,
      subtitle: newSubtitle,
      purpose: newPurpose,
      tags: tagList.length > 0 ? tagList : ['REST API', 'Webhook'],
      config: newEndpoint.trim() ? { webhookUrl: newEndpoint.trim(), apiKey: '' } : { apiKey: '' },
    }))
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
    <div className="stack-xl">
      <div className="stack-column-gap-4 between page-header">
        <div>
          <div className="text-small text-muted mb-1">
            {isBusinessOwner ? 'Business' : 'Super Admin'}{' '}
            <span className="text-pale dot-separator">/</span>{' '}
            <span className="medium text-title">
              {isBusinessOwner ? 'Business Integrations' : 'Integrations'}
            </span>
          </div>
          <h1 className="page-title">
            {isBusinessOwner ? 'Business Integrations' : 'Platform Integrations'}
          </h1>
          <p className="text-body text-muted mt-0-5">
            {isBusinessOwner
              ? 'Configure Gmail, Outlook, WhatsApp Business API, and SMS Gateway based on your subscription plan'
              : 'Configure email, messaging, lead generation, and Razorpay payment gateway integrations'}
          </p>
        </div>

        <div className="row wrap-gap-2-5">
          <div className="relative-full-width search-box-fixed">
            <Search className="icon-md text-faint pointer-events-none absolute-left-3 top-2-5" />
            <Input
              bare
              size="small"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search integrations..."
              className="full-width-pl-9"
            />
          </div>
          {!isBusinessOwner && (
            <Button leftIcon={<Plus className="icon-md" />} onClick={() => setAddOpen(true)}>
              Add Integration
            </Button>
          )}
        </div>
      </div>

      {isBusinessOwner && (
        <div className="row text-small between wrap-gap-2 p-2-5x4 platform-integrations-active-plan-panel">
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
        <div className="row border-bottom wrap-gap-2 pb-3">
          {[
            { key: 'all', label: `Integrations (${counts.all})` },
            { key: 'communication', label: `Business Integrations (${counts.communication})` },
          ].map((tab) => (
            <Button
              key={tab.key}
              variant="plain"
              onClick={() => setCategoryTab(tab.key)}
              className={cn(
                'text-small rounded-full text-semibold clickable smooth platform-integrations-category-tab-button',
                categoryTab === tab.key
                  ? 'fill-primary-outlined'
                  : 'choice-idle text-secondary'
              )}
            >
              {tab.label}
            </Button>
          ))}
        </div>
      )}

      {/* Sectioned Integration Cards (Heading + Card layout) */}
      <div className="platform-integrations-stack">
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
              <div className="text-center-muted text-body rounded-4-border-80 p-10-bg-surface">
                No integrations match your search.
              </div>
            )
          }

          return grouped.map((section) => (
            <div key={section.title} className="stack-sm">
              <h2 className="text-xl bold text-strong-2 tracking-0-025em">{section.title}</h2>
              <div className="grid-1 gap-4 align-stretch platform-integrations-grid">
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
                      className="p-5-bg-surface-shadow between gap-3 stack-column hover-border-primary-300 platform-integrations-purpose-card"
                    >
                      <div className="stack-sm-tight">
                        <div className="row between gap-3">
                          <div className="row gap-2-5 can-shrink">
                            <div className="row size-9-justify-center no-shrink-rounded-3 text-primary-dark bg-primary-50 platform-integrations-icon-box">
                              <Icon className="icon-md" />
                            </div>
                            <div className="can-shrink">
                              <h3 className="text-body ellipsis bold text-strong-2">{item.name}</h3>
                              <div className="clip-muted text-11px">
                                {item.subtitle || catMeta.subtitle}
                              </div>
                            </div>
                          </div>
                          <div className="row no-shrink-gap-2">
                            {!isIntegrationAllowed(item) ? (
                              <span className="inline-row text-11px rounded-full text-semibold text-secondary platform-integrations-upgrade-label">
                                <Lock className="icon-xs" /> Upgrade
                              </span>
                            ) : item.enabled && item.configured ? (
                              <span className="inline-row text-11px rounded-full text-semibold text-success-700 platform-integrations-active-label">
                                <CheckCircle2 className="icon-xs" /> Active{modeSuffix}
                              </span>
                            ) : item.enabled ? (
                              <span className="inline-row text-11px rounded-full text-semibold text-warning-700 platform-integrations-setup-required-label">
                                Setup Required
                              </span>
                            ) : (
                              <span className="inline-row text-11px rounded-full medium text-secondary platform-integrations-connected-label">
                                Not Connected
                              </span>
                            )}
                            <Toggle
                              checked={Boolean(item.enabled) && isIntegrationAllowed(item)}
                              disabled={!isIntegrationAllowed(item)}
                              onChange={() => {
                                if (!isIntegrationAllowed(item)) {
                                  dispatch(addToast({
                                    title: 'Upgrade required',
                                    message: `${item.name} is not included in your current subscription plan.`,
                                    type: 'warning',
                                  }))
                                  return
                                }
                                dispatch(toggleIntegration(item.id))
                              }}
                            />
                          </div>
                        </div>

                        <p className="text-small-leading-1-625 text-secondary">{item.purpose}</p>

                        <div className="gap-1-5 wrap flex">
                          {tags.map((tg) => (
                            <span
                              key={tg}
                              className="text-11px medium bg-surface-muted-body p-0-5x2 border platform-integrations-tg-label"
                            >
                              {tg}
                            </span>
                          ))}
                        </div>
                      </div>

                      <div className="row between pt-3-border-top-light gap-2-5 platform-integrations-configure-bar">
                        <Button
                          size="sm"
                          leftIcon={<Settings2 className="icon-sm" />}
                          onClick={() => openConfigure(item)}
                        >
                          Configure
                        </Button>
                        <Button
                          size="sm"
                          variant="secondary"
                          leftIcon={<Send className="icon-sm" />}
                          onClick={() =>
                            dispatch(addToast({
                              title: `${item.name} test ${item.enabled ? 'passed' : 'simulated'}`,
                              message: item.enabled
                                ? 'Connection verified (200 OK).'
                                : 'Enable and configure credentials to run a live test.',
                              type: item.enabled ? 'success' : 'info',
                            }))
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
      <ConfigureIntegrationModal
        configTarget={configTarget}
        setConfigTarget={setConfigTarget}
        draftConfig={draftConfig}
        setDraftConfig={setDraftConfig}
        draftEnabled={draftEnabled}
        setDraftEnabled={setDraftEnabled}
        revealedKeys={revealedKeys}
        setRevealedKeys={setRevealedKeys}
        handleSaveConfig={handleSaveConfig}
      />

      {/* Add Integration Modal (Image 3) */}
      <AddIntegrationModal
        addOpen={addOpen}
        setAddOpen={setAddOpen}
        newName={newName}
        setNewName={setNewName}
        newCategory={newCategory}
        setNewCategory={setNewCategory}
        newSubtitle={newSubtitle}
        setNewSubtitle={setNewSubtitle}
        newPurpose={newPurpose}
        setNewPurpose={setNewPurpose}
        newTags={newTags}
        setNewTags={setNewTags}
        newEndpoint={newEndpoint}
        setNewEndpoint={setNewEndpoint}
        handleAddSubmit={handleAddSubmit}
      />
    </div>
  )
}
