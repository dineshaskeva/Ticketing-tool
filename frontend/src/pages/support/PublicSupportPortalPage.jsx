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
import { images } from '@/assets/assets'
import { Badge, Button, ConfirmDialog, Modal, PriorityBadge, StatusBadge } from '@/components/elements'
import { useDispatch, useSelector } from 'react-redux'
import { logout } from '@/redux/slices/authSlice'
import {
  addMessage,
  createTicket,
  customerApproveReview,
  deleteTicket,
  reopenTicket,
  requestOrCancelTicket,
  submitFeedback,
  updateTicket,
} from '@/redux/slices/ticketsSlice'
import { addToast } from '@/redux/slices/toastsSlice'
import { isAgentRole, normalizeRole, ROLE_HOME_ROUTES } from '@/utils/domain/permissions'
import { cn } from '@/utils/helpers/cn'
import {
  getPortalCategories,
  getQuickKbGuides,
  getSupportDesks,
  getSupportTopics,
  getTicketProcessSteps,
} from '@/utils/entities/portalUtils'

// Company settings are not connected to the public portal yet, so its defaults always apply.
const activeCompanySettings = {}

const SUPPORT_TOPICS = getSupportTopics()

const CATEGORIES = getPortalCategories()

const TICKET_PROCESS_STEPS = getTicketProcessSteps()

const QUICK_KB_GUIDES = getQuickKbGuides()

