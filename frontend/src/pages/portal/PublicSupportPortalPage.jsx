import { useMemo, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ChevronRight,
  Clock,
  FileText,
  Headphones,
  LifeBuoy,
  MapPin,
  MessageCircle,
  MoreVertical,
  Pencil,
  Phone,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  Send,
  ShieldCheck,
  Sparkles,
  Star,
  Ticket,
  Trash2,
  Upload,
  X,
  Zap,
} from 'lucide-react'
import { Badge, Button, ConfirmDialog, Modal, PriorityBadge, StatusBadge } from '@/components/ui'
import { useAuthStore } from '@/store/authStore'
import { useFinanceStore } from '@/store/financeStore'
import { useTicketStore } from '@/store/ticketStore'
import { useToastStore } from '@/store/toastStore'
import { useUserStore } from '@/store/userStore'
import { isAgentRole, normalizeRole, ROLE_HOME_ROUTES } from '@/utils/domain/permissions'
import { cn } from '@/utils/helpers/cn'

const SUPPORT_TOPICS = [
  {
    id: 'topic-bug',
    title: 'Production Bug & Error Report',
    category: 'Bug',
    priority: 'high',
    slaLabel: '4h SLA',
    channel: 'portal',
    description: 'Report crashes, payment failures, API timeouts, or unexpected errors.',
  },
  {
    id: 'topic-critical',
    title: 'Critical Outage / System Down',
    category: 'Bug',
    priority: 'critical',
    slaLabel: '2h SLA',
    channel: 'portal',
    description: 'Urgent production outages, login failures, or data sync blockage.',
  },
  {
    id: 'topic-query',
    title: 'General Support & How-To Query',
    category: 'Query',
    priority: 'medium',
    slaLabel: '24h SLA',
    channel: 'whatsapp',
    description: 'Questions about workflows, permissions, SLA rules, or onboarding.',
  },
  {
    id: 'topic-feature',
    title: 'Feature Request & Enhancement',
    category: 'Feature Request',
    priority: 'low',
    slaLabel: '48h SLA',
    channel: 'portal',
    description: 'Suggest new automations, reports, or portal improvements.',
  },
  {
    id: 'topic-billing',
    title: 'Subscription & Account Query',
    category: 'Query',
    priority: 'medium',
    slaLabel: '24h SLA',
    channel: 'whatsapp',
    description: 'Plan upgrades, seat limits, renewals, or account access help.',
  },
  {
    id: 'topic-portal',
    title: 'Portal & Account Access Help',
    category: 'Bug',
    priority: 'medium',
    slaLabel: '24h SLA',
    channel: 'portal',
    description: 'Troubleshoot portal login, ticket tracking, or notification alerts.',
  },
]

const CATEGORIES = [
  { key: 'All', label: 'All' },
  { key: 'Bug', label: 'Bug' },
  { key: 'Query', label: 'Query' },
  { key: 'Feature Request', label: 'Feature Request' },
]

const TICKET_PROCESS_STEPS = [
  { key: 'new', label: 'Raised' },
  { key: 'assigned', label: 'To Do' },
  { key: 'in_progress', label: 'In Progress' },
  { key: 'resolved', label: 'Review' },
  { key: 'closed', label: 'Complete' },
]

const QUICK_KB_GUIDES = [
  {
    id: 'kb-1',
    badge: 'Quick Guide',
    title: 'How SLA Timers & Auto-Escalation Work',
    subtitle: 'Understand Critical (2h), High (4h), Medium (24h), and Low (48h) targets.',
    meta: '3 min read',
  },
  {
    id: 'kb-2',
    badge: 'Self-Service',
    title: 'Verifying Fixes & Reopening Tickets',
    subtitle: 'Approve completed resolutions or request rework with one click.',
    meta: '2 min read',
  },
]

const SUPPORT_DESKS = [
  {
    name: 'Bengaluru HQ Support Desk',
    address: '748, 100 Feet Road, HAL 2nd Stage, Indiranagar, Bengaluru 560038',
    phone: '+91 80 4123 7890',
  },
  {
    name: 'Remote Escalation & DevOps Hub',
    address: '42, 80 Feet Road, 4th Block, Koramangala, Bengaluru 560034',
    phone: '+91 80 4199 5500',
  },
]

const AVATAR_BG = [
  'public-support-portal-avatar-bg',
  'public-support-portal-avatar-bg-2',
  'public-support-portal-avatar-bg-3',
  'public-support-portal-avatar-bg-4',
  'public-support-portal-avatar-bg-5',
]

function getInitials(name = 'A') {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join('')
}

function formatShortDate(iso) {
  if (!iso) return ''
  return new Date(iso).toLocaleDateString('en-IN', {
    weekday: 'short',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })
}

function formatShortDateTime(iso) {
  if (!iso) return ''
  return new Date(iso).toLocaleString('en-IN', {
    weekday: 'short',
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  })
}

