import { useMemo, useState } from 'react'
import { Mail, MessageCircle } from 'lucide-react'
import { Button } from '@/components/elements'
import { useDispatch, useSelector } from 'react-redux'
import { addToast } from '@/redux/slices/toastsSlice'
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
  const dispatch = useDispatch()
  const currentUser = useSelector((s) => s.auth.currentUser)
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
    dispatch(addToast({
      title: 'Template saved',
      message: `${activeCategory.label} — ${activeSub.label} updated.`,
      type: 'success',
    }))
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
    dispatch(addToast({
      title: 'Default restored',
      message: `${activeSub.label} reset to default template.`,
      type: 'info',
    }))
  }

  const handleCopyPlaceholder = async (token) => {
    try {
      await navigator.clipboard.writeText(token)
      dispatch(addToast({ title: 'Placeholder copied', message: `${token} copied to clipboard.`, type: 'info' }))
    } catch {
      // ignore
    }
  }

  return (
    <div className="stack-lg full-width">
      <div>
        <h1 className="page-title-small-bold">Templates</h1>
        <p className="text-small text-muted mt-0-5">
          Email &amp; WhatsApp templates for ticketing notifications
        </p>
      </div>

      <div className="stack-md p-5-bg-surface-shadow rounded-4-border-80">
        <div className="row between wrap-gap-2">
          <h2 className="text-body bold text-strong-2">Email &amp; WhatsApp templates</h2>
          <span className="text-11px text-muted">
            Sent automatically when ticket events trigger with Email / WhatsApp enabled
          </span>
        </div>

        {/* Category Pills */}
        <div className="row wrap-gap-2">
          {categories.map((cat) => (
            <button
              key={cat.key}
              type="button"
              onClick={() => handleSelectCategory(cat)}
              className={cn(
                'text-small rounded-full text-semibold clickable smooth templates-select-category-button',
                activeCategory.key === cat.key
                  ? 'on-primary templates-select-category-button-active'
                  : 'border-border bg-surface-body hover-bg-surface-muted outlined'
              )}
            >
              {cat.label}
            </button>
          ))}
        </div>

        {/* Sub-tab Pills */}
        <div className="row wrap-gap-2 pb-1">
          {activeCategory.subTabs.map((sub) => (
            <button
              key={sub.key}
              type="button"
              onClick={() => handleSelectSubTab(sub)}
              className={cn(
                'text-small rounded-full medium clickable smooth templates-select-sub-tab-button',
                activeSub.key === sub.key
                  ? 'on-primary templates-select-category-button-active'
                  : 'border-border text-secondary bg-surface hover-bg-surface-muted outlined'
              )}
            >
              {sub.label}
            </button>
          ))}
        </div>

        {/* Main 2-column Editor + Preview Grid */}
        <div className="grid-1 gap-5 align-top templates-mail-template-grid">
          {/* Left Column: Email & WhatsApp Editors */}
          <div className="stack-md templates-mail-template-stack">
            <div className="stack-sm rounded-3-border p-4">
              <div className="row text-small gap-2-bold-strong">
                <Mail className="icon-md text-secondary" />
                <span>E-mail template</span>
              </div>

              <div className="stack-tight">
                <label className="text-11px block text-semibold text-secondary uppercase">
                  <span className="required-mark">*</span> Subject
                </label>
                <input
                  type="text"
                  value={draft.emailSubject}
                  onChange={(e) => setDraft((p) => ({ ...p, emailSubject: e.target.value }))}
                  className="input input-sm full-width"
                />
              </div>

              <div className="stack-tight">
                <label className="text-11px block text-semibold text-secondary uppercase">
                  <span className="required-mark">*</span> Message
                </label>
                <textarea
                  rows={10}
                  value={draft.emailBody}
                  onChange={(e) => setDraft((p) => ({ ...p, emailBody: e.target.value }))}
                  className="input input-sm input-area full-width"
                />
              </div>
            </div>

            <div className="stack-sm rounded-3-border p-4">
              <div className="row text-small gap-2-bold-strong">
                <MessageCircle className="icon-md text-success-600" />
                <span>WhatsApp template</span>
              </div>

              <div className="stack-tight">
                <label className="text-11px block text-semibold text-secondary uppercase">
                  <span className="required-mark">*</span> Message
                </label>
                <textarea
                  rows={6}
                  value={draft.whatsappBody}
                  onChange={(e) => setDraft((p) => ({ ...p, whatsappBody: e.target.value }))}
                  className="input input-sm input-area full-width"
                />
              </div>
              <p className="text-11px text-muted">
                WhatsApp opens with this message filled in; the sender presses Send.
              </p>
            </div>

            <div className="row gap-2-5">
              <Button onClick={handleSave}>Save template</Button>
              <Button variant="secondary" onClick={handleRestoreDefault}>
                Restore default
              </Button>
            </div>
          </div>

          {/* Right Column: Placeholders + Live Previews */}
          <div className="stack-md templates-placeholders-stack">
            <div className="stack-xs">
              <div className="text-small bold text-title">Placeholders</div>
              <div className="gap-1-5 wrap flex">
                {placeholders.map((token) => (
                  <button
                    key={token}
                    type="button"
                    onClick={() => handleCopyPlaceholder(token)}
                    title="Click to copy placeholder"
                    className="text-11px clickable text-body-2 bg-surface-subtle code-text templates-copy-placeholder-button"
                  >
                    {token}
                  </button>
                ))}
              </div>
            </div>

            <div className="field-stack">
              <div className="text-small bold text-title">E-mail preview</div>
              <div className="stack-xs text-small rounded-3-border bg-surface-muted-70 p-3-5">
                <div className="text-semibold text-strong-2">
                  SUBJECT: {interpolateTicketingTemplate(draft.emailSubject)}
                </div>
                <div className="leading-1-625 text-body-2 pre-wrap">
                  {interpolateTicketingTemplate(draft.emailBody)}
                </div>
              </div>
            </div>

            <div className="field-stack">
              <div className="text-small bold text-title">WhatsApp preview</div>
              <div className="text-small-leading-1-625 rounded-3 p-3-5 text-title pre-wrap templates-panel">
                {interpolateTicketingTemplate(draft.whatsappBody)}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