const SUPPORT_DESKS = getSupportDesks()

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
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const location = useLocation()
  const isMyTicketsView = location.pathname.includes('/tickets')

  const currentUser = useSelector((s) => s.auth.currentUser)
  const companies = useSelector((s) => s.users.companies)
  const users = useSelector((s) => s.users.users)
  const tickets = useSelector((s) => s.tickets.tickets)
  const messages = useSelector((s) => s.tickets.messages)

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
  }, [raisingPolicies.categories])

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
      dispatch(addToast({
        title: 'Missing details',
        message: 'Please enter a subject and a short description.',
        type: 'warning',
      }))
      return
    }
    setSubmitting(true)
    const selectedCust = companyCustomers.find((c) => c.id === formCustomerId)
    const res = dispatch(createTicket({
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
    }))
    setSubmitting(false)
    if (res?.ok && res.ticket) {
      setCreatedTicketId(res.ticket.id)
      dispatch(addToast({
        title: `Ticket ${res.ticket.id} raised`,
        message: 'Acknowledgement sent. Our support team is on it.',
        type: 'success',
      }))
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
      dispatch(addToast({
        title: 'Required fields missing',
        message: 'Please enter Description and Subject.',
        type: 'warning',
      }))
      return
    }
    const chosenDept = waFormDept || adminDepartments[0] || 'OH'
    const selectedCust = companyCustomers[0]
    const res = dispatch(createTicket({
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
    }))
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
      dispatch(addToast({
        title: `Ticket ${createdTicket.id} raised`,
        message: `Status: ${(createdTicket.status || 'new').replace('_', ' ')}`,
        type: 'success',
      }))
    } else {
      dispatch(addToast({
        title: 'Could not raise ticket',
        message: res?.error || 'Please try again.',
        type: 'error',
      }))
    }
  }

  const handleSendPublicReply = (e) => {
    e.preventDefault()
    if (!replyText.trim() || !detailTicket) return
    const senderId = detailTicket.customerId || companyCustomers[0]?.id || 'portal-guest'
    dispatch(addMessage({
      ticketId: detailTicket.id,
      companyId: activeCompany.id,
      senderId,
      type: 'public',
      body: replyText.trim(),
    }))
    setReplyText('')
    dispatch(addToast({ title: 'Reply sent', message: 'Added to ticket conversation.', type: 'success' }))
  }

  const handleConfirmReopen = () => {
    if (!reopenModalTicketId || !reopenReason.trim()) return
    const actor = users.find((u) => u.id === detailTicket?.customerId) || companyCustomers[0]
    dispatch(reopenTicket(reopenModalTicketId, reopenReason.trim(), actor))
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
    dispatch(submitFeedback(feedbackTicketId, {
      rating: feedbackRating,
      comment: feedbackComment.trim() || 'Great support experience!',
      actor: cust,
    }))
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
        className="border-bottom pr-4 public-support-portal-name-header"
        style={{ backgroundColor: portalBranding.headerColor || '#FFFFFF' }}
      >
        <div className="row between gap-4 push-right-mr-auto h-100 public-support-portal-display-name-bar">
          <div className="row-lg-shrink">
            <button
              type="button"
              onClick={() => navigate('/portal')}
              className="row clickable keep-size gap-2-5"
            >
              {portalBranding.showLogo !== false && (
                <img
                  src={portalBranding.logoUrl || images.logo}
                  alt="Portal Logo"
                  className="rounded-3 shadow fit-cover size-9"
                />
              )}
              <div className="is-hidden text-left leading-1-25 profile-summary">
                <div className="text-body bold text-strong-2 tracking-0-025em">
                  {portalBranding.displayName || 'ASK EVA'}
                </div>
                <div className="text-11px text-muted">
                  {portalBranding.tagline || 'Ticketing Cloud'}
                </div>
              </div>
            </button>
            <span className="is-hidden text-pale dot-separator-wide">/</span>
            <span className="card-title-soft ellipsis">
              {activeCompany.name}
            </span>
          </div>

          <div className="row no-shrink-gap-2">
            <button
              type="button"
              onClick={() => {
                resetWhatsApp()
                setWaOpen(true)
              }}
              className="public-support-portal-raise-via-whats-button"
            >
              <MessageCircle className="icon-sm" />
              <span className="is-hidden public-support-portal-raise-via-whats-label">Raise via WhatsApp</span>
              <span className="public-support-portal-whats-app-label">WhatsApp</span>
            </button>

            {!isMyTicketsView && (
              <button
                type="button"
                onClick={() => navigate('/portal/tickets')}
                className="btn btn-secondary btn-sm"
              >
                <Ticket className="icon-sm" />
                <span>My Tickets</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                if (currentUser) {
                  dispatch(logout())
                }
                navigate('/login')
              }}
              className="btn btn-secondary btn-sm"
            >
              <span className="is-hidden public-support-portal-sign-out-label">
                {currentUser ? 'Sign out' : 'Sign In'}
              </span>
            </button>
          </div>
        </div>
      </header>

      {/* VIEW 2: MY TICKETS & SELF-SERVICE PORTAL (Image 3 reference) */}
      {isMyTicketsView ? (
        <main className="stack-xl push-right-mr-auto public-support-portal-my-tickets-portal-main">
          <div className="stack-column-gap-4 public-support-portal-my-tickets-portal-column">
            <div>
              <h1 className="public-support-portal-my-tickets-portal-title">
                My Tickets Portal 
              </h1>
              <p className="text-body text-secondary mt-1">
                View raised tickets, track status, verify fixes, reopen, or rate your experience —
                no login required.
              </p>
            </div>
            <button
              type="button"
              onClick={() => openRaiseModal()}
              className="btn btn-primary btn-md keep-size"
            >
              <Plus className="icon-md" />
              <span>Raise New Ticket</span>
            </button>
          </div>

          {/* Automatic Pending Feedback Banner (Website) */}
          {pendingFeedbackTickets.length > 0 && (
            <div className="stack-column-gap-4 between p-4 bg-warning-50 shadow public-support-portal-feedback-pending-panel">
              <div className="row-top gap-3">
                <div className="row no-shrink-rounded-3 text-warning-700 size-10-justify-center public-support-portal-icon-box">
                  <Star className="icon-lg text-warning public-support-portal-star-icon" />
                </div>
                <div>
                  <div className="text-body bold text-strong-2">
                    Feedback Pending ({pendingFeedbackTickets.length})
                  </div>
                  <p className="text-small mt-0-5-secondary">
                    Ticket <span className="mono-bold text-title">{pendingFeedbackTickets[0].id}</span>{' '}
                    ({pendingFeedbackTickets[0].title}) is complete — please share your rating.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setFeedbackTicketId(pendingFeedbackTickets[0].id)}
                className="text-small bold no-shrink-rounded-3 clickable p-2x4 public-support-portal-feedback-ticket-id-button"
              >
                Rate Now
              </button>
            </div>
          )}

          {/* Filter Bar: Date Wise + Ticket Reference Lookup */}
          <div className="grid-1 rounded-3-border p-4 align-bottom bg-surface-shadow public-support-portal-filter-date-card">
            <div>
              <label className="text-small block text-semibold text-body-2 mb-1">
                Filter by Date
              </label>
              <div className="row gap-2">
                <input
                  type="date"
                  value={selectedDate}
                  onChange={(e) => setSelectedDate(e.target.value)}
                  className="input input-sm fill-space"
                />
                {selectedDate && (
                  <button
                    type="button"
                    onClick={() => setSelectedDate('')}
                    className="btn btn-secondary btn-sm keep-size"
                  >
                    Clear
                  </button>
                )}
              </div>
            </div>

            <div>
              <label className="text-small block text-semibold text-body-2 mb-1">
                Lookup by Ticket Reference
              </label>
              <input
                type="text"
                value={lookupId}
                onChange={(e) => setLookupId(e.target.value)}
                placeholder="e.g., ASK-101"
                className="input input-sm full-width"
              />
            </div>
          </div>

          {/* Compact Ticket Cards List */}
          <div className="stack-sm-tight">
            {myPortalTickets.length === 0 ? (
              <div className="stack-sm rounded-4-border p-10-bg-surface text-center">
                <Ticket className="text-pale w-10 push-right-mr-auto public-support-portal-ticket-icon" />
                <div className="text-body text-semibold text-body-2">No tickets found</div>
                <p className="text-small text-muted">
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
                    <div className="between gap-3 stack-column page-header-compact">
                      <div className="row-top gap-3 can-shrink public-support-portal-id-row">
                        <span className="inline-row text-11px mono-bold keep-size p-0-5x2 public-support-portal-id-label-2">
                          {t.id}
                        </span>
                        <div className="can-shrink">
                          <h3 className="text-body ellipsis bold text-strong-2">{t.title}</h3>
                          <p className="text-11px text-muted mt-0-5">
                            {formatShortDateTime(t.createdAt)} • {t.department || t.category || 'Support'}
                          </p>
                        </div>
                      </div>

                      <div className="row wrap-gap-2 keep-size">
                        <StatusBadge status={t.status} />
                        <PriorityBadge priority={t.priority} />
                        {t.jiraKey && (
                          <Badge tone="purple">
                            <span className="code-text">{t.jiraKey}</span>
                          </Badge>
                        )}
                      </div>
                    </div>

                    <div className="row wrap-gap-2 border-top-light mt-2-5 public-support-portal-track-reply-row">
                      <button
                        type="button"
                        onClick={() => setDetailTicketId(t.id)}
                        className="btn btn-secondary btn-sm"
                      >
                        <Ticket className="icon-sm text-muted" />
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
                        className="btn btn-secondary btn-sm"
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
                              dispatch(customerApproveReview(t.id, actor))
                              setFeedbackTicketId(t.id)
                            }}
                            className="btn btn-primary btn-sm"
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
                        <span className="inline-row text-small text-semibold bg-warning-50 rounded-2 public-support-portal-rating-label">
                          <Star className="icon-sm star-filled" />
                          {rating}/5 Reviewed
                        </span>
                      )}

                      {isClosed && !rating && (
                        <button
                          type="button"
                          onClick={() => setFeedbackTicketId(t.id)}
                          className="inline-row text-small gap-1-5 text-semibold clickable public-support-portal-feedback-ticket-id-button-2"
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
        <main className="push-right-mr-auto public-support-portal-name-main">
          {/* Dark Emerald Hero Banner */}
          <section className="overflow-hidden p-6 anchor on-primary public-support-portal-support-online-am-section">
            <div
              className="pointer-events-none absolute inset-0px public-support-portal-layer"
              style={{
                backgroundImage:
                  'radial-gradient(circle at 2px 2px, rgba(255,255,255,0.45) 1px, transparent 0)',
                backgroundSize: '26px 26px',
              }}
            />
            <div className="grid-1 relative-z-10 align-center public-support-portal-support-online-am-grid">
              <div className="stack-md public-support-portal-support-online-am-stack">
                <div className="row text-small wrap-gap-2">
                  <span className="inline-row rounded-full gap-1-5 medium p-1x3 public-support-portal-support-online-am-label">
                    <span className="rounded-full h-2 public-support-portal-label" />
                    Support Online • 9:00 AM – 8:00 PM
                  </span>
                  <span className="inline-row rounded-full medium gap-1 p-1x3 public-support-portal-ratings-label">
                    <Star className="icon-sm star-filled" />
                    4.9 (48+ ratings)
                  </span>
                  <span className="rounded-full medium p-1x3 bg-white-10 public-support-portal-helpdesk-portal-label">
                    Helpdesk Portal
                  </span>
                </div>

                <h1 className="tracking-0-025em extrabold leading-1-25 public-support-portal-name-title">
                  {activeCompany.name} Support
                </h1>
                <p className="leading-1-625 text-body-3 public-support-portal-sla-backed-technical-text">
                  SLA-backed technical support, bug tracking, feature requests, and live resolution
                  updates — raise a ticket instantly with no login required.
                </p>

                <div className="row text-small gap-4 wrap-pt-1 text-success-100-80">
                  <span className="inline-row gap-1-5">
                    <MapPin className="icon-sm" />
                    Central &amp; East Bengaluru
                  </span>
                  <span className="inline-row gap-1-5">
                    <Clock className="icon-sm" />
                    Asia/Kolkata
                  </span>
                </div>

                <div className="row gap-3 wrap pt-2">
                  <button
                    type="button"
                    onClick={() => openRaiseModal()}
                    className="btn btn-primary btn-md"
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
                    className="inline-row text-body text-semibold clickable rounded-3 public-support-portal-find-topic-button"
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
                    className="inline-row text-body text-semibold clickable rounded-3 public-support-portal-find-topic-button"
                  >
                    <MessageCircle className="icon-md" />
                    <span>WhatsApp</span>
                  </button>
                </div>
              </div>

              {/* Right Glass Quick Panel */}
              <div className="layout-side">
                <div className="stack-md p-5 bg-white-10 public-support-portal-expected-response-targets-panel">
                  <div>
                    <div className="text-11px bold caps text-success-200">
                      Expected Response Targets
                    </div>
                    <div className="text-body mt-0-5 bold on-primary">
                      Choose a priority to start immediately
                    </div>
                  </div>

                  <div className="half-grid-tight public-support-portal-grid">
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
                        className="text-11px text-semibold clickable smooth rounded-2 public-support-portal-open-raise-modal-button-3"
                      >
                        {chip.label}
                      </button>
                    ))}
                  </div>

                  <div className="gap-3 pt-2 text-center grid-cols-3 border-top-white-15">
                    <div>
                      <div className="text-xl extrabold">{SUPPORT_TOPICS.length}</div>
                      <div className="text-11px text-success-200">Topics</div>
                    </div>
                    <div>
                      <div className="text-xl extrabold">{companyTeam.length}</div>
                      <div className="text-11px text-success-200">Specialists</div>
                    </div>
                    <div>
                      <div className="text-xl extrabold">{openCount}</div>
                      <div className="text-11px text-success-200">Open</div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* Main 3-Column Layout */}
          {pendingFeedbackTickets.length > 0 && (
            <div className="stack-column-gap-4 between p-4 bg-warning-50 shadow public-support-portal-feedback-pending-panel">
              <div className="row-top gap-3">
                <div className="row no-shrink-rounded-3 text-warning-700 size-10-justify-center public-support-portal-icon-box">
                  <Star className="icon-lg text-warning public-support-portal-star-icon" />
                </div>
                <div>
                  <div className="text-body bold text-strong-2">
                    Feedback Pending ({pendingFeedbackTickets.length})
                  </div>
                  <p className="text-small mt-0-5-secondary">
                    Ticket <span className="mono-bold text-title">{pendingFeedbackTickets[0].id}</span>{' '}
                    ({pendingFeedbackTickets[0].title}) is complete. Rate your experience!
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setFeedbackTicketId(pendingFeedbackTickets[0].id)}
                className="text-small bold no-shrink-rounded-3 clickable p-2x4 public-support-portal-feedback-ticket-id-button"
              >
                Rate Now
              </button>
            </div>
          )}

          <div id="support-topics-section" className="grid-1 align-top gap-6 public-support-portal-categories-grid">
            {/* Left Sidebar Filters */}
            <aside className="stack-md public-support-portal-categories-aside">
              <div className="stack-xs rounded-4-border p-4 bg-surface-shadow">
                <div className="text-tiny-faint bold caps pb-1 pl-2-pr-2">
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
                        'row text-small between text-semibold full-width public-support-portal-selected-category-button',
                        active
                          ? 'bg-primary-50 outlined text-primary-800 public-support-portal-selected-category-button-active'
                          : 'text-secondary hover-bg-surface-muted outlined public-support-portal-selected-category-button-inactive'
                      )}
                    >
                      <span className="ellipsis">{cat.label}</span>
                      <span
                        className={cn(
                          'rounded-full text-10px bold p-0-5x1-5',
                          active ? 'fill-primary' : 'text-muted bg-surface-subtle'
                        )}
                      >
                        {categoryCounts[cat.key] || 0}
                      </span>
                    </button>
                  )
                })}
              </div>

              <div className="stack-sm rounded-4-border p-4 bg-surface-shadow">
                <div className="text-tiny-faint bold caps">
                  Channel Mode
                </div>
                <div className="p-1 rounded-3 bg-surface-subtle grid-cols-3 gap-1">
                  {['All', 'Portal', 'WhatsApp'].map((mode) => (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => setSelectedChannel(mode)}
                      className={cn(
                        'text-11px text-semibold clickable smooth rounded-2 public-support-portal-selected-channel-button',
                        selectedChannel === mode
                          ? 'text-strong-2 bg-surface-shadow'
                          : 'text-muted public-support-portal-selected-channel-button-inactive'
                      )}
                    >
                      {mode}
                    </button>
                  ))}
                </div>
              </div>

              <div className="text-small-stack-2-5 rounded-4-border p-4 bg-surface-shadow">
                <div className="text-tiny-faint bold caps">
                  Support Hours
                </div>
                <div className="row between text-body-2">
                  <span>Mon – Sat</span>
                  <span className="text-semibold">9 AM – 8 PM</span>
                </div>
                <div className="row between text-body-2">
                  <span>Sunday</span>
                  <span className="text-semibold">10 AM – 6 PM</span>
                </div>
              </div>
            </aside>

            {/* Center Content */}
            <div className="public-support-portal-support-topics-stack">
              {/* Support Topics List */}
              <section className="stack-md">
                <div className="gap-3 stack-column public-support-portal-support-topics-column">
                  <div>
                    <h2 className="text-xl bold text-strong-2">Support Topics</h2>
                    <p className="text-small text-muted">
                      Showing {filteredTopics.length} of {SUPPORT_TOPICS.length} quick-raise topics
                    </p>
                  </div>
                  <div className="relative-full-width search-box-narrow">
                    <Search className="icon-sm text-faint absolute-left-3 top-2-5" />
                    <input
                      type="text"
                      value={topicSearch}
                      onChange={(e) => setTopicSearch(e.target.value)}
                      placeholder="Search topics..."
                      className="input input-sm full-width-pl-8"
                    />
                  </div>
                </div>

                <div className="divided-list rounded-4-border overflow-hidden bg-surface-shadow">
                  {filteredTopics.map((topic) => (
                    <div
                      key={topic.id}
                      className="stack-column-gap-4 between p-5 smooth public-support-portal-title-column"
                    >
                      <div className="stack-tight can-shrink">
                        <h3 className="text-body bold text-strong-2">{topic.title}</h3>
                        <p className="text-small-leading-1-625 text-secondary">
                          {topic.description}
                        </p>
                      </div>

                      <div className="row between no-shrink-gap-2 public-support-portal-sla-label-bar">
                        <div className="text-body bold text-strong-2">{topic.slaLabel}</div>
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
                          className="btn btn-secondary btn-sm"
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
                  <h2 className="text-xl bold text-strong-2">Support Team</h2>
                  <p className="text-small text-muted">
                    Dedicated L1/L2 specialists and escalation leads ready to assist
                  </p>
                </div>

                <div className="grid-1 gap-4 public-support-portal-grid-2">
                  {companyTeam.map((member, idx) => (
                    <div
                      key={member.id}
                      className="p-5-bg-surface-shadow rounded-4-border stack-sm-tight text-center"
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
                        <div className="text-body ellipsis bold text-strong-2">{member.name}</div>
                        <div className="clip-muted text-11px">
                          {member.tier ? `Agent ${member.tier} Specialist` : 'Escalation Lead'}
                        </div>
                      </div>
                      <span className="inline-row text-11px rounded-full text-semibold bg-warning-50 public-support-portal-label-3">
                        <Star className="icon-xs star-filled" />
                        {(4.8 + (idx % 3) * 0.1).toFixed(1)}
                      </span>
                    </div>
                  ))}
                </div>
              </section>

              {/* Knowledge Base & Escalation Highlight */}
              <section className="stack-md">
                <div>
                  <h2 className="text-xl bold text-strong-2">Guides &amp; Escalation</h2>
                  <p className="text-small text-muted">
                    Helpful resources and direct priority escalation options
                  </p>
                </div>

                <div className="grid-1 gap-4 form-grid-wide">
                  {QUICK_KB_GUIDES.map((g) => (
                    <div
                      key={g.id}
                      className="stack-md p-5-bg-surface-shadow rounded-4-border between stack-column"
                    >
                      <div className="field-stack">
                        <span className="inline-row text-10px text-semibold gap-1-primary-dark bg-primary-50 public-support-portal-badge-label">
                          <BookOpen className="icon-xs" />
                          {g.badge}
                        </span>
                        <h3 className="text-body bold text-strong-2">{g.title}</h3>
                        <p className="text-small text-muted">{g.subtitle}</p>
                      </div>
                      <div className="row between">
                        <span className="text-small text-semibold text-secondary">{g.meta}</span>
                        <button
                          type="button"
                          onClick={() => navigate('/portal/tickets')}
                          className="btn btn-secondary btn-sm"
                        >
                          View
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Dark Highlight Card */}
                <div className="stack-column-gap-4 between p-5 on-primary public-support-portal-priority-escalation-panel">
                  <div className="stack-tight">
                    <div className="inline-row text-11px gap-1-5 bold caps public-support-portal-priority-escalation-row">
                      <Zap className="icon-sm" />
                      Priority Escalation Guarantee
                    </div>
                    <div className="text-large bold">Need urgent help with an active issue?</div>
                    <div className="text-small text-success-200-80">
                      Track your ticket ID or start a WhatsApp support chat instantly.
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => openRaiseModal({ priority: 'critical', category: 'Bug' })}
                    className="text-small bold no-shrink-rounded-3 clickable p-2x4 public-support-portal-open-raise-modal-button-5"
                  >
                    Escalate Now
                  </button>
                </div>
              </section>

              {/* Customer Reviews */}
              <section className="stack-sm">
                <h2 className="text-xl bold text-strong-2">Customer Reviews</h2>
                <div className="stack-sm">
                  {ratedReviews.map((rev) => (
                    <div
                      key={rev.id}
                      className="stack-xs p-5-bg-surface-shadow rounded-4-border"
                    >
                      <div className="row between gap-2">
                        <span className="text-body bold text-strong-2">{rev.name}</span>
                        <div className="row gap-0-5">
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
                      <p className="text-small italic text-secondary">&ldquo;{rev.comment}&rdquo;</p>
                      <div className="text-tiny-faint">{rev.topic}</div>
                    </div>
                  ))}
                </div>
              </section>
            </div>

            {/* Right Sticky Action Card */}
            <aside className="stack-md public-support-portal-categories-aside">
              <div className="stack-md p-5-bg-surface-shadow rounded-4-border">
                <div>
                  <h3 className="text-body bold text-strong-2">{activeCompany.name} Support</h3>
                  <div className="row text-small gap-1-5 text-secondary mt-1">
                    <span className="bold text-strong-2">4.9</span>
                    <div className="row">
                      {Array.from({ length: 5 }).map((_, i) => (
                        <Star key={i} className="icon-sm star-filled" />
                      ))}
                    </div>
                    <span className="text-faint">(48)</span>
                  </div>
                </div>

                <div className="stack-sm-tight">
                  <button
                    type="button"
                    onClick={() => openRaiseModal()}
                    className="btn btn-primary btn-md full-width"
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

                <div className="text-small-stack-2-5 pt-3-border-top-light text-secondary">
                  <div className="row gap-2">
                    <Zap className="icon-sm text-primary keep-size" />
                    <span>Auto-generated #ASK ticket ID</span>
                  </div>
                  <div className="row gap-2">
                    <CheckCircle2 className="icon-sm text-primary keep-size" />
                    <span>Live SLA tracking &amp; status updates</span>
                  </div>
                  <div className="row gap-2">
                    <ShieldCheck className="icon-sm text-primary keep-size" />
                    <span>No customer login required</span>
                  </div>
                </div>
              </div>

              <div className="stack-md p-5-bg-surface-shadow rounded-4-border">
                <div className="text-tiny-faint bold caps">
                  Support Desks ({SUPPORT_DESKS.length})
                </div>
                {SUPPORT_DESKS.map((desk) => (
                  <div key={desk.name} className="stack-tight text-small">
                    <div className="bold text-strong-2">{desk.name}</div>
                    <div className="row-top text-muted gap-1-5 leading-1-625">
                      <MapPin className="icon-sm text-faint mt-0-5 keep-size" />
                      <span>{desk.address}</span>
                    </div>
                    <div className="row text-muted gap-1-5">
                      <Phone className="icon-sm text-faint keep-size" />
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
          <div className="justify-end fixed-z-50 inset-0px-flex">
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
              <div className="row border-bottom between gap-3 data-cell public-support-portal-whats-app-support-bar">
                <div className="row gap-2-5 can-shrink">
                  <button
                    type="button"
                    onClick={() => setWaOpen(false)}
                    aria-label="Close WhatsApp assistant"
                    className="p-1-5-rounded-2 text-muted clickable hover-bg-surface-subtle"
                  >
                    <X className="icon-md" />
                  </button>
                  <div className="row rounded-full size-8 keep-size text-primary-dark public-support-portal-icon-box-3">
                    <MessageCircle className="icon-md" />
                  </div>
                  <div className="can-shrink">
                    <div className="text-body ellipsis bold text-strong-2">
                      WhatsApp Support Assistant
                    </div>
                    <div className="text-success-600 text-10px text-semibold">
                      Online • Instant Ticket
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={resetWhatsApp}
                  className="btn btn-secondary btn-sm"
                >
                  <RefreshCw className="icon-xs" />
                  Restart
                </button>
              </div>

              {/* Chat History Area */}
              <div className="stack-sm overflow-y-auto grow-p-4">
                {waChat.length === 0 && (
                  <div className="text-small text-secondary rounded-3 text-center data-cell-compact public-support-portal-send-message-panel">
                    Send a message (e.g. <strong>Hi</strong>) to start your WhatsApp support chat.
                  </div>
                )}

                {waChat.map((msg) => {
                  if (msg.from === 'user') {
                    return (
                      <div key={msg.id} className="justify-end flex">
                        <div className="text-body text-strong-2 shadow public-support-portal-text-panel">
                          <div>{msg.text}</div>
                          <div className="text-right text-10px-muted mt-0-5">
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
                        className="stack-xs p-4 bg-surface-shadow public-support-portal-ticket-raised-card"
                      >
                        <div className="row between gap-2">
                          <span className="inline-row text-body text-bold-primary-dark gap-1-5">
                            <CheckCircle2 className="icon-md" />
                            Ticket Raised
                          </span>
                          <span className="text-small mono-bold p-0-5x2 rounded-1 text-primary-800 public-support-portal-ticket-id-label">
                            {msg.ticketId}
                          </span>
                        </div>
                        <div className="text-small text-semibold-title">{msg.subject}</div>
                        <div className="row text-11px wrap-gap-2 text-secondary">
                          <span>Dept: <strong>{msg.dept}</strong></span>
                          <span>•</span>
                          <StatusBadge status={msg.status} />
                        </div>
                        <button
                          type="button"
                          onClick={() => setWaFlowView('myTickets')}
                          className="inline-row text-small text-bold-primary-dark hover-underline clickable public-support-portal-wa-flow-view-button"
                        >
                          <span>View My Tickets</span>
                          <ArrowRight className="icon-sm" />
                        </button>
                      </div>
                    )
                  }

                  // Company Automatic Reply Bubble (Image 2 reference ONLY — no category chips)
                  return (
                    <div key={msg.id} className="stack-xs public-support-portal-show-options-stack">
                      <div className="overflow-hidden bg-surface-shadow public-support-portal-show-options-box">
                        <div className="leading-1-625 text-title text-body-3 public-support-portal-text-2">
                          {msg.text}
                          <div className="text-right text-faint text-10px mt-1">
                            {msg.time}
                          </div>
                        </div>
                        {msg.showOptions && (
                          <button
                            type="button"
                            onClick={() => setWaFlowView('dashboard')}
                            className="row text-small text-bold-primary-dark gap-1-5 full-width public-support-portal-wa-flow-view-button-2"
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
                  <div className="stack-sm-tight p-4 bg-surface-shadow public-support-portal-automatic-feedback-request-card">
                    <div className="row between gap-2">
                      <span className="text-small bold text-strong-2">
                        Automatic Feedback Request
                      </span>
                      <span className="text-11px text-bold-primary-dark code-text">
                        {pendingFeedbackTickets[0].id}
                      </span>
                    </div>
                    <p className="text-small-leading-1-625 text-secondary">
                      Your ticket <strong>{pendingFeedbackTickets[0].title}</strong> is complete.
                      Please rate your experience:
                    </p>
                    <div className="row gap-1">
                      {[1, 2, 3, 4, 5].map((n) => (
                        <button
                          key={n}
                          type="button"
                          onClick={() => setWaFeedbackStars(n)}
                          aria-label={`Rate ${n} stars`}
                          className="clickable p-0-5"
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
                        dispatch(submitFeedback(t.id, {
                          rating: waFeedbackStars,
                          comment: 'Rated via WhatsApp Assistant',
                          actor: cust,
                        }))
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
                      className="text-small pt-2-pb-2 bold full-width clickable public-support-portal-submit-feedback-button"
                    >
                      Submit Feedback
                    </button>
                  </div>
                )}
              </div>

              {/* Message Composer */}
              <form
                onSubmit={handleWaSendMessage}
                className="row no-shrink-gap-2 p-3-bg-surface border-top"
              >
                <input
                  type="text"
                  value={waInput}
                  onChange={(e) => setWaInput(e.target.value)}
                  placeholder="Type a message..."
                  className="text-body rounded-full fill-space text-strong-2 focus-no-outline public-support-portal-type-message-input"
                />
                <button
                  type="submit"
                  className="row rounded-full clickable keep-size hover-bg-primary-dark public-support-portal-send-message-button"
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
                    <div className="stack-sm border-bottom keep-size bg-surface public-support-portal-ticket-dashboard-stack">
                      <div className="row between gap-2">
                        <div className="row-lg-shrink">
                          {waFlowView !== 'dashboard' && (
                            <button
                              type="button"
                              onClick={() =>
                                setWaFlowView(waFlowView === 'process' ? 'myTickets' : 'dashboard')
                              }
                              aria-label="Go back"
                              className="rounded-full p-1 clickable text-strong-2 hover-bg-surface-subtle"
                            >
                              <ArrowLeft className="icon-lg" />
                            </button>
                          )}
                          <h3 className="text-large ellipsis bold text-strong-2 uppercase public-support-portal-ticket-dashboard-heading">
                            {waFlowView === 'dashboard'
                              ? 'TICKET DASHBOARD'
                              : waFlowView === 'raise'
                              ? 'Raise a ticket'
                              : waFlowView === 'process'
                              ? waSelectedTicketId || 'Ticket Progress'
                              : 'VIEW MY TICKETS'}
                          </h3>
                        </div>
                        <div className="row gap-1">
                          <span className="text-muted p-1">
                            <MoreVertical className="icon-md" />
                          </span>
                          <button
                            type="button"
                            onClick={() => setWaFlowView('none')}
                            aria-label="Close Ticket Flow"
                            className="rounded-full p-1 clickable text-strong-2 hover-bg-surface-subtle"
                          >
                            <X className="icon-lg" />
                          </button>
                        </div>
                      </div>

                      {/* Progress Bar */}
                      <div className="rounded-full overflow-hidden full-width bar-neutral public-support-portal-progress">
                        <div
                          className={cn(
                            'rounded-full transition-timing-function-cubic-bezier0-4x0x0-2x1 h-100 bg-00a884 public-support-portal-box-3',
                            waFlowView === 'dashboard' ? 'public-support-portal-box-3-dashboard' : 'full-width'
                          )}
                        />
                      </div>
                    </div>

                    {/* Step 1: TICKET DASHBOARD (White bg, Black text) */}
                    {waFlowView === 'dashboard' && (
                      <div className="overflow-y-auto fill-space bg-surface public-support-portal-raise-ticket-block">
                        <button
                          type="button"
                          onClick={() => {
                            setWaFormDept(adminDepartments[0] || 'OH')
                            setWaFlowView('raise')
                          }}
                          className="row between gap-4 full-width clickable public-support-portal-raise-ticket-button"
                        >
                          <div>
                            <div className="text-semibold text-strong-2 public-support-portal-raise-ticket-text">
                              Raise a ticket
                            </div>
                            <div className="text-small text-muted mt-0-5">
                              Raise a new ticket for our direct support
                            </div>
                          </div>
                          <ChevronRight className="icon-lg text-faint keep-size" />
                        </button>

                        <button
                          type="button"
                          onClick={() => setWaFlowView('myTickets')}
                          className="row between gap-4 full-width clickable public-support-portal-raise-ticket-button"
                        >
                          <div>
                            <div className="text-semibold text-strong-2 public-support-portal-raise-ticket-text">
                              View my tickets
                            </div>
                            <div className="text-small text-muted mt-0-5">
                              View your existing ticket status
                            </div>
                          </div>
                          <ChevronRight className="icon-lg text-faint keep-size" />
                        </button>
                      </div>
                    )}

                    {/* Step 2: RAISE A TICKET FORM (White bg, Black text, Admin departments only) */}
                    {waFlowView === 'raise' && (
                      <form
                        onSubmit={handleWaRaiseSubmit}
                        className="overflow-hidden fill-space stack-column bg-surface"
                      >
                        <div className="stack-md overflow-y-auto grow-p-4">
                          {/* Description */}
                          <div>
                            <textarea
                              rows={4}
                              maxLength={600}
                              value={waFormDesc}
                              onChange={(e) => setWaFormDesc(e.target.value)}
                              placeholder="Description"
                              className="input input-area full-width"
                            />
                            <div className="text-right text-11px text-muted mt-1">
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
                              className="input full-width"
                            />
                          </div>

                          {/* Document (Optional) */}
                          <div className="stack-xs">
                            <div className="card-title-soft">
                              Document (Optional)
                            </div>
                            <p className="text-small text-muted">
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
                              <div className="flex-gap-2 wrap-pt-1">
                                {waFormDocs.map((doc, idx) => (
                                  <span
                                    key={`${doc.name}-${idx}`}
                                    className="inline-row text-11px rounded-2-border gap-1-5 bg-surface-subtle public-support-portal-name-label"
                                  >
                                    <FileText className="icon-xs text-00a884" />
                                    <span className="ellipsis public-support-portal-name-label-2">{doc.name}</span>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setWaFormDocs((prev) => prev.filter((_, i) => i !== idx))
                                      }
                                      className="text-muted hover-danger-600 clickable"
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
                            <label className="text-small block text-semibold text-body-2 mb-1">
                              Department
                            </label>
                            <select
                              value={waFormDept || adminDepartments[0] || ''}
                              onChange={(e) => setWaFormDept(e.target.value)}
                              aria-label="Department"
                              className="input full-width"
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
                              className="input full-width"
                            />
                            <div className="text-11px text-muted mt-1 pl-1-pr-1">Test field</div>
                          </div>

                          {/* dept (Optional) */}
                          <div>
                            <input
                              type="text"
                              value={waFormOptDept}
                              onChange={(e) => setWaFormOptDept(e.target.value)}
                              placeholder="dept (Optional)"
                              className="input full-width"
                            />
                          </div>
                        </div>

                        <div className="p-4 keep-size bg-surface border-top">
                          <button
                            type="submit"
                            disabled={!waFormDesc.trim() || !waFormSubject.trim()}
                            className={cn(
                              'text-body rounded-full bold full-width smooth public-support-portal-submit-button',
                              waFormDesc.trim() && waFormSubject.trim()
                                ? 'clickable on-primary bg-00a884 public-support-portal-submit-button-trim'
                                : 'text-faint bar-neutral public-support-portal-submit-button-not-trim'
                            )}
                          >
                            Submit
                          </button>
                        </div>
                      </form>
                    )}

                    {/* Step 3: VIEW MY TICKETS (Numbers at top, NO status filter pills) */}
                    {waFlowView === 'myTickets' && (
                      <div className="overflow-hidden fill-space stack-column bg-surface">
                        <div className="border-bottom no-shrink-gap-2 text-center data-cell-compact grid public-support-portal-grid-3">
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
                              className="rounded-3-border pt-2-pb-2 bg-surface-muted"
                            >
                              <div className="text-large text-strong-2 extrabold">
                                {stat.value}
                              </div>
                              <div className="text-10px-muted text-semibold">
                                {stat.label}
                              </div>
                            </div>
                          ))}
                        </div>

                        <div className="stack-sm overflow-y-auto grow-p-4">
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
                                className="field-stack rounded-3-border p-3-5-bg-surface full-width clickable public-support-portal-id-button"
                              >
                                <div className="row between gap-2">
                                  <span className="text-small mono-bold text-00a884">
                                    {t.id}
                                  </span>
                                  <StatusBadge status={t.status} />
                                </div>
                                <div className="card-title-soft ellipsis">
                                  {t.title}
                                </div>
                                <div className="text-11px text-muted">
                                  {t.department || t.category || 'Support'} •{' '}
                                  <span className="capitalize">{t.source || 'web'}</span>
                                </div>
                              </button>
                            ))}

                          {companyTickets.length === 0 && (
                            <div className="text-center-muted text-small pt-12-pb-12">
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
                        <div className="stack-lg overflow-y-auto fill-space p-5-bg-surface">
                          <div className="field-stack rounded-3-border p-4-bg-surface-muted">
                            <div className="row between gap-2">
                              <span className="text-small mono-bold text-00a884">
                                {t.id}
                              </span>
                              <StatusBadge status={t.status} />
                            </div>
                            <div className="text-body bold text-strong-2">{t.title}</div>
                            <div className="text-small text-muted">
                              {t.department || t.category || 'Support'} •{' '}
                              {formatShortDateTime(t.createdAt)}
                            </div>
                          </div>

                          <div className="stack-tight">
                            <div className="text-small text-muted bold caps mb-3">
                              Ticket Progress
                            </div>
                            {TICKET_PROCESS_STEPS.map((step, idx) => {
                              const completed = idx <= activeIdx
                              return (
                                <div key={step.key} className="row-top gap-3">
                                  <div className="row column">
                                    <div
                                      className={cn(
                                        'row text-11px rounded-full bold icon-xl public-support-portal-icon-box-4',
                                        completed
                                          ? 'on-primary bg-00a884 public-support-portal-icon-box-4-completed'
                                          : 'public-support-portal-icon-box-4-not-completed'
                                      )}
                                    >
                                      {completed ? '✓' : idx + 1}
                                    </div>
                                    {idx < TICKET_PROCESS_STEPS.length - 1 && (
                                      <div
                                        className={cn(
                                          'public-support-portal-block',
                                          idx < activeIdx ? 'bg-00a884' : 'bar-neutral'
                                        )}
                                      />
                                    )}
                                  </div>
                                  <div className="pt-0-5">
                                    <div
                                      className={cn(
                                        'text-body text-semibold',
                                        completed ? 'text-strong' : 'text-faint'
                                      )}
                                    >
                                      {step.label}
                                    </div>
                                    {idx === activeIdx && (
                                      <div className="text-11px medium text-00a884">
                                        Current stage
                                      </div>
                                    )}
                                  </div>
                                </div>
                              )
                            })}
                          </div>

                          {isDone && !isRated && (
                            <div className="stack-sm-tight p-4 rounded-3 bg-warning-50 public-support-portal-rate-completed-ticket-panel">
                              <div className="text-small bold text-strong-2">
                                Rate This Completed Ticket
                              </div>
                              <div className="row gap-1">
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
                                  dispatch(submitFeedback(t.id, {
                                    rating: waFeedbackStars,
                                    comment: 'Rated from ticket progress view',
                                    actor: cust,
                                  }))
                                }}
                                className="text-small pt-2-pb-2 bold full-width clickable public-support-portal-submit-rating-button"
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
          <div className="stack-md pt-4 pb-4 text-center">
            <div className="row rounded-full text-primary-dark justify-center push-right-mr-auto public-support-portal-icon-box-5">
              <CheckCircle2 className="size-8" />
            </div>
            <div>
              <div className="text-small text-muted bold caps">
                Reference ID
              </div>
              <div className="mt-1 text-primary-dark code-text extrabold text-4xl">
                {createdTicketId}
              </div>
            </div>
            <p className="text-small text-secondary push-right-mr-auto max-w-96">
              An automatic acknowledgement has been recorded and our team will respond based on your
              priority SLA.
            </p>
            <div className="row gap-3 pt-2 justify-center">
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
              <label className="text-small block text-semibold text-body-2 mb-1">
                Description <span className="required-mark">*</span>
              </label>
              <textarea
                rows={4}
                maxLength={600}
                value={formDescription}
                onChange={(e) => setFormDescription(e.target.value)}
                placeholder="Description"
                required
                className="input input-area full-width"
              />
              <div className="text-right text-11px text-muted mt-1">
                {formDescription.length} / 600
              </div>
            </div>

            <div>
              <label className="text-small block text-semibold text-body-2 mb-1">
                Subject <span className="required-mark">*</span>
              </label>
              <input
                type="text"
                value={formTitle}
                onChange={(e) => setFormTitle(e.target.value)}
                placeholder="Subject"
                required
                className="input full-width"
              />
            </div>

            {/* Document (Optional) */}
            <div className="field-stack">
              <div className="text-small text-semibold text-body-2">Document (Optional)</div>
              <p className="text-11px text-muted">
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
                <div className="flex-gap-2 wrap-pt-1">
                  {formDocs.map((doc, idx) => (
                    <span
                      key={`${doc.name}-${idx}`}
                      className="inline-row text-11px rounded-2-border gap-1-5 bg-surface-subtle public-support-portal-name-label"
                    >
                      <FileText className="icon-xs text-00a884" />
                      <span className="ellipsis public-support-portal-name-label-2">{doc.name}</span>
                      <button
                        type="button"
                        onClick={() => setFormDocs((prev) => prev.filter((_, i) => i !== idx))}
                        className="text-muted hover-danger-600 clickable"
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
              <label className="text-small block text-semibold text-body-2 mb-1">Department</label>
              <select
                value={formDept || adminDepartments[0] || ''}
                onChange={(e) => setFormDept(e.target.value)}
                className="input full-width"
              >
                {adminDepartments.map((dept) => (
                  <option key={dept} value={dept}>
                    {dept}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid-1 gap-3 form-grid">
              <div>
                <label className="text-small block text-semibold text-body-2 mb-1">Test field</label>
                <input
                  type="text"
                  value={formTestField}
                  onChange={(e) => setFormTestField(e.target.value)}
                  placeholder="Test field"
                  className="input full-width"
                />
              </div>
              <div>
                <label className="text-small block text-semibold text-body-2 mb-1">
                  dept (Optional)
                </label>
                <input
                  type="text"
                  value={formOptDept}
                  onChange={(e) => setFormOptDept(e.target.value)}
                  placeholder="dept (Optional)"
                  className="input full-width"
                />
              </div>
            </div>

            <div className="row justify-end pt-2 gap-2-5">
              <Button variant="secondary" type="button" onClick={() => setRaiseModalOpen(false)}>
                Cancel
              </Button>
              <button
                type="submit"
                disabled={submitting}
                className="btn btn-primary btn-md"
              >
                <Sparkles className="icon-md keep-size" />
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
                  <div className="row-top between gap-1">
                    {steps.map((st, idx) => {
                      const done = idx <= stepIdx
                      return (
                        <div key={st.num} className="row fill-space column-center anchor">
                          {idx < steps.length - 1 && (
                            <div
                              className={cn(
                                'full-width absolute public-support-portal-layer-2',
                                idx < stepIdx ? 'border-28a735' : 'border-gray-300'
                              )}
                            />
                          )}
                          <div
                            className={cn(
                              'row text-small rounded-full size-8 bold public-support-portal-num-icon-box',
                              done
                                ? 'border-28a735 bg-28a735 on-primary'
                                : 'text-muted border-gray-300 bg-surface'
                            )}
                          >
                            {st.num}
                          </div>
                          <span
                            className={cn(
                              'text-11px text-semibold mt-1-5 leading-1-25',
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

            <div className="row wrap-gap-2">
              <StatusBadge status={detailTicket.status} />
              <PriorityBadge priority={detailTicket.priority} />
              {detailTicket.jiraKey && (
                <Badge tone="purple">
                  <span className="code-text">{detailTicket.jiraKey}</span>
                </Badge>
              )}
            </div>

            <div className="text-small-leading-1-625 rounded-3-border p-4-bg-surface-muted text-body-2">
              {detailTicket.description}
            </div>

            <div className="overflow-y-auto stack-sm-tight public-support-portal-public-timeline-messages-stack">
              <div className="text-tiny-faint bold caps">
                Public Timeline &amp; Messages
              </div>
              {detailMessages.length === 0 ? (
                <div className="text-small text-muted italic pt-3-pb-3">
                  No messages yet. Add a reply below.
                </div>
              ) : (
                detailMessages.map((m) => (
                  <div
                    key={m.id}
                    className={cn(
                      'stack-tight text-small rounded-3 p-3 outlined',
                      m.type === 'system'
                        ? 'border-border text-secondary bg-surface-muted'
                        : 'text-title public-support-portal-ask-eva-automation-panel-not-system'
                    )}
                  >
                    <div className="row text-10px-muted between">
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

            <form onSubmit={handleSendPublicReply} className="row pt-2-border-top-light gap-2">
              <input
                type="text"
                value={replyText}
                onChange={(e) => setReplyText(e.target.value)}
                placeholder="Write a public reply..."
                className="input fill-space"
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
            className="input input-area full-width"
          />
          <div className="justify-end flex-gap-2">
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
          <div className="row pt-2-pb-2 gap-2 justify-center">
            {[1, 2, 3, 4, 5].map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => setFeedbackRating(n)}
                className="p-1 clickable"
                aria-label={`Rate ${n} stars`}
              >
                <Star
                  className={cn(
                    'size-8 smooth',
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
            className="input input-area full-width"
          />
          <div className="justify-end flex-gap-2">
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
              dispatch(updateTicket(editTicketTarget.id, {
                title: editTicketTarget.title.trim(),
                description: editTicketTarget.description.trim(),
                department: editTicketTarget.department,
                category: editTicketTarget.department,
                priority: editTicketTarget.priority,
              }))
              setEditTicketTarget(null)
            }}
            className="stack-md"
          >
            <div>
              <label className="text-small block text-semibold text-body-2 mb-1">Subject</label>
              <input
                type="text"
                value={editTicketTarget.title}
                onChange={(e) =>
                  setEditTicketTarget({ ...editTicketTarget, title: e.target.value })
                }
                className="input full-width"
                required
              />
            </div>
            <div className="grid-1 gap-3 form-grid">
              <div>
                <label className="text-small block text-semibold text-body-2 mb-1">
                  Department
                </label>
                <select
                  value={editTicketTarget.department}
                  onChange={(e) =>
                    setEditTicketTarget({ ...editTicketTarget, department: e.target.value })
                  }
                  className="input full-width"
                >
                  {adminDepartments.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-small block text-semibold text-body-2 mb-1">Priority</label>
                <select
                  value={editTicketTarget.priority}
                  onChange={(e) =>
                    setEditTicketTarget({ ...editTicketTarget, priority: e.target.value })
                  }
                  className="input full-width"
                >
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                </select>
              </div>
            </div>
            <div>
              <label className="text-small block text-semibold text-body-2 mb-1">
                Description
              </label>
              <textarea
                rows={4}
                value={editTicketTarget.description}
                onChange={(e) =>
                  setEditTicketTarget({ ...editTicketTarget, description: e.target.value })
                }
                className="input input-area full-width"
              />
            </div>
            <div className="justify-end flex-gap-2">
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
              const res = dispatch(requestOrCancelTicket(
                cancelTicketTarget.id,
                { reason: cancelReason, remarks: cancelRemarks },
                actor,
                cancellationPolicies
              ))
              if (res?.ok) {
                setCancelTicketTarget(null)
              }
            }}
            className="stack-form"
          >
            <div>
              <label className="text-small block text-semibold text-body-2 mb-1">
                Cancellation Reason {cancellationPolicies.reasonMandatory !== false && '*'}
              </label>
              <textarea
                rows={3}
                value={cancelReason}
                onChange={(e) => setCancelReason(e.target.value)}
                placeholder="Explain why you want to cancel this ticket..."
                required={cancellationPolicies.reasonMandatory !== false}
                className="input input-sm input-area full-width"
              />
            </div>
            {cancellationPolicies.allowCustomerRemarks !== false && (
              <div>
                <label className="text-small block text-semibold text-body-2 mb-1">
                  Additional Remarks (Optional)
                </label>
                <input
                  type="text"
                  value={cancelRemarks}
                  onChange={(e) => setCancelRemarks(e.target.value)}
                  placeholder="Optional remarks..."
                  className="input input-sm full-width"
                />
              </div>
            )}
            <div className="justify-end flex-gap-2">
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
            dispatch(deleteTicket(confirmDeleteTicket.id))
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
