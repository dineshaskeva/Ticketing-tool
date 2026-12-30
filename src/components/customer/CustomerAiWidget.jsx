import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { RotateCcw, X } from 'lucide-react'
import { useAuthStore } from '@/store/authStore'
import { useTicketStore } from '@/store/ticketStore'
import { cn } from '@/utils/helpers/cn'

const TRANSLATIONS = {
  en: {
    welcomeTitle: 'Welcome to AskEva Support!',
    welcomeBody: 'How can I help you with your support tickets today?',
    suggestionsHeading: 'Suggestions',
    placeholder: "Find what you're looking for",
    askBtn: 'Ask',
    suggestions: [
      'How do I create a new ticket?',
      'Check my latest ticket status',
      'How do I verify or reopen a ticket?',
    ],
  },
  ta: {
    welcomeTitle: 'AskEva ஆதரவிற்கு வரவேற்கிறோம்!',
    welcomeBody: 'உங்கள் டிக்கெட்டுகள் தொடர்பாக நான் எவ்வாறு உதவ முடியும்?',
    suggestionsHeading: 'பரிந்துரைகள்',
    placeholder: 'உங்கள் கேள்வியை இங்கே உள்ளிடவும்',
    askBtn: 'கேள்',
    suggestions: [
      'How do I create a new ticket?',
      'Check my latest ticket status',
      'How do I verify or reopen a ticket?',
    ],
  },
  hi: {
    welcomeTitle: 'AskEva सपोर्ट में आपका स्वागत है!',
    welcomeBody: 'मैं आपके सपोर्ट टिकट में आज किस तरह मदद कर सकती हूँ?',
    suggestionsHeading: 'सुझाव',
    placeholder: 'अपना प्रश्न यहाँ लिखें',
    askBtn: 'पूछें',
    suggestions: [
      'How do I create a new ticket?',
      'Check my latest ticket status',
      'How do I verify or reopen a ticket?',
    ],
  },
}

function getCustomerStatusLabel(status) {
  if (status === 'resolved') return 'Review'
  if (status === 'closed') return 'Complete'
  return 'Open'
}

