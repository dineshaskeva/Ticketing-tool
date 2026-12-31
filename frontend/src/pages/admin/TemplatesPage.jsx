import { useMemo, useState } from 'react'
import { Mail, MessageCircle } from 'lucide-react'
import { Button } from '@/components/ui'
import { useAuthStore } from '@/store/authStore'
import { useToastStore } from '@/store/toastStore'
import {
  getTicketingPlaceholders,
  getTicketingTemplateCategories,
  interpolateTicketingTemplate,
} from '@/utils/entities/templateUtils'
import { cn } from '@/utils/helpers/cn'

const STORAGE_KEY = 'askeva-ticketing-templates-v1'

function loadSavedTemplates(companyId) {
  try {
    const raw = localStorage.getItem(`${STORAGE_KEY}-${companyId}`)
    return raw ? JSON.parse(raw) : {}
  } catch {
    return {}
  }
}

export default function TemplatesPage() {
  const currentUser = useAuthStore((s) => s.currentUser)
  const addToast = useToastStore((s) => s.addToast)
  const companyId = currentUser?.companyId || 'comp-abc'

  const categories = getTicketingTemplateCategories()
  const placeholders = getTicketingPlaceholders()

  const [savedMap, setSavedMap] = useState(() => loadSavedTemplates(companyId))
  const [activeCatKey, setActiveCatKey] = useState(categories[0].key)

  const activeCategory = useMemo(
    () => categories.find((c) => c.key === activeCatKey) || categories[0],
    [categories, activeCatKey]
  )

  const [activeSubKey, setActiveSubKey] = useState(categories[0].subTabs[0].key)

  const activeSub = useMemo(
    () =>
      activeCategory.subTabs.find((s) => s.key === activeSubKey) ||
      activeCategory.subTabs[0],
    [activeCategory, activeSubKey]
  )

  const templateId = `${activeCategory.key}.${activeSub.key}`
  const currentTemplate = savedMap[templateId] || {
    emailSubject: activeSub.emailSubject,
    emailBody: activeSub.emailBody,
    whatsappBody: activeSub.whatsappBody,
  }

  const [draft, setDraft] = useState(currentTemplate)

  const handleSelectCategory = (cat) => {
    setActiveCatKey(cat.key)
    const firstSub = cat.subTabs[0]
    setActiveSubKey(firstSub.key)
    const nextId = `${cat.key}.${firstSub.key}`
    setDraft(
      savedMap[nextId] || {
        emailSubject: firstSub.emailSubject,
        emailBody: firstSub.emailBody,
        whatsappBody: firstSub.whatsappBody,
      }
    )
  }

  const handleSelectSubTab = (sub) => {
    setActiveSubKey(sub.key)
    const nextId = `${activeCategory.key}.${sub.key}`
    setDraft(
      savedMap[nextId] || {
        emailSubject: sub.emailSubject,
        emailBody: sub.emailBody,
        whatsappBody: sub.whatsappBody,
      }
    )
  }

  const handleSave = () => {
    const next = {
      ...savedMap,
      [templateId]: draft,
    }
    setSavedMap(next)
    try {
      localStorage.setItem(`${STORAGE_KEY}-${companyId}`, JSON.stringify(next))
    } catch {
      // ignore
    }
    addToast({
      title: 'Template saved',
      message: `${activeCategory.label} — ${activeSub.label} updated.`,
      type: 'success',
    })
  }

  const handleRestoreDefault = () => {
    const next = { ...savedMap }
    delete next[templateId]
    setSavedMap(next)
    try {
      localStorage.setItem(`${STORAGE_KEY}-${companyId}`, JSON.stringify(next))
    } catch {
      // ignore
    }
    setDraft({
      emailSubject: activeSub.emailSubject,
      emailBody: activeSub.emailBody,
      whatsappBody: activeSub.whatsappBody,
    })
    addToast({
      title: 'Default restored',
      message: `${activeSub.label} reset to default template.`,
      type: 'info',
    })
  }

  const handleCopyPlaceholder = async (token) => {
    try {
      await navigator.clipboard.writeText(token)
      addToast({ title: 'Placeholder copied', message: `${token} copied to clipboard.`, type: 'info' })
    } catch {
      // ignore
    }
  }

  return (
    <div className="page-stack-compact">
      <div>
        <h1 className="page-title-small-bold">Templates</h1>
        <p className="text-small-muted-spaced">
          Email &amp; WhatsApp templates for ticketing notifications
        </p>
      </div>

      <div className="card-compact">
        <div className="wrap-bar">
          <h2 className="card-title">Email &amp; WhatsApp templates</h2>
          <span className="text-tiny-muted">
            Sent automatically when ticket events trigger with Email / WhatsApp enabled
          </span>
        </div>

        {/* Category Pills */}
        <div className="wrap-row">
          {categories.map((cat) => (
            <button
              key={cat.key}
              type="button"
              onClick={() => handleSelectCategory(cat)}
              className={cn(
                'templates-select-category-button',
                activeCategory.key === cat.key
                  ? 'templates-select-category-button-active'
                  : 'templates-select-category-button-inactive'
              )}
            >
              {cat.label}
            </button>
          ))}
        </div>

        {/* Sub-tab Pills */}
        <div className="templates-row">
          {activeCategory.subTabs.map((sub) => (
            <button
              key={sub.key}
              type="button"
              onClick={() => handleSelectSubTab(sub)}
              className={cn(
                'templates-select-sub-tab-button',
                activeSub.key === sub.key
                  ? 'templates-select-category-button-active'
                  : 'templates-select-sub-tab-button-inactive'
              )}
            >
              {sub.label}
            </button>
          ))}
        </div>

        {/* Main 2-column Editor + Preview Grid */}
        <div className="templates-mail-template-grid">
          {/* Left Column: Email & WhatsApp Editors */}
          <div className="templates-mail-template-stack">
            <div className="templates-mail-template-panel">
              <div className="templates-mail-template-row">
                <Mail className="templates-mail-icon" />
                <span>E-mail template</span>
              </div>

              <div className="stack-tight">
                <label className="templates-subject-field-label">
                  <span className="required-mark">*</span> Subject
                </label>
                <input
                  type="text"
                  value={draft.emailSubject}
                  onChange={(e) => setDraft((p) => ({ ...p, emailSubject: e.target.value }))}
                  className="templates-draft-input"
                />
              </div>

              <div className="stack-tight">
                <label className="templates-subject-field-label">
                  <span className="required-mark">*</span> Message
                </label>
                <textarea
                  rows={10}
                  value={draft.emailBody}
                  onChange={(e) => setDraft((p) => ({ ...p, emailBody: e.target.value }))}
                  className="templates-draft-textarea"
                />
              </div>
            </div>

            <div className="templates-mail-template-panel">
              <div className="templates-mail-template-row">
                <MessageCircle className="templates-message-circle-icon" />
                <span>WhatsApp template</span>
              </div>

              <div className="stack-tight">
                <label className="templates-subject-field-label">
                  <span className="required-mark">*</span> Message
                </label>
                <textarea
                  rows={6}
                  value={draft.whatsappBody}
                  onChange={(e) => setDraft((p) => ({ ...p, whatsappBody: e.target.value }))}
                  className="templates-draft-textarea"
                />
              </div>
              <p className="text-tiny-muted">
                WhatsApp opens with this message filled in; the sender presses Send.
              </p>
            </div>

            <div className="row-md">
              <Button onClick={handleSave}>Save template</Button>
              <Button variant="secondary" onClick={handleRestoreDefault}>
                Restore default
              </Button>
            </div>
          </div>

          {/* Right Column: Placeholders + Live Previews */}
          <div className="templates-placeholders-stack">
            <div className="stack-xs">
              <div className="templates-placeholders-text">Placeholders</div>
              <div className="chip-list-tight">
                {placeholders.map((token) => (
                  <button
                    key={token}
                    type="button"
                    onClick={() => handleCopyPlaceholder(token)}
                    title="Click to copy placeholder"
                    className="templates-copy-placeholder-button"
                  >
                    {token}
                  </button>
                ))}
              </div>
            </div>

            <div className="field-stack">
              <div className="templates-placeholders-text">E-mail preview</div>
              <div className="templates-subject-panel">
                <div className="text-semibold-strong">
                  SUBJECT: {interpolateTicketingTemplate(draft.emailSubject)}
                </div>
                <div className="templates-text">
                  {interpolateTicketingTemplate(draft.emailBody)}
                </div>
              </div>
            </div>

            <div className="field-stack">
              <div className="templates-placeholders-text">WhatsApp preview</div>
              <div className="templates-panel">
                {interpolateTicketingTemplate(draft.whatsappBody)}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