export default function PublicSupportPortalPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const isMyTicketsView = location.pathname.includes('/tickets')

  const currentUser = useAuthStore((s) => s.currentUser)
  const logout = useAuthStore((s) => s.logout)
  const companies = useUserStore((s) => s.companies)
  const users = useUserStore((s) => s.users)
  const tickets = useTicketStore((s) => s.tickets)
  const messages = useTicketStore((s) => s.messages)
  const createTicket = useTicketStore((s) => s.createTicket)
  const addMessage = useTicketStore((s) => s.addMessage)
  const approveFix = useTicketStore((s) => s.approveFix)
  const reopenTicket = useTicketStore((s) => s.reopenTicket)
  const submitFeedback = useTicketStore((s) => s.submitFeedback)
  const updateTicket = useTicketStore((s) => s.updateTicket)
  const deleteTicket = useTicketStore((s) => s.deleteTicket)
  const requestOrCancelTicket = useTicketStore((s) => s.requestOrCancelTicket)
  const addToast = useToastStore((s) => s.addToast)
  const getCompanySettings = useFinanceStore((s) => s.getCompanySettings)
  const ticketSettingsMap = useFinanceStore((s) => s.ticketSettings)

  // Default public tenant company
  const activeCompany = useMemo(() => {
    if (currentUser?.companyId) {
      const found = companies.find((c) => c.id === currentUser.companyId)
      if (found) return found
    }
    return companies.find((c) => c.id === 'comp-abc') || companies[0] || {
      id: 'comp-abc',
      name: 'ABC Company',
    }
  }, [companies, currentUser?.companyId])

  const activeCompanySettings = useMemo(() => {
    void ticketSettingsMap
    return getCompanySettings?.(activeCompany.id) || {}
  }, [getCompanySettings, activeCompany.id, ticketSettingsMap])

  const portalBranding = activeCompanySettings.portalBranding || {}
  const raisingPolicies = activeCompanySettings.ticketRaisingPolicies || {}
  const cancellationPolicies = activeCompanySettings.ticketCancellationPolicies || {}

  // Departments synced directly from Admin Ticket Settings & Raising Policies
  const adminDepartments = useMemo(() => {
    const policyCats = Array.isArray(raisingPolicies.categories)
      ? raisingPolicies.categories.filter((c) => c.active).map((c) => c.name)
      : []
    const list = Array.isArray(activeCompanySettings?.departments)
      ? activeCompanySettings.departments.filter(Boolean)
      : []
    const combined = Array.from(new Set([...list, ...policyCats]))
    return combined.length > 0 ? combined : ['OH', 'OP', 'Bug', 'Query', 'Feature Request', 'Billing']
  }, [activeCompanySettings, raisingPolicies.categories])

  const companyCustomers = useMemo(
    () => users.filter((u) => u.companyId === activeCompany.id && normalizeRole(u.role, u.tier) === 'CUSTOMER'),
    [users, activeCompany.id]
  )

  const companyTeam = useMemo(
    () =>
      users
        .filter(
          (u) =>
            u.companyId === activeCompany.id &&
            (isAgentRole(normalizeRole(u.role, u.tier)) || normalizeRole(u.role) === 'MANAGER') &&
            u.status === 'active'
        )
        .slice(0, 4),
    [users, activeCompany.id]
  )

  const companyTickets = useMemo(() => {
    const tenantTickets = tickets.filter((t) => t.companyId === activeCompany.id)
    if (currentUser && normalizeRole(currentUser.role, currentUser.tier) === 'CUSTOMER') {
      return tenantTickets.filter((t) => t.customerId === currentUser.id)
    }
    return tenantTickets
  }, [tickets, activeCompany.id, currentUser])

  // Portal filters
  const [selectedCategory, setSelectedCategory] = useState('All')
  const [selectedChannel, setSelectedChannel] = useState('All')
  const [topicSearch, setTopicSearch] = useState('')

  // My Tickets view state (Date filter + Reference lookup)
  const [selectedDate, setSelectedDate] = useState('')
  const [lookupId, setLookupId] = useState('')

  // Modals & Drawers
  const [waOpen, setWaOpen] = useState(false)
  const [raiseModalOpen, setRaiseModalOpen] = useState(false)
  const [detailTicketId, setDetailTicketId] = useState(null)
  const [reopenModalTicketId, setReopenModalTicketId] = useState(null)
  const [reopenReason, setReopenReason] = useState('')
  const [feedbackTicketId, setFeedbackTicketId] = useState(null)
  const [feedbackRating, setFeedbackRating] = useState(5)
  const [feedbackComment, setFeedbackComment] = useState('')
  const [replyText, setReplyText] = useState('')
  const [editTicketTarget, setEditTicketTarget] = useState(null)
  const [confirmDeleteTicket, setConfirmDeleteTicket] = useState(null)
  const [cancelTicketTarget, setCancelTicketTarget] = useState(null)
  const [cancelReason, setCancelReason] = useState('')
  const [cancelRemarks, setCancelRemarks] = useState('')

  // Raise Ticket Form state (synced fields with WhatsApp Raise Ticket form)
  const [formCustomerId, setFormCustomerId] = useState(companyCustomers[0]?.id || '')
  const [formCustomerName, setFormCustomerName] = useState('')
  const [formCustomerEmail, setFormCustomerEmail] = useState('')
  const [formTitle, setFormTitle] = useState('')
  const [formCategory, setFormCategory] = useState('Bug')
  const [formDept, setFormDept] = useState('OH')
  const [formTestField, setFormTestField] = useState('')
  const [formOptDept, setFormOptDept] = useState('')
  const [formDocs, setFormDocs] = useState([])
  const [formPriority, setFormPriority] = useState('medium')
  const [formChannel, setFormChannel] = useState('web')
  const [formDescription, setFormDescription] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [createdTicketId, setCreatedTicketId] = useState(null)

  // WhatsApp Assistant Drawer state (Chat -> Auto-reply -> Ticket Dashboard -> Raise/View Flow)
  const [waChat, setWaChat] = useState([])
  const [waInput, setWaInput] = useState('')
  const [waHasAutoReplied, setWaHasAutoReplied] = useState(false)
  const [waFlowView, setWaFlowView] = useState('none') // 'none' | 'dashboard' | 'raise' | 'myTickets' | 'process'
  const [waSelectedTicketId, setWaSelectedTicketId] = useState(null)
  const [waFormDesc, setWaFormDesc] = useState('')
  const [waFormSubject, setWaFormSubject] = useState('')
  const [waFormDept, setWaFormDept] = useState('')
  const [waFormTestField, setWaFormTestField] = useState('')
  const [waFormOptDept, setWaFormOptDept] = useState('')
  const [waFormDocs, setWaFormDocs] = useState([])
  const [waFeedbackStars, setWaFeedbackStars] = useState(5)

  // Completed tickets pending customer feedback (auto-prompt on Website + WhatsApp)
  const pendingFeedbackTickets = useMemo(
    () =>
      companyTickets.filter(
        (t) => ['closed', 'resolved'].includes(t.status) && !(t.rating || t.feedback?.rating)
      ),
    [companyTickets]
  )

  const filteredTopics = useMemo(() => {
    const q = topicSearch.trim().toLowerCase()
    return SUPPORT_TOPICS.filter((topic) => {
      if (selectedCategory !== 'All' && topic.category !== selectedCategory) return false
      if (selectedChannel !== 'All' && topic.channel !== selectedChannel.toLowerCase()) return false
      if (
        q &&
        !topic.title.toLowerCase().includes(q) &&
        !topic.description.toLowerCase().includes(q)
      ) {
        return false
      }
      return true
    })
  }, [selectedCategory, selectedChannel, topicSearch])

  const categoryCounts = useMemo(() => {
    const map = { All: SUPPORT_TOPICS.length }
    for (const t of SUPPORT_TOPICS) {
      map[t.category] = (map[t.category] || 0) + 1
    }
    return map
  }, [])

  const myPortalTickets = useMemo(() => {
    const q = lookupId.trim().toLowerCase().replace(/^#/, '')
    return companyTickets
      .filter((t) => {
        if (q) {
          const matchesRef =
            t.id.toLowerCase().replace(/^#/, '').includes(q) ||
            t.title.toLowerCase().includes(q)
          if (!matchesRef) return false
        }
        if (selectedDate) {
          const ticketDay = t.createdAt ? new Date(t.createdAt).toISOString().slice(0, 10) : ''
          if (ticketDay !== selectedDate) return false
        }
        return true
      })
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
  }, [companyTickets, lookupId, selectedDate])

  const ratedReviews = useMemo(() => {
    const fromTickets = companyTickets
      .filter((t) => t.rating || t.feedback?.rating)
      .slice(0, 3)
      .map((t) => {
        const cust = users.find((u) => u.id === t.customerId)
        return {
          id: t.id,
          name: cust?.name || t.customerName || 'Customer',
          rating: t.rating || t.feedback?.rating || 5,
          comment:
            t.feedback?.comment ||
            'Quick turnaround and clear status updates from start to resolution!',
          topic: t.title,
        }
      })
    if (fromTickets.length > 0) return fromTickets
    return [
      {
        id: 'rev-1',
        name: 'Ananya Rao',
        rating: 5,
        comment: 'Smooth escalation and clear resolution updates from the support team!',
        topic: 'Production Bug & Error Report',
      },
    ]
  }, [companyTickets, users])

  const detailTicket = useMemo(
    () => tickets.find((t) => t.id === detailTicketId) || null,
    [tickets, detailTicketId]
  )

  const detailMessages = useMemo(
    () =>
      messages
        .filter((m) => m.ticketId === detailTicketId && m.type !== 'internal')
        .sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt)),
    [messages, detailTicketId]
  )

  const openCount = companyTickets.filter((t) => !['resolved', 'closed'].includes(t.status)).length

  const openRaiseModal = (preset = {}) => {
    setFormTitle(preset.title || '')
    setFormCategory(preset.category || 'Bug')
    setFormDept(preset.department || adminDepartments[0] || 'OH')
    setFormTestField('')
    setFormOptDept('')
    setFormDocs([])
    setFormPriority(preset.priority || 'medium')
    setFormChannel(preset.channel || 'web')
    setFormDescription('')
    setFormCustomerId(companyCustomers[0]?.id || '')
    setFormCustomerName('')
    setFormCustomerEmail('')
    setCreatedTicketId(null)
    setRaiseModalOpen(true)
  }

  const handlePortalDocUpload = (e) => {
    const files = Array.from(e.target.files || [])
    if (!files.length) return
    const remaining = Math.max(0, 3 - formDocs.length)
    const next = files.slice(0, remaining).map((f) => ({
      name: f.name,
      size: `${Math.max(1, Math.round(f.size / 1024))} KB`,
    }))
    setFormDocs((prev) => [...prev, ...next])
    e.target.value = ''
  }

  const handleRaiseSubmit = (e) => {
    e.preventDefault()
    if (!formTitle.trim() || formDescription.trim().length < 5) {
      addToast({
        title: 'Missing details',
        message: 'Please enter a subject and a short description.',
        type: 'warning',
      })
      return
    }
    setSubmitting(true)
    const selectedCust = companyCustomers.find((c) => c.id === formCustomerId)
    const res = createTicket({
      title: formTitle.trim(),
      subject: formTitle.trim(),
      department: formDept || adminDepartments[0] || 'OH',
      subDepartment: formOptDept.trim(),
      testField: formTestField.trim(),
      attachments: formDocs,
      category: formCategory,
      requestedPriority: formPriority,
      source: formChannel,
      description: formDescription.trim(),
      companyId: activeCompany.id,
      customerId: selectedCust?.id || `guest-${Date.now()}`,
      customerName: formCustomerName.trim() || selectedCust?.name || 'Guest Customer',
      contactEmail: formCustomerEmail.trim() || selectedCust?.email || '',
      createdBy: selectedCust?.id || 'portal-guest',
    })
    setSubmitting(false)
    if (res?.ok && res.ticket) {
      setCreatedTicketId(res.ticket.id)
      addToast({
        title: `Ticket ${res.ticket.id} raised`,
        message: 'Acknowledgement sent. Our support team is on it.',
        type: 'success',
      })
    } else if (res?.id) {
      setCreatedTicketId(res.id)
    }
  }

  const resetWhatsApp = () => {
    setWaChat([])
    setWaInput('')
    setWaHasAutoReplied(false)
    setWaFlowView('none')
    setWaSelectedTicketId(null)
    setWaFormDesc('')
    setWaFormSubject('')
    setWaFormDept(adminDepartments[0] || 'OH')
    setWaFormTestField('')
    setWaFormOptDept('')
    setWaFormDocs([])
  }

  const nowTime = () =>
    new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })

  const handleWaSendMessage = (e) => {
    e.preventDefault()
    const text = waInput.trim()
    if (!text) return
    const userMsg = { id: `u-${Date.now()}`, from: 'user', text, time: nowTime() }
    setWaInput('')
    if (!waHasAutoReplied) {
      setWaHasAutoReplied(true)
      const botMsg = {
        id: `b-${Date.now() + 1}`,
        from: 'bot',
        text: `Hi! Welcome to ${activeCompany.name} Support. Tap below to raise a new ticket or view your existing tickets.`,
        showOptions: true,
        time: nowTime(),
      }
      setWaChat((prev) => [...prev, userMsg, botMsg])
    } else {
      const botReply = {
        id: `b-${Date.now() + 1}`,
        from: 'bot',
        text: 'Use the Ticket Dashboard options below to raise a ticket or check ticket status.',
        showOptions: true,
        time: nowTime(),
      }
      setWaChat((prev) => [...prev, userMsg, botReply])
    }
  }

  const handleWaDocUpload = (e) => {
    const files = Array.from(e.target.files || [])
    if (!files.length) return
    const remaining = Math.max(0, 3 - waFormDocs.length)
    const next = files.slice(0, remaining).map((f) => ({
      name: f.name,
      size: `${Math.max(1, Math.round(f.size / 1024))} KB`,
    }))
    setWaFormDocs((prev) => [...prev, ...next])
    e.target.value = ''
  }

  const handleWaRaiseSubmit = (e) => {
    e.preventDefault()
    if (!waFormDesc.trim() || !waFormSubject.trim()) {
      addToast({
        title: 'Required fields missing',
        message: 'Please enter Description and Subject.',
        type: 'warning',
      })
      return
    }
    const chosenDept = waFormDept || adminDepartments[0] || 'OH'
    const selectedCust = companyCustomers[0]
    const res = createTicket({
      title: waFormSubject.trim(),
      subject: waFormSubject.trim(),
      department: chosenDept,
      subDepartment: waFormOptDept.trim(),
      testField: waFormTestField.trim(),
      category: 'Query',
      requestedPriority: 'medium',
      source: 'whatsapp',
      description: waFormDesc.trim(),
      attachments: waFormDocs,
      companyId: activeCompany.id,
      customerId: selectedCust?.id || `wa-guest-${Date.now()}`,
      customerName: selectedCust?.name || 'WhatsApp Customer',
      contactEmail: selectedCust?.email || '',
      createdBy: selectedCust?.id || 'whatsapp-portal',
    })
    const createdTicket = res?.ticket || res
    if (createdTicket?.id) {
      setWaChat((prev) => [
        ...prev,
        {
          id: `t-${Date.now()}`,
          from: 'ticket',
          ticketId: createdTicket.id,
          status: createdTicket.status || 'new',
          subject: waFormSubject.trim(),
          dept: chosenDept,
          time: nowTime(),
        },
      ])
      setWaFlowView('none')
      setWaFormDesc('')
      setWaFormSubject('')
      setWaFormTestField('')
      setWaFormOptDept('')
      setWaFormDocs([])
      addToast({
        title: `Ticket ${createdTicket.id} raised`,
        message: `Status: ${(createdTicket.status || 'new').replace('_', ' ')}`,
        type: 'success',
      })
    } else {
      addToast({
        title: 'Could not raise ticket',
        message: res?.error || 'Please try again.',
        type: 'error',
      })
    }
  }

  const handleSendPublicReply = (e) => {
    e.preventDefault()
    if (!replyText.trim() || !detailTicket) return
    const senderId = detailTicket.customerId || companyCustomers[0]?.id || 'portal-guest'
    addMessage({
      ticketId: detailTicket.id,
      companyId: activeCompany.id,
      senderId,
      type: 'public',
      body: replyText.trim(),
    })
    setReplyText('')
    addToast({ title: 'Reply sent', message: 'Added to ticket conversation.', type: 'success' })
  }

  const handleConfirmReopen = () => {
    if (!reopenModalTicketId || !reopenReason.trim()) return
    const actor = users.find((u) => u.id === detailTicket?.customerId) || companyCustomers[0]
    reopenTicket(reopenModalTicketId, reopenReason.trim(), actor)
    setReopenModalTicketId(null)
    setReopenReason('')
    setDetailTicketId(null)
  }

  const handleSaveFeedback = () => {
    if (!feedbackTicketId) return
    const targetTicket = tickets.find((t) => t.id === feedbackTicketId)
    if (targetTicket && targetTicket.rating > 0) {
      setFeedbackTicketId(null)
      return
    }
    const cust =
      currentUser && normalizeRole(currentUser.role, currentUser.tier) === 'CUSTOMER'
        ? currentUser
        : companyCustomers[0]
    submitFeedback(feedbackTicketId, {
      rating: feedbackRating,
      comment: feedbackComment.trim() || 'Great support experience!',
      actor: cust,
    })
    setFeedbackTicketId(null)
    setFeedbackComment('')
    setFeedbackRating(5)
  }

  return (
    <div
      className="public-support-portal-name-text"
      style={{ backgroundColor: portalBranding.backgroundColor || '#F4F8F4' }}
    >
      {/* Top Portal Navbar */}
      <header
        className="public-support-portal-name-header"
        style={{ backgroundColor: portalBranding.headerColor || '#FFFFFF' }}
      >
        <div className="public-support-portal-display-name-bar">
          <div className="row-lg-shrink">
            <button
              type="button"
              onClick={() => navigate('/portal')}
              className="public-support-portal-navigate-button"
            >
              {portalBranding.showLogo !== false && (
                <img
                  src={portalBranding.logoUrl || '/askeva-logo.png'}
                  alt="Portal Logo"
                  className="public-support-portal-image"
                />
              )}
              <div className="profile-summary">
                <div className="public-support-portal-display-name-text">
                  {portalBranding.displayName || 'ASK EVA'}
                </div>
                <div className="text-tiny-muted">
                  {portalBranding.tagline || 'Ticketing Cloud'}
                </div>
              </div>
            </button>
            <span className="dot-separator-wide">/</span>
            <span className="text-medium-semibold-strong-clipped">
              {activeCompany.name}
            </span>
          </div>

          <div className="row-fixed">
            <button
              type="button"
              onClick={() => {
                resetWhatsApp()
                setWaOpen(true)
              }}
              className="public-support-portal-raise-via-whats-button"
            >
              <MessageCircle className="icon-sm" />
              <span className="public-support-portal-raise-via-whats-label">Raise via WhatsApp</span>
              <span className="public-support-portal-whats-app-label">WhatsApp</span>
            </button>

            {!isMyTicketsView && (
              <button
                type="button"
                onClick={() => navigate('/portal/tickets')}
                className="public-support-portal-navigate-button-2"
              >
                <Ticket className="icon-sm" />
                <span>My Tickets</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                if (currentUser) {
                  logout()
                }
                navigate('/login')
              }}
              className="public-support-portal-sign-out-button"
            >
              <span className="public-support-portal-sign-out-label">
                {currentUser ? 'Sign out' : 'Sign In'}
              </span>
            </button>
          </div>
        </div>
      </header>

      {/* VIEW 2: MY TICKETS & SELF-SERVICE PORTAL (Image 3 reference) */}
      {isMyTicketsView ? (
        <main className="public-support-portal-my-tickets-portal-main">
          <div className="public-support-portal-my-tickets-portal-column">
            <div>
              <h1 className="public-support-portal-my-tickets-portal-title">
                My Tickets Portal 
              </h1>
              <p className="page-subtitle-spaced">
                View raised tickets, track status, verify fixes, reopen, or rate your experience —
                no login required.
              </p>
            </div>
            <button
              type="button"
              onClick={() => openRaiseModal()}
              className="public-support-portal-open-raise-modal-button"
            >
              <Plus className="icon-md" />
              <span>Raise New Ticket</span>
            </button>
          </div>

          {/* Automatic Pending Feedback Banner (Website) */}
          {pendingFeedbackTickets.length > 0 && (
            <div className="public-support-portal-feedback-pending-panel">
              <div className="row-top">
                <div className="public-support-portal-icon-box">
                  <Star className="public-support-portal-star-icon" />
                </div>
                <div>
                  <div className="card-title">
                    Feedback Pending ({pendingFeedbackTickets.length})
                  </div>
                  <p className="public-support-portal-ticket-text">
                    Ticket <span className="public-support-portal-id-label">{pendingFeedbackTickets[0].id}</span>{' '}
                    ({pendingFeedbackTickets[0].title}) is complete — please share your rating.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setFeedbackTicketId(pendingFeedbackTickets[0].id)}
                className="public-support-portal-feedback-ticket-id-button"
              >
                Rate Now
              </button>
            </div>
          )}

          {/* Filter Bar: Date Wise + Ticket Reference Lookup */}
          <div className="public-support-portal-filter-date-card">
            <div>
              <label className="field-label-tight">
                Filter by Date
              </label>
              <div className="row">
                <input
                  type="date"
                  value={selectedDate}
                  onChange={(e) => setSelectedDate(e.target.value)}
                  className="public-support-portal-selected-date-input"
                />
                {selectedDate && (
                  <button
                    type="button"
                    onClick={() => setSelectedDate('')}
                    className="public-support-portal-selected-date-button"
                  >
                    Clear
                  </button>
                )}
              </div>
            </div>

            <div>
              <label className="field-label-tight">
                Lookup by Ticket Reference
              </label>
              <input
                type="text"
                value={lookupId}
                onChange={(e) => setLookupId(e.target.value)}
                placeholder="e.g., ASK-101"
                className="public-support-portal-ask-input"
              />
            </div>
          </div>

          {/* Compact Ticket Cards List */}
          <div className="stack-sm-tight">
            {myPortalTickets.length === 0 ? (
              <div className="public-support-portal-tickets-found-card">
                <Ticket className="public-support-portal-ticket-icon" />
                <div className="public-support-portal-tickets-found-text">No tickets found</div>
                <p className="text-small-muted">
                  Raise a new support ticket or try a different reference ID.
                </p>
                <Button variant="primary" size="sm" onClick={() => openRaiseModal()}>
                  + Raise Ticket
                </Button>
              </div>
            ) : (
              myPortalTickets.map((t) => {
                const isResolved = t.status === 'resolved'
                const isClosed = t.status === 'closed'
                const rating = t.rating || t.feedback?.rating

                return (
                  <motion.div
                    key={t.id}
                    initial={{ opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="public-support-portal-id-card"
                  >
                    <div className="page-header-compact">
                      <div className="public-support-portal-id-row">
                        <span className="public-support-portal-id-label-2">
                          {t.id}
                        </span>
                        <div className="can-shrink">
                          <h3 className="public-support-portal-title-heading">{t.title}</h3>
                          <p className="text-tiny-muted-spaced">
                            {formatShortDateTime(t.createdAt)} • {t.department || t.category || 'Support'}
                          </p>
                        </div>
                      </div>

                      <div className="public-support-portal-jira-key-row">
                        <StatusBadge status={t.status} />
                        <PriorityBadge priority={t.priority} />
                        {t.jiraKey && (
                          <Badge tone="purple">
                            <span className="code-text">{t.jiraKey}</span>
                          </Badge>
                        )}
                      </div>
                    </div>

                    <div className="public-support-portal-track-reply-row">
                      <button
                        type="button"
                        onClick={() => setDetailTicketId(t.id)}
                        className="public-support-portal-detail-ticket-id-button"
                      >
                        <Ticket className="public-support-portal-ticket-icon-2" />
                        <span>Track &amp; Reply</span>
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          setEditTicketTarget({
                            id: t.id,
                            title: t.title || '',
                            description: t.description || '',
                            department: t.department || t.category || adminDepartments[0] || 'OH',
                            priority: t.priority || 'medium',
                          })
                        }
                        title="Edit Ticket"
                        aria-label={`Edit ${t.id}`}
                        className="public-support-portal-edit-ticket-target-button"
                      >
                        <Pencil className="icon-sm" />
                        <span>Edit</span>
                      </button>

                      {cancellationPolicies.allowCustomerCancellation !== false &&
                        t.status !== 'cancelled' &&
                        (cancellationPolicies.allowedStatuses || [
                          'new',
                          'assigned',
                          'in_progress',
                          'on_hold',
                        ]).includes(t.status) && (
                          <button
                            type="button"
                            onClick={() => {
                              setCancelReason('')
                              setCancelRemarks('')
                              setCancelTicketTarget(t)
                            }}
                            className="public-support-portal-cancel-ticket-button"
                          >
                            <span>Cancel Ticket</span>
                          </button>
                        )}

                      <button
                        type="button"
                        onClick={() => setConfirmDeleteTicket(t)}
                        title="Delete Ticket"
                        aria-label={`Delete ${t.id}`}
                        className="public-support-portal-confirm-delete-ticket-button"
                      >
                        <Trash2 className="icon-sm" />
                        <span>Delete</span>
                      </button>

                      {isResolved && (
                        <>
                          <button
                            type="button"
                            onClick={() => {
                              const actor = companyCustomers.find((c) => c.id === t.customerId)
                              approveFix(t.id, actor)
                              setFeedbackTicketId(t.id)
                            }}
                            className="public-support-portal-approve-fix-button"
                          >
                            <CheckCircle2 className="icon-sm" />
                            <span>Approve Fix</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setDetailTicketId(t.id)
                              setReopenModalTicketId(t.id)
                            }}
                            className="public-support-portal-reopen-button"
                          >
                            <RotateCcw className="icon-sm" />
                            <span>Reopen</span>
                          </button>
                        </>
                      )}

                      {isClosed && rating && (
                        <span className="public-support-portal-rating-label">
                          <Star className="public-support-portal-star-icon-2" />
                          {rating}/5 Reviewed
                        </span>
                      )}

                      {isClosed && !rating && (
                        <button
                          type="button"
                          onClick={() => setFeedbackTicketId(t.id)}
                          className="public-support-portal-feedback-ticket-id-button-2"
                        >
                          <Star className="icon-sm" />
                          <span>Rate Experience</span>
                        </button>
                      )}
                    </div>
                  </motion.div>
                )
              })
            )}
          </div>
        </main>
      ) : (
        /* VIEW 1: PUBLIC SERVICE PORTAL HOME (Image 1 reference) */
        <main className="public-support-portal-name-main">
          {/* Dark Emerald Hero Banner */}
          <section className="public-support-portal-support-online-am-section">
            <div
              className="public-support-portal-layer"
              style={{
                backgroundImage:
                  'radial-gradient(circle at 2px 2px, rgba(255,255,255,0.45) 1px, transparent 0)',
                backgroundSize: '26px 26px',
              }}
            />
            <div className="public-support-portal-support-online-am-grid">
              <div className="public-support-portal-support-online-am-stack">
                <div className="public-support-portal-support-online-am-row">
                  <span className="public-support-portal-support-online-am-label">
                    <span className="public-support-portal-label" />
                    Support Online • 9:00 AM – 8:00 PM
                  </span>
                  <span className="public-support-portal-ratings-label">
                    <Star className="public-support-portal-star-icon-2" />
                    4.9 (48+ ratings)
                  </span>
                  <span className="public-support-portal-helpdesk-portal-label">
                    Helpdesk Portal
                  </span>
                </div>

                <h1 className="public-support-portal-name-title">
                  {activeCompany.name} Support
                </h1>
                <p className="public-support-portal-sla-backed-technical-text">
                  SLA-backed technical support, bug tracking, feature requests, and live resolution
                  updates — raise a ticket instantly with no login required.
                </p>

                <div className="public-support-portal-central-east-bengaluru-row">
                  <span className="inline-row">
                    <MapPin className="icon-sm" />
                    Central &amp; East Bengaluru
                  </span>
                  <span className="inline-row">
                    <Clock className="icon-sm" />
                    Asia/Kolkata
                  </span>
                </div>

                <div className="public-support-portal-raise-ticket-row">
                  <button
                    type="button"
                    onClick={() => openRaiseModal()}
                    className="public-support-portal-open-raise-modal-button-2"
                  >
                    <Ticket className="icon-md" />
                    <span>Raise Ticket</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      document
                        .getElementById('support-topics-section')
                        ?.scrollIntoView({ behavior: 'smooth' })
                    }
                    className="public-support-portal-find-topic-button"
                  >
                    <LifeBuoy className="icon-md" />
                    <span>Find a topic</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      resetWhatsApp()
                      setWaOpen(true)
                    }}
                    className="public-support-portal-find-topic-button"
                  >
                    <MessageCircle className="icon-md" />
                    <span>WhatsApp</span>
                  </button>
                </div>
              </div>

              {/* Right Glass Quick Panel */}
              <div className="layout-side">
                <div className="public-support-portal-expected-response-targets-panel">
                  <div>
                    <div className="public-support-portal-expected-response-targets-text">
                      Expected Response Targets
                    </div>
                    <div className="public-support-portal-choose-priority-start-text">
                      Choose a priority to start immediately
                    </div>
                  </div>

                  <div className="public-support-portal-grid">
                    {[
                      { label: 'Critical • 2h', priority: 'critical' },
                      { label: 'High • 4h', priority: 'high' },
                      { label: 'Medium • 24h', priority: 'medium' },
                      { label: 'Low • 48h', priority: 'low' },
                      { label: 'Bug Report', category: 'Bug', priority: 'high' },
                      { label: 'How-To Query', category: 'Query', priority: 'medium' },
                    ].map((chip) => (
                      <button
                        key={chip.label}
                        type="button"
                        onClick={() => openRaiseModal(chip)}
                        className="public-support-portal-open-raise-modal-button-3"
                      >
                        {chip.label}
                      </button>
                    ))}
                  </div>

                  <div className="public-support-portal-topics-grid">
                    <div>
                      <div className="public-support-portal-text">{SUPPORT_TOPICS.length}</div>
                      <div className="public-support-portal-topics-text">Topics</div>
                    </div>
                    <div>
                      <div className="public-support-portal-text">{companyTeam.length}</div>
                      <div className="public-support-portal-topics-text">Specialists</div>
                    </div>
                    <div>
                      <div className="public-support-portal-text">{openCount}</div>
                      <div className="public-support-portal-topics-text">Open</div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* Main 3-Column Layout */}
          {pendingFeedbackTickets.length > 0 && (
            <div className="public-support-portal-feedback-pending-panel">
              <div className="row-top">
                <div className="public-support-portal-icon-box">
                  <Star className="public-support-portal-star-icon" />
                </div>
                <div>
                  <div className="card-title">
                    Feedback Pending ({pendingFeedbackTickets.length})
                  </div>
                  <p className="public-support-portal-ticket-text">
                    Ticket <span className="public-support-portal-id-label">{pendingFeedbackTickets[0].id}</span>{' '}
                    ({pendingFeedbackTickets[0].title}) is complete. Rate your experience!
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setFeedbackTicketId(pendingFeedbackTickets[0].id)}
                className="public-support-portal-feedback-ticket-id-button"
              >
                Rate Now
              </button>
            </div>
          )}

          <div id="support-topics-section" className="public-support-portal-categories-grid">
            {/* Left Sidebar Filters */}
            <aside className="public-support-portal-categories-aside">
              <div className="public-support-portal-categories-card">
                <div className="public-support-portal-categories-text">
                  Categories
                </div>
                {CATEGORIES.map((cat) => {
                  const active = selectedCategory === cat.key
                  return (
                    <button
                      key={cat.key}
                      type="button"
                      onClick={() => setSelectedCategory(cat.key)}
                      className={cn(
                        'public-support-portal-selected-category-button',
                        active
                          ? 'public-support-portal-selected-category-button-active'
                          : 'public-support-portal-selected-category-button-inactive'
                      )}
                    >
                      <span className="ellipsis">{cat.label}</span>
                      <span
                        className={cn(
                          'public-support-portal-label-2',
                          active ? 'fill-primary' : 'public-support-portal-label-2-inactive'
                        )}
                      >
                        {categoryCounts[cat.key] || 0}
                      </span>
                    </button>
                  )
                })}
              </div>

              <div className="public-support-portal-channel-mode-card">
                <div className="public-support-portal-channel-mode-text">
                  Channel Mode
                </div>
                <div className="public-support-portal-box">
                  {['All', 'Portal', 'WhatsApp'].map((mode) => (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => setSelectedChannel(mode)}
                      className={cn(
                        'public-support-portal-selected-channel-button',
                        selectedChannel === mode
                          ? 'public-support-portal-selected-channel-button-active'
                          : 'public-support-portal-selected-channel-button-inactive'
                      )}
                    >
                      {mode}
                    </button>
                  ))}
                </div>
              </div>

              <div className="public-support-portal-support-hours-card">
                <div className="public-support-portal-channel-mode-text">
                  Support Hours
                </div>
                <div className="public-support-portal-mon-sat-bar">
                  <span>Mon – Sat</span>
                  <span className="text-semibold">9 AM – 8 PM</span>
                </div>
                <div className="public-support-portal-mon-sat-bar">
                  <span>Sunday</span>
                  <span className="text-semibold">10 AM – 6 PM</span>
                </div>
              </div>
            </aside>

            {/* Center Content */}
            <div className="public-support-portal-support-topics-stack">
              {/* Support Topics List */}
              <section className="stack-md">
                <div className="public-support-portal-support-topics-column">
                  <div>
                    <h2 className="section-title-large">Support Topics</h2>
                    <p className="text-small-muted">
                      Showing {filteredTopics.length} of {SUPPORT_TOPICS.length} quick-raise topics
                    </p>
                  </div>
                  <div className="search-box-narrow">
                    <Search className="public-support-portal-search-icon" />
                    <input
                      type="text"
                      value={topicSearch}
                      onChange={(e) => setTopicSearch(e.target.value)}
                      placeholder="Search topics..."
                      className="public-support-portal-search-topics-input"
                    />
                  </div>
                </div>

                <div className="public-support-portal-box-2">
                  {filteredTopics.map((topic) => (
                    <div
                      key={topic.id}
                      className="public-support-portal-title-column"
                    >
                      <div className="stack-tight-shrink">
                        <h3 className="card-title">{topic.title}</h3>
                        <p className="text-small-secondary-relaxed">
                          {topic.description}
                        </p>
                      </div>

                      <div className="public-support-portal-sla-label-bar">
                        <div className="card-title">{topic.slaLabel}</div>
                        <button
                          type="button"
                          onClick={() =>
                            openRaiseModal({
                              title: topic.title,
                              category: topic.category,
                              priority: topic.priority,
                              channel: topic.channel === 'whatsapp' ? 'whatsapp' : 'web',
                            })
                          }
                          className="public-support-portal-open-raise-modal-button-4"
                        >
                          Raise
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </section>

              {/* Support Team */}
              <section className="stack-md">
                <div>
                  <h2 className="section-title-large">Support Team</h2>
                  <p className="text-small-muted">
                    Dedicated L1/L2 specialists and escalation leads ready to assist
                  </p>
                </div>

                <div className="public-support-portal-grid-2">
                  {companyTeam.map((member, idx) => (
                    <div
                      key={member.id}
                      className="public-support-portal-name-card"
                    >
                      <div
                        className={cn(
                          'public-support-portal-icon-box-2',
                          AVATAR_BG[idx % AVATAR_BG.length]
                        )}
                      >
                        {getInitials(member.name)}
                      </div>
                      <div>
                        <div className="public-support-portal-title-heading">{member.name}</div>
                        <div className="text-tiny-muted-clipped">
                          {member.tier ? `Agent ${member.tier} Specialist` : 'Escalation Lead'}
                        </div>
                      </div>
                      <span className="public-support-portal-label-3">
                        <Star className="public-support-portal-star-icon-3" />
                        {(4.8 + (idx % 3) * 0.1).toFixed(1)}
                      </span>
                    </div>
                  ))}
                </div>
              </section>

              {/* Knowledge Base & Escalation Highlight */}
              <section className="stack-md">
                <div>
                  <h2 className="section-title-large">Guides &amp; Escalation</h2>
                  <p className="text-small-muted">
                    Helpful resources and direct priority escalation options
                  </p>
                </div>

                <div className="form-grid-wide">
                  {QUICK_KB_GUIDES.map((g) => (
                    <div
                      key={g.id}
                      className="public-support-portal-badge-card"
                    >
                      <div className="field-stack">
                        <span className="public-support-portal-badge-label">
                          <BookOpen className="icon-xs" />
                          {g.badge}
                        </span>
                        <h3 className="card-title">{g.title}</h3>
                        <p className="text-small-muted">{g.subtitle}</p>
                      </div>
                      <div className="bar">
                        <span className="text-small-semibold-secondary">{g.meta}</span>
                        <button
                          type="button"
                          onClick={() => navigate('/portal/tickets')}
                          className="public-support-portal-navigate-button-3"
                        >
                          View
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Dark Highlight Card */}
                <div className="public-support-portal-priority-escalation-panel">
                  <div className="stack-tight">
                    <div className="public-support-portal-priority-escalation-row">
                      <Zap className="icon-sm" />
                      Priority Escalation Guarantee
                    </div>
                    <div className="public-support-portal-need-urgent-help-text">Need urgent help with an active issue?</div>
                    <div className="public-support-portal-track-ticket-id-text">
                      Track your ticket ID or start a WhatsApp support chat instantly.
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => openRaiseModal({ priority: 'critical', category: 'Bug' })}
                    className="public-support-portal-open-raise-modal-button-5"
                  >
                    Escalate Now
                  </button>
                </div>
              </section>

              {/* Customer Reviews */}
              <section className="stack-sm">
                <h2 className="section-title-large">Customer Reviews</h2>
                <div className="stack-sm">
                  {ratedReviews.map((rev) => (
                    <div
                      key={rev.id}
                      className="public-support-portal-name-card-2"
                    >
                      <div className="bar-gap">
                        <span className="card-title">{rev.name}</span>
                        <div className="public-support-portal-row">
                          {Array.from({ length: 5 }).map((_, i) => (
                            <Star
                              key={i}
                              className={cn(
                                'icon-sm',
                                i < rev.rating
                                  ? 'star-filled'
                                  : 'public-support-portal-star-icon-not-state'
                              )}
                            />
                          ))}
                        </div>
                      </div>
                      <p className="public-support-portal-comment-text">&ldquo;{rev.comment}&rdquo;</p>
                      <div className="text-tiny-faint">{rev.topic}</div>
                    </div>
                  ))}
                </div>
              </section>
            </div>

            {/* Right Sticky Action Card */}
            <aside className="public-support-portal-categories-aside">
              <div className="public-support-portal-name-card-3">
                <div>
                  <h3 className="card-title">{activeCompany.name} Support</h3>
                  <div className="public-support-portal-row-2">
                    <span className="text-bold-strong">4.9</span>
                    <div className="public-support-portal-row-3">
                      {Array.from({ length: 5 }).map((_, i) => (
                        <Star key={i} className="public-support-portal-star-icon-2" />
                      ))}
                    </div>
                    <span className="text-faint">(48)</span>
                  </div>
                </div>

                <div className="stack-sm-tight">
                  <button
                    type="button"
                    onClick={() => openRaiseModal()}
                    className="public-support-portal-open-raise-modal-button-6"
                  >
                    <Ticket className="icon-md" />
                    <span>Raise a Ticket</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      resetWhatsApp()
                      setWaOpen(true)
                    }}
                    className="public-support-portal-raise-via-whats-button-2"
                  >
                    <MessageCircle className="icon-md" />
                    <span>Raise via WhatsApp</span>
                  </button>
                </div>

                <div className="public-support-portal-auto-generated-ask-stack">
                  <div className="row">
                    <Zap className="public-support-portal-zap-icon" />
                    <span>Auto-generated #ASK ticket ID</span>
                  </div>
                  <div className="row">
                    <CheckCircle2 className="public-support-portal-zap-icon" />
                    <span>Live SLA tracking &amp; status updates</span>
                  </div>
                  <div className="row">
                    <ShieldCheck className="public-support-portal-zap-icon" />
                    <span>No customer login required</span>
                  </div>
                </div>
              </div>

              <div className="public-support-portal-name-card-3">
                <div className="public-support-portal-channel-mode-text">
                  Support Desks ({SUPPORT_DESKS.length})
                </div>
                {SUPPORT_DESKS.map((desk) => (
                  <div key={desk.name} className="public-support-portal-name-stack">
                    <div className="text-bold-strong">{desk.name}</div>
                    <div className="public-support-portal-address-row">
                      <MapPin className="public-support-portal-map-pin-icon" />
                      <span>{desk.address}</span>
                    </div>
                    <div className="public-support-portal-phone-row">
                      <Phone className="public-support-portal-phone-icon" />
                      <span>{desk.phone}</span>
                    </div>
                  </div>
                ))}
              </div>
            </aside>
          </div>
        </main>
      )}

      {/* WHATSAPP SUPPORT ASSISTANT SLIDE-OVER DRAWER (Images 1-4 reference) */}
      <AnimatePresence>
        {waOpen && (
          <div className="public-support-portal-restart-overlay">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setWaOpen(false)}
              className="public-support-portal-wa-open-backdrop"
            />
            <motion.div
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', stiffness: 320, damping: 32 }}
              className="public-support-portal-whats-app-support-column"
            >
              {/* Top Chat Header */}
              <div className="public-support-portal-whats-app-support-bar">
                <div className="row-md-shrink">
                  <button
                    type="button"
                    onClick={() => setWaOpen(false)}
                    aria-label="Close WhatsApp assistant"
                    className="icon-button-plain"
                  >
                    <X className="icon-md" />
                  </button>
                  <div className="public-support-portal-icon-box-3">
                    <MessageCircle className="icon-md" />
                  </div>
                  <div className="can-shrink">
                    <div className="public-support-portal-title-heading">
                      WhatsApp Support Assistant
                    </div>
                    <div className="public-support-portal-online-instant-ticket-text">
                      Online • Instant Ticket
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={resetWhatsApp}
                  className="public-support-portal-reset-whats-app-button"
                >
                  <RefreshCw className="icon-xs" />
                  Restart
                </button>
              </div>

              {/* Chat History Area */}
              <div className="public-support-portal-stack">
                {waChat.length === 0 && (
                  <div className="public-support-portal-send-message-panel">
                    Send a message (e.g. <strong>Hi</strong>) to start your WhatsApp support chat.
                  </div>
                )}

                {waChat.map((msg) => {
                  if (msg.from === 'user') {
                    return (
                      <div key={msg.id} className="align-end">
                        <div className="public-support-portal-text-panel">
                          <div>{msg.text}</div>
                          <div className="public-support-portal-time-text">
                            {msg.time}
                          </div>
                        </div>
                      </div>
                    )
                  }

                  if (msg.from === 'ticket') {
                    return (
                      <div
                        key={msg.id}
                        className="public-support-portal-ticket-raised-card"
                      >
                        <div className="bar-gap">
                          <span className="public-support-portal-ticket-raised-label">
                            <CheckCircle2 className="icon-md" />
                            Ticket Raised
                          </span>
                          <span className="public-support-portal-ticket-id-label">
                            {msg.ticketId}
                          </span>
                        </div>
                        <div className="text-small-semibold-title">{msg.subject}</div>
                        <div className="public-support-portal-dept-row">
                          <span>Dept: <strong>{msg.dept}</strong></span>
                          <span>•</span>
                          <StatusBadge status={msg.status} />
                        </div>
                        <button
                          type="button"
                          onClick={() => setWaFlowView('myTickets')}
                          className="public-support-portal-wa-flow-view-button"
                        >
                          <span>View My Tickets</span>
                          <ArrowRight className="icon-sm" />
                        </button>
                      </div>
                    )
                  }

                  // Company Automatic Reply Bubble (Image 2 reference ONLY — no category chips)
                  return (
                    <div key={msg.id} className="public-support-portal-show-options-stack">
                      <div className="public-support-portal-show-options-box">
                        <div className="public-support-portal-text-2">
                          {msg.text}
                          <div className="public-support-portal-time-text-2">
                            {msg.time}
                          </div>
                        </div>
                        {msg.showOptions && (
                          <button
                            type="button"
                            onClick={() => setWaFlowView('dashboard')}
                            className="public-support-portal-wa-flow-view-button-2"
                          >
                            <Ticket className="icon-sm" />
                            <span>Raise Ticket Options</span>
                          </button>
                        )}
                      </div>
                    </div>
                  )
                })}

                {/* Automatic WhatsApp Feedback Message for Completed Ticket */}
                {pendingFeedbackTickets.length > 0 && (
                  <div className="public-support-portal-automatic-feedback-request-card">
                    <div className="bar-gap">
                      <span className="public-support-portal-automatic-feedback-request-label">
                        Automatic Feedback Request
                      </span>
                      <span className="public-support-portal-id-label-3">
                        {pendingFeedbackTickets[0].id}
                      </span>
                    </div>
                    <p className="text-small-secondary-relaxed">
                      Your ticket <strong>{pendingFeedbackTickets[0].title}</strong> is complete.
                      Please rate your experience:
                    </p>
                    <div className="row-xs">
                      {[1, 2, 3, 4, 5].map((n) => (
                        <button
                          key={n}
                          type="button"
                          onClick={() => setWaFeedbackStars(n)}
                          aria-label={`Rate ${n} stars`}
                          className="public-support-portal-wa-feedback-stars-button"
                        >
                          <Star
                            className={cn(
                              'icon-lg',
                              n <= waFeedbackStars
                                ? 'star-filled'
                                : 'text-pale'
                            )}
                          />
                        </button>
                      ))}
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        const t = pendingFeedbackTickets[0]
                        const cust = companyCustomers.find((c) => c.id === t.customerId) || companyCustomers[0]
                        submitFeedback(t.id, {
                          rating: waFeedbackStars,
                          comment: 'Rated via WhatsApp Assistant',
                          actor: cust,
                        })
                        setWaChat((prev) => [
                          ...prev,
                          {
                            id: `fb-${Date.now()}`,
                            from: 'user',
                            text: `Rated ${t.id}: ${waFeedbackStars}/5 stars`,
                            time: nowTime(),
                          },
                          {
                            id: `fbt-${Date.now() + 1}`,
                            from: 'bot',
                            text: `Thank you for your ${waFeedbackStars}/5 rating on ${t.id}!`,
                            time: nowTime(),
                          },
                        ])
                      }}
                      className="public-support-portal-submit-feedback-button"
                    >
                      Submit Feedback
                    </button>
                  </div>
                )}
              </div>

              {/* Message Composer */}
              <form
                onSubmit={handleWaSendMessage}
                className="public-support-portal-form"
              >
                <input
                  type="text"
                  value={waInput}
                  onChange={(e) => setWaInput(e.target.value)}
                  placeholder="Type a message..."
                  className="public-support-portal-type-message-input"
                />
                <button
                  type="submit"
                  className="public-support-portal-send-message-button"
                  aria-label="Send message"
                >
                  <Send className="icon-md" />
                </button>
              </form>

              {/* LIGHT-THEME WHATSAPP FLOW OVERLAY (White background, Black text) */}
              <AnimatePresence>
                {waFlowView !== 'none' && (
                  <motion.div
                    initial={{ y: '100%' }}
                    animate={{ y: 0 }}
                    exit={{ y: '100%' }}
                    transition={{ type: 'spring', stiffness: 320, damping: 32 }}
                    className="public-support-portal-ticket-dashboard-column"
                  >
                    {/* Flow Sheet Header */}
                    <div className="public-support-portal-ticket-dashboard-stack">
                      <div className="bar-gap">
                        <div className="row-lg-shrink">
                          {waFlowView !== 'dashboard' && (
                            <button
                              type="button"
                              onClick={() =>
                                setWaFlowView(waFlowView === 'process' ? 'myTickets' : 'dashboard')
                              }
                              aria-label="Go back"
                              className="public-support-portal-go-back-button"
                            >
                              <ArrowLeft className="icon-lg" />
                            </button>
                          )}
                          <h3 className="public-support-portal-ticket-dashboard-heading">
                            {waFlowView === 'dashboard'
                              ? 'TICKET DASHBOARD'
                              : waFlowView === 'raise'
                              ? 'Raise a ticket'
                              : waFlowView === 'process'
                              ? waSelectedTicketId || 'Ticket Progress'
                              : 'VIEW MY TICKETS'}
                          </h3>
                        </div>
                        <div className="row-xs">
                          <span className="public-support-portal-label-4">
                            <MoreVertical className="icon-md" />
                          </span>
                          <button
                            type="button"
                            onClick={() => setWaFlowView('none')}
                            aria-label="Close Ticket Flow"
                            className="public-support-portal-go-back-button"
                          >
                            <X className="icon-lg" />
                          </button>
                        </div>
                      </div>

                      {/* Progress Bar */}
                      <div className="public-support-portal-progress">
                        <div
                          className={cn(
                            'public-support-portal-box-3',
                            waFlowView === 'dashboard' ? 'public-support-portal-box-3-dashboard' : 'full-width'
                          )}
                        />
                      </div>
                    </div>

                    {/* Step 1: TICKET DASHBOARD (White bg, Black text) */}
                    {waFlowView === 'dashboard' && (
                      <div className="public-support-portal-raise-ticket-block">
                        <button
                          type="button"
                          onClick={() => {
                            setWaFormDept(adminDepartments[0] || 'OH')
                            setWaFlowView('raise')
                          }}
                          className="public-support-portal-raise-ticket-button"
                        >
                          <div>
                            <div className="public-support-portal-raise-ticket-text">
                              Raise a ticket
                            </div>
                            <div className="text-small-muted-spaced">
                              Raise a new ticket for our direct support
                            </div>
                          </div>
                          <ChevronRight className="public-support-portal-chevron-right-icon" />
                        </button>

                        <button
                          type="button"
                          onClick={() => setWaFlowView('myTickets')}
                          className="public-support-portal-raise-ticket-button"
                        >
                          <div>
                            <div className="public-support-portal-raise-ticket-text">
                              View my tickets
                            </div>
                            <div className="text-small-muted-spaced">
                              View your existing ticket status
                            </div>
                          </div>
                          <ChevronRight className="public-support-portal-chevron-right-icon" />
                        </button>
                      </div>
                    )}

                    {/* Step 2: RAISE A TICKET FORM (White bg, Black text, Admin departments only) */}
                    {waFlowView === 'raise' && (
                      <form
                        onSubmit={handleWaRaiseSubmit}
                        className="public-support-portal-document-optional-form"
                      >
                        <div className="public-support-portal-document-optional-stack">
                          {/* Description */}
                          <div>
                            <textarea
                              rows={4}
                              maxLength={600}
                              value={waFormDesc}
                              onChange={(e) => setWaFormDesc(e.target.value)}
                              placeholder="Description"
                              className="public-support-portal-description-textarea"
                            />
                            <div className="public-support-portal-text-3">
                              {waFormDesc.length} / 600
                            </div>
                          </div>

                          {/* Subject */}
                          <div>
                            <input
                              type="text"
                              value={waFormSubject}
                              onChange={(e) => setWaFormSubject(e.target.value)}
                              placeholder="Subject"
                              className="public-support-portal-subject-input"
                            />
                          </div>

                          {/* Document (Optional) */}
                          <div className="stack-xs">
                            <div className="card-title-soft">
                              Document (Optional)
                            </div>
                            <p className="text-small-muted">
                              Add up to 3 documents. Max file size 10 MB.
                            </p>
                            <label className="public-support-portal-upload-document-field-label">
                              <Upload className="icon-md" />
                              <span>Upload document</span>
                              <input
                                type="file"
                                multiple
                                accept="image/*,.pdf,.doc,.docx,.txt"
                                onChange={handleWaDocUpload}
                                disabled={waFormDocs.length >= 3}
                                className="is-hidden"
                              />
                            </label>
                            {waFormDocs.length > 0 && (
                              <div className="public-support-portal-row-4">
                                {waFormDocs.map((doc, idx) => (
                                  <span
                                    key={`${doc.name}-${idx}`}
                                    className="public-support-portal-name-label"
                                  >
                                    <FileText className="public-support-portal-file-text-icon" />
                                    <span className="public-support-portal-name-label-2">{doc.name}</span>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setWaFormDocs((prev) => prev.filter((_, i) => i !== idx))
                                      }
                                      className="public-support-portal-wa-form-docs-button"
                                    >
                                      <X className="icon-xs" />
                                    </button>
                                  </span>
                                ))}
                              </div>
                            )}
                          </div>

                          {/* Department Dropdown (Synced from Admin side, NO search/add) */}
                          <div>
                            <label className="field-label-tight">
                              Department
                            </label>
                            <select
                              value={waFormDept || adminDepartments[0] || ''}
                              onChange={(e) => setWaFormDept(e.target.value)}
                              aria-label="Department"
                              className="public-support-portal-department-select"
                            >
                              {adminDepartments.map((dept) => (
                                <option key={dept} value={dept}>
                                  {dept}
                                </option>
                              ))}
                            </select>
                          </div>

                          {/* Test field */}
                          <div>
                            <input
                              type="text"
                              value={waFormTestField}
                              onChange={(e) => setWaFormTestField(e.target.value)}
                              placeholder="Test field"
                              className="public-support-portal-subject-input"
                            />
                            <div className="public-support-portal-test-field-text">Test field</div>
                          </div>

                          {/* dept (Optional) */}
                          <div>
                            <input
                              type="text"
                              value={waFormOptDept}
                              onChange={(e) => setWaFormOptDept(e.target.value)}
                              placeholder="dept (Optional)"
                              className="public-support-portal-subject-input"
                            />
                          </div>
                        </div>

                        <div className="public-support-portal-submit-block">
                          <button
                            type="submit"
                            disabled={!waFormDesc.trim() || !waFormSubject.trim()}
                            className={cn(
                              'public-support-portal-submit-button',
                              waFormDesc.trim() && waFormSubject.trim()
                                ? 'public-support-portal-submit-button-trim'
                                : 'public-support-portal-submit-button-not-trim'
                            )}
                          >
                            Submit
                          </button>
                        </div>
                      </form>
                    )}

                    {/* Step 3: VIEW MY TICKETS (Numbers at top, NO status filter pills) */}
                    {waFlowView === 'myTickets' && (
                      <div className="public-support-portal-document-optional-form">
                        <div className="public-support-portal-grid-3">
                          {[
                            { label: 'Total', value: companyTickets.length },
                            {
                              label: 'Open',
                              value: companyTickets.filter((t) =>
                                ['new', 'assigned'].includes(t.status)
                              ).length,
                            },
                            {
                              label: 'Progress',
                              value: companyTickets.filter((t) =>
                                ['in_progress', 'approval', 'jira_dev'].includes(t.status)
                              ).length,
                            },
                            {
                              label: 'Done',
                              value: companyTickets.filter((t) =>
                                ['resolved', 'closed'].includes(t.status)
                              ).length,
                            },
                          ].map((stat) => (
                            <div
                              key={stat.label}
                              className="public-support-portal-value-panel"
                            >
                              <div className="public-support-portal-value-text">
                                {stat.value}
                              </div>
                              <div className="public-support-portal-label-text">
                                {stat.label}
                              </div>
                            </div>
                          ))}
                        </div>

                        <div className="public-support-portal-stack">
                          {companyTickets
                            .slice()
                            .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
                            .map((t) => (
                              <button
                                key={t.id}
                                type="button"
                                onClick={() => {
                                  setWaSelectedTicketId(t.id)
                                  setWaFlowView('process')
                                }}
                                className="public-support-portal-id-button"
                              >
                                <div className="bar-gap">
                                  <span className="public-support-portal-id-label-4">
                                    {t.id}
                                  </span>
                                  <StatusBadge status={t.status} />
                                </div>
                                <div className="text-medium-semibold-strong-clipped">
                                  {t.title}
                                </div>
                                <div className="text-tiny-muted">
                                  {t.department || t.category || 'Support'} •{' '}
                                  <span className="public-support-portal-source-label">{t.source || 'web'}</span>
                                </div>
                              </button>
                            ))}

                          {companyTickets.length === 0 && (
                            <div className="public-support-portal-tickets-raised-yet-text">
                              No tickets raised yet.
                            </div>
                          )}
                        </div>
                      </div>
                    )}

                    {/* Step 4: TICKET PROCESS-WISE VIEW */}
                    {waFlowView === 'process' && (() => {
                      const t = companyTickets.find((x) => x.id === waSelectedTicketId)
                      if (!t) return null
                      const statusIndexMap = {
                        new: 0,
                        assigned: 1,
                        in_progress: 2,
                        approval: 2,
                        jira_dev: 2,
                        on_hold: 2,
                        resolved: 3,
                        closed: 4,
                      }
                      const activeIdx = statusIndexMap[t.status] ?? 0
                      const isDone = ['resolved', 'closed'].includes(t.status)
                      const isRated = Boolean(t.rating || t.feedback?.rating)

                      return (
                        <div className="public-support-portal-id-stack">
                          <div className="public-support-portal-id-panel">
                            <div className="bar-gap">
                              <span className="public-support-portal-id-label-4">
                                {t.id}
                              </span>
                              <StatusBadge status={t.status} />
                            </div>
                            <div className="card-title">{t.title}</div>
                            <div className="text-small-muted">
                              {t.department || t.category || 'Support'} •{' '}
                              {formatShortDateTime(t.createdAt)}
                            </div>
                          </div>

                          <div className="stack-tight">
                            <div className="public-support-portal-ticket-progress-text">
                              Ticket Progress
                            </div>
                            {TICKET_PROCESS_STEPS.map((step, idx) => {
                              const completed = idx <= activeIdx
                              return (
                                <div key={step.key} className="row-top">
                                  <div className="public-support-portal-column">
                                    <div
                                      className={cn(
                                        'public-support-portal-icon-box-4',
                                        completed
                                          ? 'public-support-portal-icon-box-4-completed'
                                          : 'public-support-portal-icon-box-4-not-completed'
                                      )}
                                    >
                                      {completed ? '✓' : idx + 1}
                                    </div>
                                    {idx < TICKET_PROCESS_STEPS.length - 1 && (
                                      <div
                                        className={cn(
                                          'public-support-portal-block',
                                          idx < activeIdx ? 'public-support-portal-block-active' : 'bar-neutral'
                                        )}
                                      />
                                    )}
                                  </div>
                                  <div className="public-support-portal-label-block">
                                    <div
                                      className={cn(
                                        'public-support-portal-label-text-2',
                                        completed ? 'text-strong' : 'text-faint'
                                      )}
                                    >
                                      {step.label}
                                    </div>
                                    {idx === activeIdx && (
                                      <div className="public-support-portal-current-stage-text">
                                        Current stage
                                      </div>
                                    )}
                                  </div>
                                </div>
                              )
                            })}
                          </div>

                          {isDone && !isRated && (
                            <div className="public-support-portal-rate-completed-ticket-panel">
                              <div className="public-support-portal-automatic-feedback-request-label">
                                Rate This Completed Ticket
                              </div>
                              <div className="row-xs">
                                {[1, 2, 3, 4, 5].map((n) => (
                                  <button
                                    key={n}
                                    type="button"
                                    onClick={() => setWaFeedbackStars(n)}
                                    className="clickable"
                                  >
                                    <Star
                                      className={cn(
                                        'icon-xl',
                                        n <= waFeedbackStars
                                          ? 'star-filled'
                                          : 'text-pale'
                                      )}
                                    />
                                  </button>
                                ))}
                              </div>
                              <button
                                type="button"
                                onClick={() => {
                                  const cust = companyCustomers.find((c) => c.id === t.customerId) || companyCustomers[0]
                                  submitFeedback(t.id, {
                                    rating: waFeedbackStars,
                                    comment: 'Rated from ticket progress view',
                                    actor: cust,
                                  })
                                }}
                                className="public-support-portal-submit-rating-button"
                              >
                                Submit Rating
                              </button>
                            </div>
                          )}
                        </div>
                      )
                    })()}
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* RAISE TICKET MODAL */}
      <Modal
        open={raiseModalOpen}
        onClose={() => setRaiseModalOpen(false)}
        title={createdTicketId ? 'Ticket Raised Successfully' : 'Raise a Support Ticket'}
        description={
          createdTicketId
            ? 'Save your reference ID to track live status anytime — no login needed.'
            : `Create a support request for ${activeCompany.name}.`
        }
        size="md"
      >
        {createdTicketId ? (
          <div className="public-support-portal-reference-id-stack">
            <div className="public-support-portal-icon-box-5">
              <CheckCircle2 className="public-support-portal-check-circle2-icon" />
            </div>
            <div>
              <div className="caps-label-bold">
                Reference ID
              </div>
              <div className="public-support-portal-created-ticket-id-text">
                {createdTicketId}
              </div>
            </div>
            <p className="public-support-portal-automatic-acknowledgement-text">
              An automatic acknowledgement has been recorded and our team will respond based on your
              priority SLA.
            </p>
            <div className="public-support-portal-track-my-ticket-row">
              <Button
                variant="primary"
                onClick={() => {
                  setRaiseModalOpen(false)
                  setLookupId(createdTicketId)
                  navigate('/portal/tickets')
                }}
              >
                Track My Ticket
              </Button>
              <Button variant="secondary" onClick={() => setRaiseModalOpen(false)}>
                Done
              </Button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleRaiseSubmit} className="stack-md">
            <div>
              <label className="field-label-tight">
                Description <span className="required-mark">*</span>
              </label>
              <textarea
                rows={4}
                maxLength={600}
                value={formDescription}
                onChange={(e) => setFormDescription(e.target.value)}
                placeholder="Description"
                required
                className="public-support-portal-description-textarea-2"
              />
              <div className="public-support-portal-text-3">
                {formDescription.length} / 600
              </div>
            </div>

            <div>
              <label className="field-label-tight">
                Subject <span className="required-mark">*</span>
              </label>
              <input
                type="text"
                value={formTitle}
                onChange={(e) => setFormTitle(e.target.value)}
                placeholder="Subject"
                required
                className="public-support-portal-subject-input-2"
              />
            </div>

            {/* Document (Optional) */}
            <div className="field-stack">
              <div className="text-small-semibold-body">Document (Optional)</div>
              <p className="text-tiny-muted">
                Add up to 3 documents. Max file size 10 MB.
              </p>
              <label className="public-support-portal-upload-document-field-label-2">
                <Upload className="icon-md" />
                <span>Upload document</span>
                <input
                  type="file"
                  multiple
                  accept="image/*,.pdf,.doc,.docx,.txt"
                  onChange={handlePortalDocUpload}
                  disabled={formDocs.length >= 3}
                  className="is-hidden"
                />
              </label>
              {formDocs.length > 0 && (
                <div className="public-support-portal-row-4">
                  {formDocs.map((doc, idx) => (
                    <span
                      key={`${doc.name}-${idx}`}
                      className="public-support-portal-name-label"
                    >
                      <FileText className="public-support-portal-file-text-icon" />
                      <span className="public-support-portal-name-label-2">{doc.name}</span>
                      <button
                        type="button"
                        onClick={() => setFormDocs((prev) => prev.filter((_, i) => i !== idx))}
                        className="public-support-portal-wa-form-docs-button"
                      >
                        <X className="icon-xs" />
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </div>

            {/* Department (Synced from Admin side, NO search/add) */}
            <div>
              <label className="field-label-tight">Department</label>
              <select
                value={formDept || adminDepartments[0] || ''}
                onChange={(e) => setFormDept(e.target.value)}
                className="public-support-portal-form-dept-select"
              >
                {adminDepartments.map((dept) => (
                  <option key={dept} value={dept}>
                    {dept}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-grid">
              <div>
                <label className="field-label-tight">Test field</label>
                <input
                  type="text"
                  value={formTestField}
                  onChange={(e) => setFormTestField(e.target.value)}
                  placeholder="Test field"
                  className="public-support-portal-subject-input-2"
                />
              </div>
              <div>
                <label className="field-label-tight">
                  dept (Optional)
                </label>
                <input
                  type="text"
                  value={formOptDept}
                  onChange={(e) => setFormOptDept(e.target.value)}
                  placeholder="dept (Optional)"
                  className="public-support-portal-subject-input-2"
                />
              </div>
            </div>

            <div className="public-support-portal-cancel-actions">
              <Button variant="secondary" type="button" onClick={() => setRaiseModalOpen(false)}>
                Cancel
              </Button>
              <button
                type="submit"
                disabled={submitting}
                className="public-support-portal-submitting-button"
              >
                <Sparkles className="icon-md-fixed" />
                <span>{submitting ? 'Submitting...' : 'Submit Ticket'}</span>
              </button>
            </div>
          </form>
        )}
      </Modal>

      {/* TICKET TRACK & REPLY MODAL */}
      <Modal
        open={Boolean(detailTicket)}
        onClose={() => setDetailTicketId(null)}
        title={detailTicket ? `${detailTicket.id} — ${detailTicket.title}` : ''}
        description={
          detailTicket
            ? `Raised ${formatShortDate(detailTicket.createdAt)} • ${detailTicket.category}`
            : ''
        }
        size="lg"
      >
        {detailTicket && (
          <div className="stack-md">
            {/* 4-Step Ticket Tracking Stepper (Image 7 style) */}
            {(() => {
              const stepIdx =
                detailTicket.status === 'new'
                  ? 0
                  : detailTicket.status === 'assigned'
                  ? 1
                  : ['in_progress', 'on_hold', 'approval', 'jira_dev'].includes(detailTicket.status)
                  ? 2
                  : 3
              const steps = [
                { num: '01', label: 'Ticket Raised' },
                { num: '02', label: 'Assigned / To Do' },
                { num: '03', label: 'In Progress' },
                { num: '04', label: 'Resolved / Complete' },
              ]
              return (
                <div className="public-support-portal-block-2">
                  <div className="public-support-portal-bar">
                    {steps.map((st, idx) => {
                      const done = idx <= stepIdx
                      return (
                        <div key={st.num} className="public-support-portal-num-column">
                          {idx < steps.length - 1 && (
                            <div
                              className={cn(
                                'public-support-portal-layer-2',
                                idx < stepIdx ? 'public-support-portal-layer-2-idx' : 'public-support-portal-layer-2-not-idx'
                              )}
                            />
                          )}
                          <div
                            className={cn(
                              'public-support-portal-num-icon-box',
                              done
                                ? 'public-support-portal-num-icon-box-done'
                                : 'public-support-portal-num-icon-box-not-done'
                            )}
                          >
                            {st.num}
                          </div>
                          <span
                            className={cn(
                              'public-support-portal-label-5',
                              done ? 'text-strong' : 'text-faint'
                            )}
                          >
                            {st.label}
                          </span>
                        </div>
                      )
                    })}
                  </div>
                </div>
              )
            })()}

            <div className="wrap-row">
              <StatusBadge status={detailTicket.status} />
              <PriorityBadge priority={detailTicket.priority} />
              {detailTicket.jiraKey && (
                <Badge tone="purple">
                  <span className="code-text">{detailTicket.jiraKey}</span>
                </Badge>
              )}
            </div>

            <div className="public-support-portal-description-panel">
              {detailTicket.description}
            </div>

            <div className="public-support-portal-public-timeline-messages-stack">
              <div className="public-support-portal-channel-mode-text">
                Public Timeline &amp; Messages
              </div>
              {detailMessages.length === 0 ? (
                <div className="public-support-portal-messages-yet-add-text">
                  No messages yet. Add a reply below.
                </div>
              ) : (
                detailMessages.map((m) => (
                  <div
                    key={m.id}
                    className={cn(
                      'public-support-portal-ask-eva-automation-panel',
                      m.type === 'system'
                        ? 'public-support-portal-ask-eva-automation-panel-system'
                        : 'public-support-portal-ask-eva-automation-panel-not-system'
                    )}
                  >
                    <div className="public-support-portal-ask-eva-automation-bar">
                      <span className="text-semibold">
                        {m.type === 'system'
                          ? 'AskEva Automation'
                          : users.find((u) => u.id === m.senderId)?.name || 'Customer'}
                      </span>
                      <span>{formatShortDateTime(m.createdAt)}</span>
                    </div>
                    <p>{m.body}</p>
                  </div>
                ))
              )}
            </div>

            <form onSubmit={handleSendPublicReply} className="public-support-portal-reply-form">
              <input
                type="text"
                value={replyText}
                onChange={(e) => setReplyText(e.target.value)}
                placeholder="Write a public reply..."
                className="public-support-portal-write-public-reply-input"
              />
              <Button variant="primary" size="sm" type="submit">
                <Send className="icon-sm" />
                Reply
              </Button>
            </form>
          </div>
        )}
      </Modal>

      {/* REOPEN REASON MODAL */}
      <Modal
        open={Boolean(reopenModalTicketId)}
        onClose={() => setReopenModalTicketId(null)}
        title="Reopen Ticket"
        description="Tell us what is still not fixed so our team can continue working on it."
        size="sm"
      >
        <div className="stack-md">
          <textarea
            rows={3}
            value={reopenReason}
            onChange={(e) => setReopenReason(e.target.value)}
            placeholder="Mandatory reason for reopening..."
            className="public-support-portal-mandatory-reason-reopening-textarea"
          />
          <div className="form-actions">
            <Button variant="secondary" onClick={() => setReopenModalTicketId(null)}>
              Cancel
            </Button>
            <Button
              variant="danger"
              disabled={!reopenReason.trim()}
              onClick={handleConfirmReopen}
            >
              Confirm Reopen
            </Button>
          </div>
        </div>
      </Modal>

      {/* FEEDBACK RATING MODAL */}
      <Modal
        open={Boolean(feedbackTicketId)}
        onClose={() => setFeedbackTicketId(null)}
        title="Rate Your Experience"
        description="Help us improve our support quality."
        size="sm"
      >
        <div className="stack-md">
          <div className="public-support-portal-row-5">
            {[1, 2, 3, 4, 5].map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => setFeedbackRating(n)}
                className="public-support-portal-feedback-rating-button"
                aria-label={`Rate ${n} stars`}
              >
                <Star
                  className={cn(
                    'public-support-portal-star-icon-4',
                    n <= feedbackRating
                      ? 'star-filled'
                      : 'public-support-portal-star-icon-4-not-state'
                  )}
                />
              </button>
            ))}
          </div>
          <textarea
            rows={3}
            value={feedbackComment}
            onChange={(e) => setFeedbackComment(e.target.value)}
            placeholder="Optional comment..."
            className="public-support-portal-mandatory-reason-reopening-textarea"
          />
          <div className="form-actions">
            <Button variant="secondary" onClick={() => setFeedbackTicketId(null)}>
              Skip
            </Button>
            <Button variant="primary" onClick={handleSaveFeedback}>
              <Headphones className="icon-md" />
              Submit Rating
            </Button>
          </div>
        </div>
      </Modal>

      {/* EDIT TICKET MODAL */}
      <Modal
        open={Boolean(editTicketTarget)}
        onClose={() => setEditTicketTarget(null)}
        title={`Edit Ticket ${editTicketTarget?.id || ''}`}
        description="Update ticket subject, department, priority, or description."
        size="md"
      >
        {editTicketTarget && (
          <form
            onSubmit={(e) => {
              e.preventDefault()
              if (!editTicketTarget.title.trim()) return
              updateTicket(editTicketTarget.id, {
                title: editTicketTarget.title.trim(),
                description: editTicketTarget.description.trim(),
                department: editTicketTarget.department,
                category: editTicketTarget.department,
                priority: editTicketTarget.priority,
              })
              setEditTicketTarget(null)
            }}
            className="stack-md"
          >
            <div>
              <label className="field-label-tight">Subject</label>
              <input
                type="text"
                value={editTicketTarget.title}
                onChange={(e) =>
                  setEditTicketTarget({ ...editTicketTarget, title: e.target.value })
                }
                className="public-support-portal-edit-ticket-target-input"
                required
              />
            </div>
            <div className="form-grid">
              <div>
                <label className="field-label-tight">
                  Department
                </label>
                <select
                  value={editTicketTarget.department}
                  onChange={(e) =>
                    setEditTicketTarget({ ...editTicketTarget, department: e.target.value })
                  }
                  className="public-support-portal-edit-ticket-target-select"
                >
                  {adminDepartments.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="field-label-tight">Priority</label>
                <select
                  value={editTicketTarget.priority}
                  onChange={(e) =>
                    setEditTicketTarget({ ...editTicketTarget, priority: e.target.value })
                  }
                  className="public-support-portal-edit-ticket-target-select"
                >
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                </select>
              </div>
            </div>
            <div>
              <label className="field-label-tight">
                Description
              </label>
              <textarea
                rows={4}
                value={editTicketTarget.description}
                onChange={(e) =>
                  setEditTicketTarget({ ...editTicketTarget, description: e.target.value })
                }
                className="public-support-portal-mandatory-reason-reopening-textarea"
              />
            </div>
            <div className="form-actions">
              <Button variant="secondary" type="button" onClick={() => setEditTicketTarget(null)}>
                Cancel
              </Button>
              <Button variant="primary" type="submit">
                Save Changes
              </Button>
            </div>
          </form>
        )}
      </Modal>

      {/* CANCEL TICKET POLICY MODAL */}
      <Modal
        open={Boolean(cancelTicketTarget)}
        onClose={() => setCancelTicketTarget(null)}
        title={`Cancel Ticket ${cancelTicketTarget?.id || ''}`}
        description={
          cancellationPolicies.requireApproval && !cancellationPolicies.autoCancelWhenPermitted
            ? 'Your cancellation request will be reviewed by the support team.'
            : 'This will cancel the ticket and preserve it in your ticket timeline.'
        }
        size="sm"
      >
        {cancelTicketTarget && (
          <form
            onSubmit={(e) => {
              e.preventDefault()
              const actor =
                currentUser && normalizeRole(currentUser.role, currentUser.tier) === 'CUSTOMER'
                  ? currentUser
                  : companyCustomers[0]
              const res = requestOrCancelTicket(
                cancelTicketTarget.id,
                { reason: cancelReason, remarks: cancelRemarks },
                actor,
                cancellationPolicies
              )
              if (res?.ok) {
                setCancelTicketTarget(null)
              }
            }}
            className="stack-form"
          >
            <div>
              <label className="field-label-tight">
                Cancellation Reason {cancellationPolicies.reasonMandatory !== false && '*'}
              </label>
              <textarea
                rows={3}
                value={cancelReason}
                onChange={(e) => setCancelReason(e.target.value)}
                placeholder="Explain why you want to cancel this ticket..."
                required={cancellationPolicies.reasonMandatory !== false}
                className="public-support-portal-explain-why-you-textarea"
              />
            </div>
            {cancellationPolicies.allowCustomerRemarks !== false && (
              <div>
                <label className="field-label-tight">
                  Additional Remarks (Optional)
                </label>
                <input
                  type="text"
                  value={cancelRemarks}
                  onChange={(e) => setCancelRemarks(e.target.value)}
                  placeholder="Optional remarks..."
                  className="public-support-portal-optional-remarks-input"
                />
              </div>
            )}
            <div className="form-actions">
              <Button variant="secondary" type="button" onClick={() => setCancelTicketTarget(null)}>
                Close
              </Button>
              <Button variant="danger" type="submit">
                Confirm Cancellation
              </Button>
            </div>
          </form>
        )}
      </Modal>

      {/* DELETE TICKET CONFIRMATION */}
      <ConfirmDialog
        open={Boolean(confirmDeleteTicket)}
        onClose={() => setConfirmDeleteTicket(null)}
        onConfirm={() => {
          if (confirmDeleteTicket) {
            deleteTicket(confirmDeleteTicket.id)
            if (detailTicketId === confirmDeleteTicket.id) setDetailTicketId(null)
          }
          setConfirmDeleteTicket(null)
        }}
        title={`Delete ${confirmDeleteTicket?.id}?`}
        description="This permanently deletes the ticket and its conversation history."
        confirmLabel="Delete"
        variant="danger"
      />
    </div>
  )
}