export function CustomerAiWidget() {
  const navigate = useNavigate()
  const shouldReduceMotion = useReducedMotion()
  const currentUser = useAuthStore((s) => s.currentUser)
  const tickets = useTicketStore((s) => s.tickets)

  const [open, setOpen] = useState(false)
  const [lang, setLang] = useState('en')
  const [input, setInput] = useState('')
  const [messages, setMessages] = useState([])

  const myTickets = useMemo(
    () =>
      tickets.filter(
        (t) => t.companyId === currentUser?.companyId && t.customerId === currentUser?.id
      ),
    [tickets, currentUser]
  )

  const t = TRANSLATIONS[lang] || TRANSLATIONS.en

  const generateReply = (question) => {
    const q = question.toLowerCase()
    const idMatch = question.match(/#?ASK-\d+/i)

    if (idMatch) {
      const normalized = idMatch[0].toUpperCase().startsWith('#')
        ? idMatch[0].toUpperCase()
        : `#${idMatch[0].toUpperCase()}`
      const found = myTickets.find((item) => item.id.toUpperCase() === normalized)
      if (found) {
        return {
          text: `${found.id} ("${found.title}") is currently "${getCustomerStatusLabel(found.status)}".`,
          action: { label: `Open ${found.id}`, to: `/track/${found.id.replace('#', '')}` },
        }
      }
      return {
        text: `I could not find ${normalized} under your account. Check your tickets on My Tickets.`,
        action: { label: 'View My Tickets', to: '/customer' },
      }
    }

    if (q.includes('status') || q.includes('latest') || q.includes('track')) {
      if (myTickets.length === 0) {
        return {
          text: 'You do not have any submitted tickets yet. Would you like to create one now?',
          action: { label: 'Create Ticket', to: '/customer/profile' },
        }
      }
      const latest = myTickets[0]
      return {
        text: `You have ${myTickets.length} ticket(s). Your latest ticket ${latest.id} ("${latest.title}") is currently "${getCustomerStatusLabel(latest.status)}".`,
        action: { label: `View ${latest.id}`, to: `/track/${latest.id.replace('#', '')}` },
      }
    }

    if (q.includes('raise') || q.includes('create') || q.includes('new')) {
      return {
        text: 'Open "Ticket Profile" or click "Create Ticket", enter what you need help with, select Department, Category & Priority, and upload screenshots or PDFs if needed.',
        action: { label: 'Go to Ticket Profile', to: '/customer/profile' },
      }
    }

    if (q.includes('verify') || q.includes('reopen') || q.includes('approve')) {
      return {
        text: 'Open any ticket in "Review" status to click "Approve Fix" (marks it Complete) or "Not Fixed" to send it back. Completed tickets can also be reopened from their status panel.',
      }
    }

    return {
      text: `I checked your account (${myTickets.length} total ticket${myTickets.length === 1 ? '' : 's'}). Ask about any #ASK-ID, ticket status, raising a ticket, or visit Help Center FAQs.`,
      action: { label: 'Open Help Center', to: '/customer/help' },
    }
  }

  const handleAsk = (questionText) => {
    const clean = (questionText ?? input).trim()
    if (!clean) return
    const reply = generateReply(clean)
    setMessages((prev) => [
      ...prev,
      { id: `u-${Date.now()}`, role: 'user', text: clean },
      { id: `a-${Date.now() + 1}`, role: 'assistant', text: reply.text, action: reply.action },
    ])
    if (questionText === undefined) setInput('')
  }

  const handleReset = () => {
    setMessages([])
    setInput('')
  }

  return (
    <div className="fixed bottom-5 right-5 z-50 flex flex-col items-end">
      <AnimatePresence>
        {open && (
          <motion.div
            initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 12, scale: 0.96 }}
            animate={shouldReduceMotion ? { opacity: 1 } : { opacity: 1, y: 0, scale: 1 }}
            exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 12, scale: 0.96 }}
            transition={{ duration: 0.18, ease: 'easeOut' }}
            className="mb-3 w-[340px] sm:w-[375px] rounded-2xl border border-slate-200 bg-white shadow-2xl overflow-hidden flex flex-col"
          >
            {/* Header Bar (matching Image 5) */}
            <div className="bg-brand-600 text-white px-4 py-3 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <img
                  src="/askeva-logo.png"
                  alt="AskEva"
                  className="w-8 h-8 rounded-full object-cover border border-white/30 shrink-0"
                />
                <span className="text-base font-semibold truncate">AskEva Connect</span>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={handleReset}
                  aria-label="Reset conversation"
                  title="Reset chat"
                  className="p-1.5 rounded-lg text-white/90 hover:text-white hover:bg-white/15 transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label="Close AI assistant"
                  title="Close"
                  className="p-1.5 rounded-lg text-white/90 hover:text-white hover:bg-white/15 transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Language Selector Strip */}
            <div className="bg-[#0f3d22] px-4 py-2 flex items-center justify-end">
              <select
                value={lang}
                onChange={(e) => setLang(e.target.value)}
                aria-label="Select assistant language"
                className="h-8 px-3 rounded-lg bg-white text-xs font-medium text-slate-800 border border-slate-200 focus:outline-none focus:ring-2 focus:ring-brand-400 cursor-pointer"
              >
                <option value="en">English</option>
                <option value="ta">தமிழ் (Tamil)</option>
                <option value="hi">हिन्दी (Hindi)</option>
              </select>
            </div>

            {/* Conversation Body */}
            <div className="p-4 space-y-3.5 max-h-[340px] overflow-y-auto bg-slate-50/40">
              {/* Greeting Box */}
              <div className="p-3.5 rounded-xl bg-brand-100/80 border border-brand-200 text-xs sm:text-sm text-ink-900 space-y-1">
                <div className="font-semibold text-ink-900">{t.welcomeTitle}</div>
                <p className="text-slate-700 leading-relaxed">{t.welcomeBody}</p>
              </div>

              {/* Quick Suggestions */}
              {messages.length === 0 && (
                <div className="space-y-2">
                  <div className="text-xs font-semibold text-slate-700">
                    {t.suggestionsHeading}
                  </div>
                  <div className="space-y-2">
                    {t.suggestions.map((item) => (
                      <button
                        key={item}
                        type="button"
                        onClick={() => handleAsk(item)}
                        className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white hover:border-brand-500 hover:bg-brand-50/50 text-xs font-medium text-slate-800 text-center transition-colors cursor-pointer"
                      >
                        {item}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Chat Thread */}
              {messages.map((msg) => (
                <div
                  key={msg.id}
                  className={cn(
                    'flex flex-col gap-1.5',
                    msg.role === 'user' ? 'items-end' : 'items-start'
                  )}
                >
                  <div
                    className={cn(
                      'max-w-[85%] rounded-xl px-3 py-2 text-xs leading-relaxed border',
                      msg.role === 'user'
                        ? 'bg-brand-600 text-white border-brand-600'
                        : 'bg-white text-slate-800 border-slate-200 shadow-sm'
                    )}
                  >
                    <p>{msg.text}</p>
                    {msg.action && (
                      <button
                        type="button"
                        onClick={() => {
                          navigate(msg.action.to)
                          setOpen(false)
                        }}
                        className="mt-2 inline-flex items-center px-2.5 py-1 rounded-lg bg-brand-50 hover:bg-brand-100 text-brand-700 font-semibold text-[11px] transition-colors cursor-pointer"
                      >
                        {msg.action.label} →
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>

            {/* Footer Query Input + Ask Button */}
            <form
              onSubmit={(e) => {
                e.preventDefault()
                handleAsk()
              }}
              className="p-3 bg-brand-50/90 border-t border-brand-200/80 flex items-center gap-2"
            >
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder={t.placeholder}
                className="flex-1 h-9 px-3 rounded-lg border border-ink-900/20 bg-white text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-brand-500"
              />
              <button
                type="submit"
                disabled={!input.trim()}
                className="h-9 px-3.5 rounded-lg bg-brand-600 hover:bg-brand-700 disabled:opacity-50 text-white text-xs font-semibold transition-colors cursor-pointer shrink-0"
              >
                {t.askBtn}
              </button>
            </form>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Floating Circular Launcher (matching Image 4) */}
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-label="Chat With AskEva AI"
        className="w-20 h-20 rounded-full bg-brand-600 hover:bg-brand-700 text-white shadow-xl border-2 border-white flex flex-col items-center justify-center text-center leading-tight transition-transform hover:scale-105 active:scale-95 cursor-pointer"
      >
        <span className="text-[10px] font-medium opacity-95">Chat With</span>
        <span className="text-sm font-extrabold tracking-tight mt-0.5">AskEva</span>
      </button>
    </div>
  )
}
