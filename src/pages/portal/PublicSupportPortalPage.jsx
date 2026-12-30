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
  'bg-emerald-700',
  'bg-green-700',
  'bg-blue-700',
  'bg-indigo-700',
  'bg-teal-700',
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
      className="min-h-screen text-slate-900"
      style={{ backgroundColor: portalBranding.backgroundColor || '#F4F8F4' }}
    >
      {/* Top Portal Navbar */}
      <header
        className="sticky top-0 z-30 h-16 border-b border-slate-200 px-4 sm:px-6 lg:px-8"
        style={{ backgroundColor: portalBranding.headerColor || '#FFFFFF' }}
      >
        <div className="max-w-7xl mx-auto h-full flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => navigate('/portal')}
              className="flex items-center gap-2.5 shrink-0 cursor-pointer"
            >
              {portalBranding.showLogo !== false && (
                <img
                  src={portalBranding.logoUrl || '/askeva-logo.png'}
                  alt="Portal Logo"
                  className="w-9 h-9 rounded-xl object-cover shadow-sm"
                />
              )}
              <div className="text-left leading-tight hidden sm:block">
                <div className="text-sm font-bold text-slate-900 tracking-tight">
                  {portalBranding.displayName || 'ASK EVA'}
                </div>
                <div className="text-[11px] text-slate-500">
                  {portalBranding.tagline || 'Ticketing Cloud'}
                </div>
              </div>
            </button>
            <span className="text-slate-300 hidden sm:inline">/</span>
            <span className="text-sm font-semibold text-slate-900 truncate">
              {activeCompany.name}
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                resetWhatsApp()
                setWaOpen(true)
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-brand-300 bg-white hover:bg-brand-50 text-brand-700 text-xs font-semibold transition-colors cursor-pointer"
            >
              <MessageCircle className="w-3.5 h-3.5" />
              <span className="hidden md:inline">Raise via WhatsApp</span>
              <span className="md:hidden">WhatsApp</span>
            </button>

            {!isMyTicketsView && (
              <button
                type="button"
                onClick={() => navigate('/portal/tickets')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold transition-colors cursor-pointer"
              >
                <Ticket className="w-3.5 h-3.5" />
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
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-rose-50 hover:border-rose-200 hover:text-rose-600 text-slate-700 text-xs font-semibold transition-colors cursor-pointer"
            >
              <span className="hidden sm:inline">
                {currentUser ? 'Sign out' : 'Sign In'}
              </span>
            </button>
          </div>
        </div>
      </header>

      {/* VIEW 2: MY TICKETS & SELF-SERVICE PORTAL (Image 3 reference) */}
      {isMyTicketsView ? (
        <main className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
                My Tickets Portal 
              </h1>
              <p className="text-sm text-slate-600 mt-1">
                View raised tickets, track status, verify fixes, reopen, or rate your experience —
                no login required.
              </p>
            </div>
            <button
              type="button"
              onClick={() => openRaiseModal()}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-sm font-semibold shadow-sm transition-colors cursor-pointer shrink-0"
            >
              <Plus className="w-4 h-4" />
              <span>Raise New Ticket</span>
            </button>
          </div>

          {/* Automatic Pending Feedback Banner (Website) */}
          {pendingFeedbackTickets.length > 0 && (
            <div className="rounded-2xl bg-amber-50 border border-amber-200 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-sm">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
                  <Star className="w-5 h-5 fill-amber-400 text-amber-500" />
                </div>
                <div>
                  <div className="text-sm font-bold text-slate-900">
                    Feedback Pending ({pendingFeedbackTickets.length})
                  </div>
                  <p className="text-xs text-slate-600 mt-0.5">
                    Ticket <span className="font-mono font-bold text-slate-800">{pendingFeedbackTickets[0].id}</span>{' '}
                    ({pendingFeedbackTickets[0].title}) is complete — please share your rating.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setFeedbackTicketId(pendingFeedbackTickets[0].id)}
                className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold shrink-0 transition-colors cursor-pointer"
              >
                Rate Now
              </button>
            </div>
          )}

          {/* Filter Bar: Date Wise + Ticket Reference Lookup */}
          <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm grid grid-cols-1 md:grid-cols-2 gap-3.5 items-end">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Filter by Date
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="date"
                  value={selectedDate}
                  onChange={(e) => setSelectedDate(e.target.value)}
                  className="flex-1 h-9 px-3 rounded-lg border border-slate-200 bg-white text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-brand-500"
                />
                {selectedDate && (
                  <button
                    type="button"
                    onClick={() => setSelectedDate('')}
                    className="h-9 px-3 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-semibold text-slate-700 cursor-pointer shrink-0"
                  >
                    Clear
                  </button>
                )}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Lookup by Ticket Reference
              </label>
              <input
                type="text"
                value={lookupId}
                onChange={(e) => setLookupId(e.target.value)}
                placeholder="e.g., ASK-101"
                className="w-full h-9 px-3 rounded-lg border border-slate-200 bg-white text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-brand-500"
              />
            </div>
          </div>

          {/* Compact Ticket Cards List */}
          <div className="space-y-2.5">
            {myPortalTickets.length === 0 ? (
              <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center space-y-3">
                <Ticket className="w-10 h-10 text-slate-300 mx-auto" />
                <div className="text-sm font-semibold text-slate-700">No tickets found</div>
                <p className="text-xs text-slate-500">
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
                    className="bg-white rounded-xl border border-slate-200 px-4 py-3 shadow-sm hover:border-brand-300 transition-colors"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="flex items-start sm:items-center gap-3 min-w-0">
                        <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-brand-100 text-brand-800 font-mono text-[11px] font-bold shrink-0">
                          {t.id}
                        </span>
                        <div className="min-w-0">
                          <h3 className="text-sm font-bold text-slate-900 truncate">{t.title}</h3>
                          <p className="text-[11px] text-slate-500 mt-0.5">
                            {formatShortDateTime(t.createdAt)} • {t.department || t.category || 'Support'}
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <StatusBadge status={t.status} />
                        <PriorityBadge priority={t.priority} />
                        {t.jiraKey && (
                          <Badge tone="purple">
                            <span className="font-mono">{t.jiraKey}</span>
                          </Badge>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 mt-2.5 pt-2.5 border-t border-slate-100">
                      <button
                        type="button"
                        onClick={() => setDetailTicketId(t.id)}
                        className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-800 transition-colors cursor-pointer"
                      >
                        <Ticket className="w-3.5 h-3.5 text-slate-500" />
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
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-slate-200 bg-white hover:bg-brand-50 hover:border-brand-300 text-xs font-semibold text-slate-700 hover:text-brand-700 transition-colors cursor-pointer"
                      >
                        <Pencil className="w-3.5 h-3.5" />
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
                            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-amber-200 bg-white hover:bg-amber-50 text-xs font-semibold text-amber-700 transition-colors cursor-pointer"
                          >
                            <span>Cancel Ticket</span>
                          </button>
                        )}

                      <button
                        type="button"
                        onClick={() => setConfirmDeleteTicket(t)}
                        title="Delete Ticket"
                        aria-label={`Delete ${t.id}`}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-rose-200 bg-white hover:bg-rose-50 text-xs font-semibold text-rose-600 transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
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
                            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-brand-600 hover:bg-brand-700 text-white text-xs font-semibold transition-colors cursor-pointer"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>Approve Fix</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setDetailTicketId(t.id)
                              setReopenModalTicketId(t.id)
                            }}
                            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg border border-rose-200 bg-white hover:bg-rose-50 text-rose-700 text-xs font-semibold transition-colors cursor-pointer"
                          >
                            <RotateCcw className="w-3.5 h-3.5" />
                            <span>Reopen</span>
                          </button>
                        </>
                      )}

                      {isClosed && rating && (
                        <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-amber-50 border border-amber-200 text-amber-800 text-xs font-semibold">
                          <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                          {rating}/5 Reviewed
                        </span>
                      )}

                      {isClosed && !rating && (
                        <button
                          type="button"
                          onClick={() => setFeedbackTicketId(t.id)}
                          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg border border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-800 text-xs font-semibold transition-colors cursor-pointer"
                        >
                          <Star className="w-3.5 h-3.5" />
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
        <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-8">
          {/* Dark Emerald Hero Banner */}
          <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#0B3B1E] via-[#12522B] to-[#1A6B35] text-white p-6 sm:p-10 shadow-lg">
            <div
              className="absolute inset-0 opacity-10 pointer-events-none"
              style={{
                backgroundImage:
                  'radial-gradient(circle at 2px 2px, rgba(255,255,255,0.45) 1px, transparent 0)',
                backgroundSize: '26px 26px',
              }}
            />
            <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
              <div className="lg:col-span-7 space-y-4">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 border border-white/20 font-medium">
                    <span className="w-2 h-2 rounded-full bg-emerald-300 animate-pulse" />
                    Support Online • 9:00 AM – 8:00 PM
                  </span>
                  <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-white/15 border border-white/20 font-medium">
                    <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                    4.9 (48+ ratings)
                  </span>
                  <span className="px-3 py-1 rounded-full bg-white/10 border border-white/20 font-medium">
                    Helpdesk Portal
                  </span>
                </div>

                <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight leading-tight">
                  {activeCompany.name} Support
                </h1>
                <p className="text-sm sm:text-base text-emerald-100/90 max-w-xl leading-relaxed">
                  SLA-backed technical support, bug tracking, feature requests, and live resolution
                  updates — raise a ticket instantly with no login required.
                </p>

                <div className="flex flex-wrap items-center gap-4 text-xs text-emerald-100/80 pt-1">
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5" />
                    Central &amp; East Bengaluru
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5" />
                    Asia/Kolkata
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => openRaiseModal()}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#2E9E2B] hover:bg-[#258523] text-white text-sm font-semibold shadow-sm transition-colors cursor-pointer"
                  >
                    <Ticket className="w-4 h-4" />
                    <span>Raise Ticket</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      document
                        .getElementById('support-topics-section')
                        ?.scrollIntoView({ behavior: 'smooth' })
                    }
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/25 text-white text-sm font-semibold transition-colors cursor-pointer"
                  >
                    <LifeBuoy className="w-4 h-4" />
                    <span>Find a topic</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      resetWhatsApp()
                      setWaOpen(true)
                    }}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/25 text-white text-sm font-semibold transition-colors cursor-pointer"
                  >
                    <MessageCircle className="w-4 h-4" />
                    <span>WhatsApp</span>
                  </button>
                </div>
              </div>

              {/* Right Glass Quick Panel */}
              <div className="lg:col-span-5">
                <div className="rounded-2xl bg-white/10 backdrop-blur-md border border-white/20 p-5 space-y-4">
                  <div>
                    <div className="text-[11px] font-bold uppercase tracking-wider text-emerald-200">
                      Expected Response Targets
                    </div>
                    <div className="text-sm font-bold text-white mt-0.5">
                      Choose a priority to start immediately
                    </div>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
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
                        className="px-2.5 py-2 rounded-lg bg-white/10 hover:bg-white/25 border border-white/20 text-[11px] font-semibold text-white transition-colors cursor-pointer"
                      >
                        {chip.label}
                      </button>
                    ))}
                  </div>

                  <div className="grid grid-cols-3 gap-3 pt-2 border-t border-white/15 text-center">
                    <div>
                      <div className="text-lg font-extrabold">{SUPPORT_TOPICS.length}</div>
                      <div className="text-[11px] text-emerald-200">Topics</div>
                    </div>
                    <div>
                      <div className="text-lg font-extrabold">{companyTeam.length}</div>
                      <div className="text-[11px] text-emerald-200">Specialists</div>
                    </div>
                    <div>
                      <div className="text-lg font-extrabold">{openCount}</div>
                      <div className="text-[11px] text-emerald-200">Open</div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* Main 3-Column Layout */}
          {pendingFeedbackTickets.length > 0 && (
            <div className="rounded-2xl bg-amber-50 border border-amber-200 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-sm">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
                  <Star className="w-5 h-5 fill-amber-400 text-amber-500" />
                </div>
                <div>
                  <div className="text-sm font-bold text-slate-900">
                    Feedback Pending ({pendingFeedbackTickets.length})
                  </div>
                  <p className="text-xs text-slate-600 mt-0.5">
                    Ticket <span className="font-mono font-bold text-slate-800">{pendingFeedbackTickets[0].id}</span>{' '}
                    ({pendingFeedbackTickets[0].title}) is complete. Rate your experience!
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setFeedbackTicketId(pendingFeedbackTickets[0].id)}
                className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold shrink-0 transition-colors cursor-pointer"
              >
                Rate Now
              </button>
            </div>
          )}

          <div id="support-topics-section" className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left Sidebar Filters */}
            <aside className="lg:col-span-3 space-y-4 lg:sticky lg:top-24">
              <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm space-y-2">
                <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400 px-2 pb-1">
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
                        'w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer',
                        active
                          ? 'bg-brand-50 text-brand-800 border border-brand-200'
                          : 'text-slate-600 hover:bg-slate-50 border border-transparent'
                      )}
                    >
                      <span className="truncate">{cat.label}</span>
                      <span
                        className={cn(
                          'px-1.5 py-0.5 rounded-full text-[10px] font-bold',
                          active ? 'bg-brand-600 text-white' : 'bg-slate-100 text-slate-500'
                        )}
                      >
                        {categoryCounts[cat.key] || 0}
                      </span>
                    </button>
                  )
                })}
              </div>

              <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm space-y-3">
                <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  Channel Mode
                </div>
                <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-slate-100">
                  {['All', 'Portal', 'WhatsApp'].map((mode) => (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => setSelectedChannel(mode)}
                      className={cn(
                        'py-1.5 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer',
                        selectedChannel === mode
                          ? 'bg-white text-slate-900 shadow-sm'
                          : 'text-slate-500 hover:text-slate-800'
                      )}
                    >
                      {mode}
                    </button>
                  ))}
                </div>
              </div>

              <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm space-y-2.5 text-xs">
                <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  Support Hours
                </div>
                <div className="flex items-center justify-between text-slate-700">
                  <span>Mon – Sat</span>
                  <span className="font-semibold">9 AM – 8 PM</span>
                </div>
                <div className="flex items-center justify-between text-slate-700">
                  <span>Sunday</span>
                  <span className="font-semibold">10 AM – 6 PM</span>
                </div>
              </div>
            </aside>

            {/* Center Content */}
            <div className="lg:col-span-6 space-y-8">
              {/* Support Topics List */}
              <section className="space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                  <div>
                    <h2 className="text-lg font-bold text-slate-900">Support Topics</h2>
                    <p className="text-xs text-slate-500">
                      Showing {filteredTopics.length} of {SUPPORT_TOPICS.length} quick-raise topics
                    </p>
                  </div>
                  <div className="relative w-full sm:w-56">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
                    <input
                      type="text"
                      value={topicSearch}
                      onChange={(e) => setTopicSearch(e.target.value)}
                      placeholder="Search topics..."
                      className="w-full h-9 pl-8 pr-3 rounded-xl border border-slate-200 bg-white text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-brand-500"
                    />
                  </div>
                </div>

                <div className="bg-white rounded-2xl border border-slate-200 divide-y divide-slate-100 shadow-sm overflow-hidden">
                  {filteredTopics.map((topic) => (
                    <div
                      key={topic.id}
                      className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-brand-50/30 transition-colors"
                    >
                      <div className="space-y-1 min-w-0">
                        <h3 className="text-sm font-bold text-slate-900">{topic.title}</h3>
                        <p className="text-xs text-slate-600 leading-relaxed">
                          {topic.description}
                        </p>
                      </div>

                      <div className="flex sm:flex-col items-center sm:items-end justify-between gap-2 shrink-0">
                        <div className="text-sm font-bold text-slate-900">{topic.slaLabel}</div>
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
                          className="px-4 py-1.5 rounded-lg border border-slate-200 bg-white hover:border-brand-400 hover:bg-brand-50 text-xs font-semibold text-slate-800 transition-colors cursor-pointer"
                        >
                          Raise
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </section>

              {/* Support Team */}
              <section className="space-y-4">
                <div>
                  <h2 className="text-lg font-bold text-slate-900">Support Team</h2>
                  <p className="text-xs text-slate-500">
                    Dedicated L1/L2 specialists and escalation leads ready to assist
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                  {companyTeam.map((member, idx) => (
                    <div
                      key={member.id}
                      className="bg-white rounded-2xl border border-slate-200 p-5 text-center shadow-sm space-y-2.5"
                    >
                      <div
                        className={cn(
                          'w-12 h-12 rounded-full text-white font-bold text-sm flex items-center justify-center mx-auto shadow-sm',
                          AVATAR_BG[idx % AVATAR_BG.length]
                        )}
                      >
                        {getInitials(member.name)}
                      </div>
                      <div>
                        <div className="text-sm font-bold text-slate-900 truncate">{member.name}</div>
                        <div className="text-[11px] text-slate-500 truncate">
                          {member.tier ? `Agent ${member.tier} Specialist` : 'Escalation Lead'}
                        </div>
                      </div>
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-50 border border-amber-200 text-amber-800 text-[11px] font-semibold">
                        <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                        {(4.8 + (idx % 3) * 0.1).toFixed(1)}
                      </span>
                    </div>
                  ))}
                </div>
              </section>

              {/* Knowledge Base & Escalation Highlight */}
              <section className="space-y-4">
                <div>
                  <h2 className="text-lg font-bold text-slate-900">Guides &amp; Escalation</h2>
                  <p className="text-xs text-slate-500">
                    Helpful resources and direct priority escalation options
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {QUICK_KB_GUIDES.map((g) => (
                    <div
                      key={g.id}
                      className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm flex flex-col justify-between space-y-4"
                    >
                      <div className="space-y-1.5">
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-brand-50 text-brand-700 text-[10px] font-semibold">
                          <BookOpen className="w-3 h-3" />
                          {g.badge}
                        </span>
                        <h3 className="text-sm font-bold text-slate-900">{g.title}</h3>
                        <p className="text-xs text-slate-500">{g.subtitle}</p>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold text-slate-600">{g.meta}</span>
                        <button
                          type="button"
                          onClick={() => navigate('/portal/tickets')}
                          className="px-3 py-1 rounded-lg border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-800 cursor-pointer"
                        >
                          View
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Dark Highlight Card */}
                <div className="rounded-2xl bg-[#0E2E18] text-white p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-md">
                  <div className="space-y-1">
                    <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-emerald-300">
                      <Zap className="w-3.5 h-3.5" />
                      Priority Escalation Guarantee
                    </div>
                    <div className="text-base font-bold">Need urgent help with an active issue?</div>
                    <div className="text-xs text-emerald-200/80">
                      Track your ticket ID or start a WhatsApp support chat instantly.
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => openRaiseModal({ priority: 'critical', category: 'Bug' })}
                    className="px-4 py-2 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-[#0B2613] text-xs font-bold shrink-0 transition-colors cursor-pointer"
                  >
                    Escalate Now
                  </button>
                </div>
              </section>

              {/* Customer Reviews */}
              <section className="space-y-3">
                <h2 className="text-lg font-bold text-slate-900">Customer Reviews</h2>
                <div className="space-y-3">
                  {ratedReviews.map((rev) => (
                    <div
                      key={rev.id}
                      className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-bold text-slate-900">{rev.name}</span>
                        <div className="flex items-center gap-0.5">
                          {Array.from({ length: 5 }).map((_, i) => (
                            <Star
                              key={i}
                              className={cn(
                                'w-3.5 h-3.5',
                                i < rev.rating
                                  ? 'fill-amber-400 text-amber-400'
                                  : 'text-slate-200'
                              )}
                            />
                          ))}
                        </div>
                      </div>
                      <p className="text-xs text-slate-600 italic">&ldquo;{rev.comment}&rdquo;</p>
                      <div className="text-[11px] text-slate-400">{rev.topic}</div>
                    </div>
                  ))}
                </div>
              </section>
            </div>

            {/* Right Sticky Action Card */}
            <aside className="lg:col-span-3 space-y-4 lg:sticky lg:top-24">
              <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4">
                <div>
                  <h3 className="text-sm font-bold text-slate-900">{activeCompany.name} Support</h3>
                  <div className="flex items-center gap-1.5 mt-1 text-xs text-slate-600">
                    <span className="font-bold text-slate-900">4.9</span>
                    <div className="flex items-center">
                      {Array.from({ length: 5 }).map((_, i) => (
                        <Star key={i} className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                      ))}
                    </div>
                    <span className="text-slate-400">(48)</span>
                  </div>
                </div>

                <div className="space-y-2.5">
                  <button
                    type="button"
                    onClick={() => openRaiseModal()}
                    className="w-full py-2.5 px-4 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-sm font-semibold flex items-center justify-center gap-2 shadow-sm transition-colors cursor-pointer"
                  >
                    <Ticket className="w-4 h-4" />
                    <span>Raise a Ticket</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      resetWhatsApp()
                      setWaOpen(true)
                    }}
                    className="w-full py-2.5 px-4 rounded-xl border border-brand-300 bg-white hover:bg-brand-50 text-brand-700 text-sm font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer"
                  >
                    <MessageCircle className="w-4 h-4" />
                    <span>Raise via WhatsApp</span>
                  </button>
                </div>

                <div className="pt-3 border-t border-slate-100 space-y-2.5 text-xs text-slate-600">
                  <div className="flex items-center gap-2">
                    <Zap className="w-3.5 h-3.5 text-brand-600 shrink-0" />
                    <span>Auto-generated #ASK ticket ID</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-brand-600 shrink-0" />
                    <span>Live SLA tracking &amp; status updates</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="w-3.5 h-3.5 text-brand-600 shrink-0" />
                    <span>No customer login required</span>
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4">
                <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  Support Desks ({SUPPORT_DESKS.length})
                </div>
                {SUPPORT_DESKS.map((desk) => (
                  <div key={desk.name} className="space-y-1 text-xs">
                    <div className="font-bold text-slate-900">{desk.name}</div>
                    <div className="text-slate-500 flex items-start gap-1.5 leading-relaxed">
                      <MapPin className="w-3.5 h-3.5 mt-0.5 shrink-0 text-slate-400" />
                      <span>{desk.address}</span>
                    </div>
                    <div className="text-slate-500 flex items-center gap-1.5">
                      <Phone className="w-3.5 h-3.5 shrink-0 text-slate-400" />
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
          <div className="fixed inset-0 z-50 flex justify-end">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setWaOpen(false)}
              className="fixed inset-0 bg-slate-900/35 backdrop-blur-[2px]"
            />
            <motion.div
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', stiffness: 320, damping: 32 }}
              className="relative z-10 w-full max-w-md bg-[#EFEAE2] h-full shadow-2xl flex flex-col overflow-hidden"
            >
              {/* Top Chat Header */}
              <div className="bg-white border-b border-slate-200 px-4 py-3.5 flex items-center justify-between gap-3 shrink-0">
                <div className="flex items-center gap-2.5 min-w-0">
                  <button
                    type="button"
                    onClick={() => setWaOpen(false)}
                    aria-label="Close WhatsApp assistant"
                    className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                  <div className="w-8 h-8 rounded-full bg-brand-100 text-brand-700 flex items-center justify-center shrink-0">
                    <MessageCircle className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-sm font-bold text-slate-900 truncate">
                      WhatsApp Support Assistant
                    </div>
                    <div className="text-[10px] text-emerald-600 font-semibold">
                      Online • Instant Ticket
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={resetWhatsApp}
                  className="px-3 py-1 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 inline-flex items-center gap-1 cursor-pointer"
                >
                  <RefreshCw className="w-3 h-3" />
                  Restart
                </button>
              </div>

              {/* Chat History Area */}
              <div className="flex-1 overflow-y-auto p-4 space-y-3">
                {waChat.length === 0 && (
                  <div className="mx-auto mt-10 max-w-[260px] rounded-xl bg-white/80 border border-slate-200/80 px-4 py-3 text-center text-xs text-slate-600 shadow-sm">
                    Send a message (e.g. <strong>Hi</strong>) to start your WhatsApp support chat.
                  </div>
                )}

                {waChat.map((msg) => {
                  if (msg.from === 'user') {
                    return (
                      <div key={msg.id} className="flex justify-end">
                        <div className="bg-[#D9FDD3] rounded-2xl rounded-tr-sm px-3.5 py-2 shadow-sm max-w-[82%] text-sm text-slate-900">
                          <div>{msg.text}</div>
                          <div className="text-[10px] text-slate-500 text-right mt-0.5">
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
                        className="bg-white rounded-2xl border border-brand-200 p-4 shadow-sm max-w-[90%] space-y-2"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-1.5 text-brand-700 font-bold text-sm">
                            <CheckCircle2 className="w-4 h-4" />
                            Ticket Raised
                          </span>
                          <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-brand-100 text-brand-800">
                            {msg.ticketId}
                          </span>
                        </div>
                        <div className="text-xs text-slate-800 font-semibold">{msg.subject}</div>
                        <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-600">
                          <span>Dept: <strong>{msg.dept}</strong></span>
                          <span>•</span>
                          <StatusBadge status={msg.status} />
                        </div>
                        <button
                          type="button"
                          onClick={() => setWaFlowView('myTickets')}
                          className="inline-flex items-center gap-1 text-xs font-bold text-brand-700 hover:underline pt-1 cursor-pointer"
                        >
                          <span>View My Tickets</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )
                  }

                  // Company Automatic Reply Bubble (Image 2 reference ONLY — no category chips)
                  return (
                    <div key={msg.id} className="space-y-2 max-w-[90%]">
                      <div className="bg-white rounded-2xl rounded-tl-sm overflow-hidden shadow-sm">
                        <div className="px-3.5 py-2.5 text-sm text-slate-800 leading-relaxed">
                          {msg.text}
                          <div className="text-[10px] text-slate-400 text-right mt-1">
                            {msg.time}
                          </div>
                        </div>
                        {msg.showOptions && (
                          <button
                            type="button"
                            onClick={() => setWaFlowView('dashboard')}
                            className="w-full py-2.5 px-3 border-t border-slate-100 bg-slate-50 hover:bg-brand-50 text-brand-700 text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                          >
                            <Ticket className="w-3.5 h-3.5" />
                            <span>Raise Ticket Options</span>
                          </button>
                        )}
                      </div>
                    </div>
                  )
                })}

                {/* Automatic WhatsApp Feedback Message for Completed Ticket */}
                {pendingFeedbackTickets.length > 0 && (
                  <div className="bg-white rounded-2xl border border-amber-200 p-4 shadow-sm max-w-[92%] space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-slate-900">
                        Automatic Feedback Request
                      </span>
                      <span className="font-mono text-[11px] font-bold text-brand-700">
                        {pendingFeedbackTickets[0].id}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 leading-relaxed">
                      Your ticket <strong>{pendingFeedbackTickets[0].title}</strong> is complete.
                      Please rate your experience:
                    </p>
                    <div className="flex items-center gap-1">
                      {[1, 2, 3, 4, 5].map((n) => (
                        <button
                          key={n}
                          type="button"
                          onClick={() => setWaFeedbackStars(n)}
                          aria-label={`Rate ${n} stars`}
                          className="p-0.5 cursor-pointer"
                        >
                          <Star
                            className={cn(
                              'w-5 h-5',
                              n <= waFeedbackStars
                                ? 'fill-amber-400 text-amber-400'
                                : 'text-slate-300'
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
                      className="w-full py-2 rounded-lg bg-brand-600 hover:bg-brand-700 text-white text-xs font-bold transition-colors cursor-pointer"
                    >
                      Submit Feedback
                    </button>
                  </div>
                )}
              </div>

              {/* Message Composer */}
              <form
                onSubmit={handleWaSendMessage}
                className="bg-white border-t border-slate-200 p-3 flex items-center gap-2 shrink-0"
              >
                <input
                  type="text"
                  value={waInput}
                  onChange={(e) => setWaInput(e.target.value)}
                  placeholder="Type a message..."
                  className="flex-1 h-10 px-3.5 rounded-full border border-slate-200 bg-slate-50 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-brand-500"
                />
                <button
                  type="submit"
                  className="h-10 w-10 rounded-full bg-brand-600 hover:bg-brand-700 text-white flex items-center justify-center cursor-pointer shrink-0"
                  aria-label="Send message"
                >
                  <Send className="w-4 h-4" />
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
                    className="absolute inset-0 z-20 bg-white text-slate-900 flex flex-col"
                  >
                    {/* Flow Sheet Header */}
                    <div className="px-4 pt-4 pb-3 bg-white border-b border-slate-200 space-y-3 shrink-0">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-3 min-w-0">
                          {waFlowView !== 'dashboard' && (
                            <button
                              type="button"
                              onClick={() =>
                                setWaFlowView(waFlowView === 'process' ? 'myTickets' : 'dashboard')
                              }
                              aria-label="Go back"
                              className="p-1 rounded-full hover:bg-slate-100 text-slate-900 cursor-pointer"
                            >
                              <ArrowLeft className="w-5 h-5" />
                            </button>
                          )}
                          <h3 className="text-base font-bold tracking-wide uppercase text-slate-900 truncate">
                            {waFlowView === 'dashboard'
                              ? 'TICKET DASHBOARD'
                              : waFlowView === 'raise'
                              ? 'Raise a ticket'
                              : waFlowView === 'process'
                              ? waSelectedTicketId || 'Ticket Progress'
                              : 'VIEW MY TICKETS'}
                          </h3>
                        </div>
                        <div className="flex items-center gap-1">
                          <span className="p-1 text-slate-500">
                            <MoreVertical className="w-4 h-4" />
                          </span>
                          <button
                            type="button"
                            onClick={() => setWaFlowView('none')}
                            aria-label="Close Ticket Flow"
                            className="p-1 rounded-full hover:bg-slate-100 text-slate-900 cursor-pointer"
                          >
                            <X className="w-5 h-5" />
                          </button>
                        </div>
                      </div>

                      {/* Progress Bar */}
                      <div className="h-1 w-full bg-slate-200 rounded-full overflow-hidden">
                        <div
                          className={cn(
                            'h-full bg-[#00A884] rounded-full transition-all duration-300',
                            waFlowView === 'dashboard' ? 'w-2/5' : 'w-full'
                          )}
                        />
                      </div>
                    </div>

                    {/* Step 1: TICKET DASHBOARD (White bg, Black text) */}
                    {waFlowView === 'dashboard' && (
                      <div className="flex-1 overflow-y-auto divide-y divide-slate-200 bg-white">
                        <button
                          type="button"
                          onClick={() => {
                            setWaFormDept(adminDepartments[0] || 'OH')
                            setWaFlowView('raise')
                          }}
                          className="w-full px-5 py-5 flex items-center justify-between gap-4 hover:bg-slate-50 transition-colors text-left cursor-pointer"
                        >
                          <div>
                            <div className="text-[15px] font-semibold text-slate-900">
                              Raise a ticket
                            </div>
                            <div className="text-xs text-slate-500 mt-0.5">
                              Raise a new ticket for our direct support
                            </div>
                          </div>
                          <ChevronRight className="w-5 h-5 text-slate-400 shrink-0" />
                        </button>

                        <button
                          type="button"
                          onClick={() => setWaFlowView('myTickets')}
                          className="w-full px-5 py-5 flex items-center justify-between gap-4 hover:bg-slate-50 transition-colors text-left cursor-pointer"
                        >
                          <div>
                            <div className="text-[15px] font-semibold text-slate-900">
                              View my tickets
                            </div>
                            <div className="text-xs text-slate-500 mt-0.5">
                              View your existing ticket status
                            </div>
                          </div>
                          <ChevronRight className="w-5 h-5 text-slate-400 shrink-0" />
                        </button>
                      </div>
                    )}

                    {/* Step 2: RAISE A TICKET FORM (White bg, Black text, Admin departments only) */}
                    {waFlowView === 'raise' && (
                      <form
                        onSubmit={handleWaRaiseSubmit}
                        className="flex-1 flex flex-col overflow-hidden bg-white"
                      >
                        <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4">
                          {/* Description */}
                          <div>
                            <textarea
                              rows={4}
                              maxLength={600}
                              value={waFormDesc}
                              onChange={(e) => setWaFormDesc(e.target.value)}
                              placeholder="Description"
                              className="w-full p-3.5 rounded-xl bg-white border border-slate-300 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#00A884] focus:ring-1 focus:ring-[#00A884]"
                            />
                            <div className="text-[11px] text-slate-500 text-right mt-1">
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
                              className="w-full h-11 px-3.5 rounded-xl bg-white border border-slate-300 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#00A884] focus:ring-1 focus:ring-[#00A884]"
                            />
                          </div>

                          {/* Document (Optional) */}
                          <div className="space-y-2">
                            <div className="text-sm font-semibold text-slate-900">
                              Document (Optional)
                            </div>
                            <p className="text-xs text-slate-500">
                              Add up to 3 documents. Max file size 10 MB.
                            </p>
                            <label className="w-full h-11 rounded-full border border-slate-300 hover:border-[#00A884] bg-white text-[#00A884] text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer transition-colors">
                              <Upload className="w-4 h-4" />
                              <span>Upload document</span>
                              <input
                                type="file"
                                multiple
                                accept="image/*,.pdf,.doc,.docx,.txt"
                                onChange={handleWaDocUpload}
                                disabled={waFormDocs.length >= 3}
                                className="hidden"
                              />
                            </label>
                            {waFormDocs.length > 0 && (
                              <div className="flex flex-wrap gap-2 pt-1">
                                {waFormDocs.map((doc, idx) => (
                                  <span
                                    key={`${doc.name}-${idx}`}
                                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-100 border border-slate-200 text-[11px] text-slate-800"
                                  >
                                    <FileText className="w-3 h-3 text-[#00A884]" />
                                    <span className="max-w-[140px] truncate">{doc.name}</span>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setWaFormDocs((prev) => prev.filter((_, i) => i !== idx))
                                      }
                                      className="text-slate-500 hover:text-rose-600 cursor-pointer"
                                    >
                                      <X className="w-3 h-3" />
                                    </button>
                                  </span>
                                ))}
                              </div>
                            )}
                          </div>

                          {/* Department Dropdown (Synced from Admin side, NO search/add) */}
                          <div>
                            <label className="block text-xs font-semibold text-slate-700 mb-1">
                              Department
                            </label>
                            <select
                              value={waFormDept || adminDepartments[0] || ''}
                              onChange={(e) => setWaFormDept(e.target.value)}
                              aria-label="Department"
                              className="w-full h-11 px-3.5 rounded-xl bg-white border border-slate-300 text-sm text-slate-900 focus:outline-none focus:border-[#00A884] focus:ring-1 focus:ring-[#00A884]"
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
                              className="w-full h-11 px-3.5 rounded-xl bg-white border border-slate-300 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#00A884] focus:ring-1 focus:ring-[#00A884]"
                            />
                            <div className="text-[11px] text-slate-500 mt-1 px-1">Test field</div>
                          </div>

                          {/* dept (Optional) */}
                          <div>
                            <input
                              type="text"
                              value={waFormOptDept}
                              onChange={(e) => setWaFormOptDept(e.target.value)}
                              placeholder="dept (Optional)"
                              className="w-full h-11 px-3.5 rounded-xl bg-white border border-slate-300 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#00A884] focus:ring-1 focus:ring-[#00A884]"
                            />
                          </div>
                        </div>

                        <div className="p-4 border-t border-slate-200 bg-white shrink-0">
                          <button
                            type="submit"
                            disabled={!waFormDesc.trim() || !waFormSubject.trim()}
                            className={cn(
                              'w-full h-11 rounded-full text-sm font-bold transition-colors',
                              waFormDesc.trim() && waFormSubject.trim()
                                ? 'bg-[#00A884] hover:bg-[#029676] text-white cursor-pointer'
                                : 'bg-slate-200 text-slate-400 cursor-not-allowed'
                            )}
                          >
                            Submit
                          </button>
                        </div>
                      </form>
                    )}

                    {/* Step 3: VIEW MY TICKETS (Numbers at top, NO status filter pills) */}
                    {waFlowView === 'myTickets' && (
                      <div className="flex-1 flex flex-col overflow-hidden bg-white">
                        <div className="px-4 py-3 border-b border-slate-200 grid grid-cols-4 gap-2 text-center shrink-0">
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
                              className="rounded-xl bg-slate-50 border border-slate-200 py-2"
                            >
                              <div className="text-base font-extrabold text-slate-900">
                                {stat.value}
                              </div>
                              <div className="text-[10px] font-semibold text-slate-500">
                                {stat.label}
                              </div>
                            </div>
                          ))}
                        </div>

                        <div className="flex-1 overflow-y-auto p-4 space-y-3">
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
                                className="w-full text-left p-3.5 rounded-xl bg-white border border-slate-200 hover:border-[#00A884] shadow-sm transition-colors space-y-1.5 cursor-pointer"
                              >
                                <div className="flex items-center justify-between gap-2">
                                  <span className="font-mono text-xs font-bold text-[#00A884]">
                                    {t.id}
                                  </span>
                                  <StatusBadge status={t.status} />
                                </div>
                                <div className="text-sm font-semibold text-slate-900 truncate">
                                  {t.title}
                                </div>
                                <div className="text-[11px] text-slate-500">
                                  {t.department || t.category || 'Support'} •{' '}
                                  <span className="capitalize">{t.source || 'web'}</span>
                                </div>
                              </button>
                            ))}

                          {companyTickets.length === 0 && (
                            <div className="py-12 text-center text-xs text-slate-500">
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
                        <div className="flex-1 overflow-y-auto p-5 space-y-5 bg-white">
                          <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 space-y-1.5">
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-mono text-xs font-bold text-[#00A884]">
                                {t.id}
                              </span>
                              <StatusBadge status={t.status} />
                            </div>
                            <div className="text-sm font-bold text-slate-900">{t.title}</div>
                            <div className="text-xs text-slate-500">
                              {t.department || t.category || 'Support'} •{' '}
                              {formatShortDateTime(t.createdAt)}
                            </div>
                          </div>

                          <div className="space-y-1">
                            <div className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3">
                              Ticket Progress
                            </div>
                            {TICKET_PROCESS_STEPS.map((step, idx) => {
                              const completed = idx <= activeIdx
                              return (
                                <div key={step.key} className="flex items-start gap-3">
                                  <div className="flex flex-col items-center">
                                    <div
                                      className={cn(
                                        'w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-bold border-2',
                                        completed
                                          ? 'bg-[#00A884] border-[#00A884] text-white'
                                          : 'bg-white border-slate-300 text-slate-400'
                                      )}
                                    >
                                      {completed ? '✓' : idx + 1}
                                    </div>
                                    {idx < TICKET_PROCESS_STEPS.length - 1 && (
                                      <div
                                        className={cn(
                                          'w-0.5 h-7',
                                          idx < activeIdx ? 'bg-[#00A884]' : 'bg-slate-200'
                                        )}
                                      />
                                    )}
                                  </div>
                                  <div className="pt-0.5">
                                    <div
                                      className={cn(
                                        'text-sm font-semibold',
                                        completed ? 'text-slate-900' : 'text-slate-400'
                                      )}
                                    >
                                      {step.label}
                                    </div>
                                    {idx === activeIdx && (
                                      <div className="text-[11px] text-[#00A884] font-medium">
                                        Current stage
                                      </div>
                                    )}
                                  </div>
                                </div>
                              )
                            })}
                          </div>

                          {isDone && !isRated && (
                            <div className="rounded-xl bg-amber-50 border border-amber-200 p-4 space-y-2.5">
                              <div className="text-xs font-bold text-slate-900">
                                Rate This Completed Ticket
                              </div>
                              <div className="flex items-center gap-1">
                                {[1, 2, 3, 4, 5].map((n) => (
                                  <button
                                    key={n}
                                    type="button"
                                    onClick={() => setWaFeedbackStars(n)}
                                    className="cursor-pointer"
                                  >
                                    <Star
                                      className={cn(
                                        'w-6 h-6',
                                        n <= waFeedbackStars
                                          ? 'fill-amber-400 text-amber-400'
                                          : 'text-slate-300'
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
                                className="w-full py-2 rounded-lg bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold cursor-pointer"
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
          <div className="text-center py-4 space-y-4">
            <div className="w-14 h-14 rounded-full bg-brand-100 text-brand-700 flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-8 h-8" />
            </div>
            <div>
              <div className="text-xs text-slate-500 uppercase font-bold tracking-wider">
                Reference ID
              </div>
              <div className="text-3xl font-extrabold font-mono text-brand-700 mt-1">
                {createdTicketId}
              </div>
            </div>
            <p className="text-xs text-slate-600 max-w-sm mx-auto">
              An automatic acknowledgement has been recorded and our team will respond based on your
              priority SLA.
            </p>
            <div className="flex items-center justify-center gap-3 pt-2">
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
          <form onSubmit={handleRaiseSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Description <span className="text-rose-500">*</span>
              </label>
              <textarea
                rows={4}
                maxLength={600}
                value={formDescription}
                onChange={(e) => setFormDescription(e.target.value)}
                placeholder="Description"
                required
                className="w-full p-3 rounded-xl border border-slate-200 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-brand-500"
              />
              <div className="text-[11px] text-slate-500 text-right mt-1">
                {formDescription.length} / 600
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Subject <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                value={formTitle}
                onChange={(e) => setFormTitle(e.target.value)}
                placeholder="Subject"
                required
                className="w-full h-10 px-3 rounded-xl border border-slate-200 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-brand-500"
              />
            </div>

            {/* Document (Optional) */}
            <div className="space-y-1.5">
              <div className="text-xs font-semibold text-slate-700">Document (Optional)</div>
              <p className="text-[11px] text-slate-500">
                Add up to 3 documents. Max file size 10 MB.
              </p>
              <label className="w-full h-10 rounded-full border border-slate-300 hover:border-[#00A884] bg-white text-[#00A884] text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer transition-colors">
                <Upload className="w-4 h-4" />
                <span>Upload document</span>
                <input
                  type="file"
                  multiple
                  accept="image/*,.pdf,.doc,.docx,.txt"
                  onChange={handlePortalDocUpload}
                  disabled={formDocs.length >= 3}
                  className="hidden"
                />
              </label>
              {formDocs.length > 0 && (
                <div className="flex flex-wrap gap-2 pt-1">
                  {formDocs.map((doc, idx) => (
                    <span
                      key={`${doc.name}-${idx}`}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-100 border border-slate-200 text-[11px] text-slate-800"
                    >
                      <FileText className="w-3 h-3 text-[#00A884]" />
                      <span className="max-w-[140px] truncate">{doc.name}</span>
                      <button
                        type="button"
                        onClick={() => setFormDocs((prev) => prev.filter((_, i) => i !== idx))}
                        className="text-slate-500 hover:text-rose-600 cursor-pointer"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </div>

            {/* Department (Synced from Admin side, NO search/add) */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Department</label>
              <select
                value={formDept || adminDepartments[0] || ''}
                onChange={(e) => setFormDept(e.target.value)}
                className="w-full h-10 px-3 rounded-xl border border-slate-200 bg-white text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-brand-500"
              >
                {adminDepartments.map((dept) => (
                  <option key={dept} value={dept}>
                    {dept}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Test field</label>
                <input
                  type="text"
                  value={formTestField}
                  onChange={(e) => setFormTestField(e.target.value)}
                  placeholder="Test field"
                  className="w-full h-10 px-3 rounded-xl border border-slate-200 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-brand-500"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  dept (Optional)
                </label>
                <input
                  type="text"
                  value={formOptDept}
                  onChange={(e) => setFormOptDept(e.target.value)}
                  placeholder="dept (Optional)"
                  className="w-full h-10 px-3 rounded-xl border border-slate-200 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-brand-500"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <Button variant="secondary" type="button" onClick={() => setRaiseModalOpen(false)}>
                Cancel
              </Button>
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center justify-center gap-2 px-5 h-10 rounded-xl bg-brand-600 hover:bg-brand-700 disabled:opacity-60 text-white text-sm font-semibold whitespace-nowrap shadow-sm transition-colors cursor-pointer"
              >
                <Sparkles className="w-4 h-4 shrink-0" />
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
          <div className="space-y-4">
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
                <div className="py-2 px-1">
                  <div className="flex items-start justify-between gap-1">
                    {steps.map((st, idx) => {
                      const done = idx <= stepIdx
                      return (
                        <div key={st.num} className="flex-1 flex flex-col items-center text-center relative">
                          {idx < steps.length - 1 && (
                            <div
                              className={cn(
                                'absolute top-4 left-1/2 w-full border-t-2 border-dashed',
                                idx < stepIdx ? 'border-[#28a735]' : 'border-slate-300'
                              )}
                            />
                          )}
                          <div
                            className={cn(
                              'relative z-10 w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold border-2 transition-colors',
                              done
                                ? 'bg-[#28a735] border-[#28a735] text-white'
                                : 'bg-white border-slate-300 text-slate-500'
                            )}
                          >
                            {st.num}
                          </div>
                          <span
                            className={cn(
                              'mt-1.5 text-[11px] font-semibold leading-tight',
                              done ? 'text-slate-900' : 'text-slate-400'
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

            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge status={detailTicket.status} />
              <PriorityBadge priority={detailTicket.priority} />
              {detailTicket.jiraKey && (
                <Badge tone="purple">
                  <span className="font-mono">{detailTicket.jiraKey}</span>
                </Badge>
              )}
            </div>

            <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 text-xs text-slate-700 leading-relaxed">
              {detailTicket.description}
            </div>

            <div className="space-y-2.5 max-h-60 overflow-y-auto pr-1">
              <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Public Timeline &amp; Messages
              </div>
              {detailMessages.length === 0 ? (
                <div className="text-xs text-slate-500 italic py-3">
                  No messages yet. Add a reply below.
                </div>
              ) : (
                detailMessages.map((m) => (
                  <div
                    key={m.id}
                    className={cn(
                      'p-3 rounded-xl border text-xs space-y-1',
                      m.type === 'system'
                        ? 'bg-slate-50 border-slate-200 text-slate-600'
                        : 'bg-brand-50/50 border-brand-200 text-slate-800'
                    )}
                  >
                    <div className="flex items-center justify-between text-[10px] text-slate-500">
                      <span className="font-semibold">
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

            <form onSubmit={handleSendPublicReply} className="flex items-center gap-2 pt-2 border-t border-slate-100">
              <input
                type="text"
                value={replyText}
                onChange={(e) => setReplyText(e.target.value)}
                placeholder="Write a public reply..."
                className="flex-1 h-10 px-3 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
              />
              <Button variant="primary" size="sm" type="submit">
                <Send className="w-3.5 h-3.5" />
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
        <div className="space-y-4">
          <textarea
            rows={3}
            value={reopenReason}
            onChange={(e) => setReopenReason(e.target.value)}
            placeholder="Mandatory reason for reopening..."
            className="w-full p-3 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
          />
          <div className="flex justify-end gap-2">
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
        <div className="space-y-4">
          <div className="flex items-center justify-center gap-2 py-2">
            {[1, 2, 3, 4, 5].map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => setFeedbackRating(n)}
                className="p-1 cursor-pointer"
                aria-label={`Rate ${n} stars`}
              >
                <Star
                  className={cn(
                    'w-8 h-8 transition-colors',
                    n <= feedbackRating
                      ? 'fill-amber-400 text-amber-400'
                      : 'text-slate-200 hover:text-amber-300'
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
            className="w-full p-3 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
          />
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setFeedbackTicketId(null)}>
              Skip
            </Button>
            <Button variant="primary" onClick={handleSaveFeedback}>
              <Headphones className="w-4 h-4" />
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
            className="space-y-4"
          >
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Subject</label>
              <input
                type="text"
                value={editTicketTarget.title}
                onChange={(e) =>
                  setEditTicketTarget({ ...editTicketTarget, title: e.target.value })
                }
                className="w-full h-10 px-3 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
                required
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Department
                </label>
                <select
                  value={editTicketTarget.department}
                  onChange={(e) =>
                    setEditTicketTarget({ ...editTicketTarget, department: e.target.value })
                  }
                  className="w-full h-10 px-3 rounded-xl border border-slate-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-brand-500"
                >
                  {adminDepartments.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Priority</label>
                <select
                  value={editTicketTarget.priority}
                  onChange={(e) =>
                    setEditTicketTarget({ ...editTicketTarget, priority: e.target.value })
                  }
                  className="w-full h-10 px-3 rounded-xl border border-slate-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-brand-500"
                >
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                </select>
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Description
              </label>
              <textarea
                rows={4}
                value={editTicketTarget.description}
                onChange={(e) =>
                  setEditTicketTarget({ ...editTicketTarget, description: e.target.value })
                }
                className="w-full p-3 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
              />
            </div>
            <div className="flex justify-end gap-2">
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
            className="space-y-3.5"
          >
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Cancellation Reason {cancellationPolicies.reasonMandatory !== false && '*'}
              </label>
              <textarea
                rows={3}
                value={cancelReason}
                onChange={(e) => setCancelReason(e.target.value)}
                placeholder="Explain why you want to cancel this ticket..."
                required={cancellationPolicies.reasonMandatory !== false}
                className="w-full p-2.5 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-brand-500"
              />
            </div>
            {cancellationPolicies.allowCustomerRemarks !== false && (
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Additional Remarks (Optional)
                </label>
                <input
                  type="text"
                  value={cancelRemarks}
                  onChange={(e) => setCancelRemarks(e.target.value)}
                  placeholder="Optional remarks..."
                  className="w-full h-9 px-3 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-brand-500"
                />
              </div>
            )}
            <div className="flex justify-end gap-2">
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
