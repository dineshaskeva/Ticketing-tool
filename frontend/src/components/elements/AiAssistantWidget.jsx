import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { RotateCcw, X } from 'lucide-react'
import { useSelector } from 'react-redux'
import { images } from '@/assets/assets'
import { cn } from '@/utils/helpers/cn'
import { getAssistantTranslations } from '@/utils/entities/portalUtils'
import { Button } from '@/components/elements/Button'
import { Select } from '@/components/elements/Select'
import { Form } from '@/components/elements/Form'
import { Input } from '@/components/elements/Input'

const TRANSLATIONS = getAssistantTranslations()

function getCustomerStatusLabel(status) {
  if (status === 'resolved') return 'Review'
  if (status === 'closed') return 'Complete'
  return 'Open'
}

export function AiAssistantWidget() {
  const navigate = useNavigate()
  const shouldReduceMotion = useReducedMotion()
  const currentUser = useSelector((s) => s.auth.currentUser)
  const tickets = useSelector((s) => s.tickets.tickets)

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
    <div className="stack-column align-bottom fixed-z-50 customer-ai-widget-chat-column">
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
            <div className="row between gap-2 fill-primary data-cell-compact">
              <div className="row gap-2-5 can-shrink">
                <img
                  src={images.logo}
                  alt="AskEva"
                  className="rounded-full size-8 keep-size fit-cover customer-ai-widget-image"
                />
                <span className="text-large ellipsis text-semibold">AskEva Connect</span>
              </div>
              <div className="row gap-1-5 keep-size">
                <Button
                  variant="plain"
                  onClick={handleReset}
                  aria-label="Reset conversation"
                  title="Reset chat"
                  className="p-1-5-rounded-2 clickable hover-white smooth hover-bg-white-15 customer-ai-widget-reset-conversation-button"
                >
                  <RotateCcw className="icon-md" />
                </Button>
                <Button
                  variant="plain"
                  onClick={() => setOpen(false)}
                  aria-label="Close AI assistant"
                  title="Close"
                  className="p-1-5-rounded-2 clickable hover-white smooth hover-bg-white-15 customer-ai-widget-reset-conversation-button"
                >
                  <X className="icon-md" />
                </Button>
              </div>
            </div>

            {/* Language Selector Strip */}
            <div className="row justify-end p-2x4 customer-ai-widget-english-actions">
              <Select
                bare
                size="small"
                value={lang}
                onChange={(e) => setLang(e.target.value)}
                aria-label="Select assistant language"
                className="clickable"
              >
                <option value="en">English</option>
                <option value="ta">தமிழ் (Tamil)</option>
                <option value="hi">हिन्दी (Hindi)</option>
              </Select>
            </div>

            {/* Conversation Body */}
            <div className="overflow-y-auto stack-form p-4 customer-ai-widget-welcome-title-stack">
              {/* Greeting Box */}
              <div className="stack-tight text-small text-ink rounded-3 p-3-5 customer-ai-widget-welcome-title-panel">
                <div className="semibold-ink">{t.welcomeTitle}</div>
                <p className="leading-1-625 text-body-2">{t.welcomeBody}</p>
              </div>

              {/* Quick Suggestions */}
              {messages.length === 0 && (
                <div className="stack-xs">
                  <div className="text-small text-semibold text-body-2">
                    {t.suggestionsHeading}
                  </div>
                  <div className="stack-xs">
                    {t.suggestions.map((item) => (
                      <Button
                        key={item}
                        onClick={() => handleAsk(item)}
                        variant="secondary"
                        size="sm"
                        className="full-width"
                      >
                        {item}
                      </Button>
                    ))}
                  </div>
                </div>
              )}

              {/* Chat Thread */}
              {messages.map((msg) => (
                <div
                  key={msg.id}
                  className={cn(
                    'gap-1-5 stack-column',
                    msg.role === 'user' ? 'align-bottom' : 'align-top'
                  )}
                >
                  <div
                    className={cn(
                      'text-small-leading-1-625 rounded-3 p-2x3 outlined customer-ai-widget-action-panel',
                      msg.role === 'user'
                        ? 'fill-primary-outlined'
                        : 'border-border bg-surface-title shadow'
                    )}
                  >
                    <p>{msg.text}</p>
                    {msg.action && (
                      <Button
                        variant="plain"
                        onClick={() => {
                          navigate(msg.action.to)
                          setOpen(false)
                        }}
                        className="inline-row text-11px hover-bg-primary-100 text-semibold clickable customer-ai-widget-label-button"
                      >
                        {msg.action.label} →
                      </Button>
                    )}
                  </div>
                </div>
              ))}
            </div>

            {/* Footer Query Input + Ask Button */}
            <Form
              onSubmit={(e) => {
                e.preventDefault()
                handleAsk()
              }}
              className="row gap-2 p-3 customer-ai-widget-ask-btn-form"
            >
              <Input
                bare
                size="small"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder={t.placeholder}
                className="fill-space"
              />
              <Button
                type="submit"
                disabled={!input.trim()}
                variant="primary"
                size="sm"
                className="keep-size"
              >
                {t.askBtn}
              </Button>
            </Form>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Floating Circular Launcher (matching Image 4) */}
      <Button
        variant="plain"
        onClick={() => setOpen((prev) => !prev)}
        aria-label="Chat With AskEva AI"
        className="row rounded-full clickable column-center hover-bg-primary-dark customer-ai-widget-chat-ask-eva-button"
      >
        <span className="text-10px medium customer-ai-widget-chat-label">Chat With</span>
        <span className="text-body mt-0-5 tracking-0-025em extrabold">AskEva</span>
      </Button>
    </div>
  )
}
