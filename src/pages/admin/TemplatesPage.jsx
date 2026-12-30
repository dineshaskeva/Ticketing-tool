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
    <div className="space-y-5 w-full">
      <div>
        <h1 className="text-xl font-bold text-slate-900">Templates</h1>
        <p className="text-xs text-slate-500 mt-0.5">
          Email &amp; WhatsApp templates for ticketing notifications
        </p>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-bold text-slate-900">Email &amp; WhatsApp templates</h2>
          <span className="text-[11px] text-slate-500">
            Sent automatically when ticket events trigger with Email / WhatsApp enabled
          </span>
        </div>

        {/* Category Pills */}
        <div className="flex flex-wrap items-center gap-2">
          {categories.map((cat) => (
            <button
              key={cat.key}
              type="button"
              onClick={() => handleSelectCategory(cat)}
              className={cn(
                'px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors cursor-pointer',
                activeCategory.key === cat.key
                  ? 'bg-[#16a34a] text-white'
                  : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
              )}
            >
              {cat.label}
            </button>
          ))}
        </div>

        {/* Sub-tab Pills */}
        <div className="flex flex-wrap items-center gap-2 pb-1">
          {activeCategory.subTabs.map((sub) => (
            <button
              key={sub.key}
              type="button"
              onClick={() => handleSelectSubTab(sub)}
              className={cn(
                'px-3 py-1 rounded-full text-xs font-medium transition-colors cursor-pointer',
                activeSub.key === sub.key
                  ? 'bg-[#16a34a] text-white'
                  : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
              )}
            >
              {sub.label}
            </button>
          ))}
        </div>

        {/* Main 2-column Editor + Preview Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Left Column: Email & WhatsApp Editors */}
          <div className="lg:col-span-8 space-y-4">
            <div className="rounded-xl border border-slate-200 p-4 space-y-3">
              <div className="flex items-center gap-2 text-xs font-bold text-slate-900">
                <Mail className="w-4 h-4 text-slate-600" />
                <span>E-mail template</span>
              </div>

              <div className="space-y-1">
                <label className="block text-[11px] font-semibold text-slate-600 uppercase">
                  <span className="text-rose-500">*</span> Subject
                </label>
                <input
                  type="text"
                  value={draft.emailSubject}
                  onChange={(e) => setDraft((p) => ({ ...p, emailSubject: e.target.value }))}
                  className="w-full h-9 px-3 rounded-lg border border-slate-200 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-brand-500"
                />
              </div>

              <div className="space-y-1">
                <label className="block text-[11px] font-semibold text-slate-600 uppercase">
                  <span className="text-rose-500">*</span> Message
                </label>
                <textarea
                  rows={10}
                  value={draft.emailBody}
                  onChange={(e) => setDraft((p) => ({ ...p, emailBody: e.target.value }))}
                  className="w-full p-3 rounded-lg border border-slate-200 text-xs text-slate-800 leading-relaxed focus:outline-none focus:ring-2 focus:ring-brand-500"
                />
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 p-4 space-y-3">
              <div className="flex items-center gap-2 text-xs font-bold text-slate-900">
                <MessageCircle className="w-4 h-4 text-emerald-600" />
                <span>WhatsApp template</span>
              </div>

              <div className="space-y-1">
                <label className="block text-[11px] font-semibold text-slate-600 uppercase">
                  <span className="text-rose-500">*</span> Message
                </label>
                <textarea
                  rows={6}
                  value={draft.whatsappBody}
                  onChange={(e) => setDraft((p) => ({ ...p, whatsappBody: e.target.value }))}
                  className="w-full p-3 rounded-lg border border-slate-200 text-xs text-slate-800 leading-relaxed focus:outline-none focus:ring-2 focus:ring-brand-500"
                />
              </div>
              <p className="text-[11px] text-slate-500">
                WhatsApp opens with this message filled in; the sender presses Send.
              </p>
            </div>

            <div className="flex items-center gap-2.5">
              <Button onClick={handleSave}>Save template</Button>
              <Button variant="secondary" onClick={handleRestoreDefault}>
                Restore default
              </Button>
            </div>
          </div>

          {/* Right Column: Placeholders + Live Previews */}
          <div className="lg:col-span-4 space-y-4">
            <div className="space-y-2">
              <div className="text-xs font-bold text-slate-800">Placeholders</div>
              <div className="flex flex-wrap gap-1.5">
                {placeholders.map((token) => (
                  <button
                    key={token}
                    type="button"
                    onClick={() => handleCopyPlaceholder(token)}
                    title="Click to copy placeholder"
                    className="px-2 py-0.5 rounded-md bg-slate-100 hover:bg-slate-200 border border-slate-200 text-[11px] font-mono text-slate-700 cursor-pointer"
                  >
                    {token}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="text-xs font-bold text-slate-800">E-mail preview</div>
              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 text-xs space-y-2">
                <div className="font-semibold text-slate-900">
                  SUBJECT: {interpolateTicketingTemplate(draft.emailSubject)}
                </div>
                <div className="text-slate-700 whitespace-pre-wrap leading-relaxed">
                  {interpolateTicketingTemplate(draft.emailBody)}
                </div>
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="text-xs font-bold text-slate-800">WhatsApp preview</div>
              <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3.5 text-xs text-slate-800 whitespace-pre-wrap leading-relaxed">
                {interpolateTicketingTemplate(draft.whatsappBody)}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
