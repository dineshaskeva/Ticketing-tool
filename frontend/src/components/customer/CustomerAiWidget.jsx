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
    <div className="customer-ai-widget-chat-column">
      <AnimatePresence>
        {open && (
          <motion.div
            initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 12, scale: 0.96 }}
            animate={shouldReduceMotion ? { opacity: 1 } : { opacity: 1, y: 0, scale: 1 }}
            exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 12, scale: 0.96 }}
            transition={{ duration: 0.18, ease: 'easeOut' }}
            className="customer-ai-widget-ask-eva-connect-box"
          >
            {/* Header Bar (matching Image 5) */}
            <div className="customer-ai-widget-ask-eva-connect-bar">
              <div className="row-md-shrink">
                <img
                  src="/askeva-logo.png"
                  alt="AskEva"
                  className="customer-ai-widget-image"
                />
                <span className="customer-ai-widget-ask-eva-connect-label">AskEva Connect</span>
              </div>
              <div className="row-sm-fixed">
                <button
                  type="button"
                  onClick={handleReset}
                  aria-label="Reset conversation"
                  title="Reset chat"
                  className="customer-ai-widget-reset-conversation-button"
                >
                  <RotateCcw className="icon-md" />
                </button>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label="Close AI assistant"
                  title="Close"
                  className="customer-ai-widget-reset-conversation-button"
                >
                  <X className="icon-md" />
                </button>
              </div>
            </div>

            {/* Language Selector Strip */}
            <div className="customer-ai-widget-english-actions">
              <select
                value={lang}
                onChange={(e) => setLang(e.target.value)}
                aria-label="Select assistant language"
                className="customer-ai-widget-select-assistant-language-select"
              >
                <option value="en">English</option>
                <option value="ta">தமிழ் (Tamil)</option>
                <option value="hi">हिन्दी (Hindi)</option>
              </select>
            </div>

            {/* Conversation Body */}
            <div className="customer-ai-widget-welcome-title-stack">
              {/* Greeting Box */}
              <div className="customer-ai-widget-welcome-title-panel">
                <div className="customer-ai-widget-welcome-title-text">{t.welcomeTitle}</div>
                <p className="customer-ai-widget-welcome-body-text">{t.welcomeBody}</p>
              </div>

              {/* Quick Suggestions */}
              {messages.length === 0 && (
                <div className="stack-xs">
                  <div className="text-small-semibold-body">
                    {t.suggestionsHeading}
                  </div>
                  <div className="stack-xs">
                    {t.suggestions.map((item) => (
                      <button
                        key={item}
                        type="button"
                        onClick={() => handleAsk(item)}
                        className="customer-ai-widget-ask-button"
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
                    'customer-ai-widget-action-column',
                    msg.role === 'user' ? 'customer-ai-widget-action-column-user' : 'customer-ai-widget-action-column-not-user'
                  )}
                >
                  <div
                    className={cn(
                      'customer-ai-widget-action-panel',
                      msg.role === 'user'
                        ? 'fill-primary-outlined'
                        : 'customer-ai-widget-action-panel-not-user'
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
                        className="customer-ai-widget-label-button"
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
              className="customer-ai-widget-ask-btn-form"
            >
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder={t.placeholder}
                className="customer-ai-widget-input"
              />
              <button
                type="submit"
                disabled={!input.trim()}
                className="customer-ai-widget-ask-btn-button"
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
        className="customer-ai-widget-chat-ask-eva-button"
      >
        <span className="customer-ai-widget-chat-label">Chat With</span>
        <span className="customer-ai-widget-ask-eva-label">AskEva</span>
      </button>
    </div>
  )
}
