import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { SEED_COMPANIES } from '@/data/mockData'
import { useNotificationStore } from '@/store/notificationStore'
import { usePermissionStore } from '@/store/permissionStore'
import { getSafeStorage, nextUid, registerCrossTabSync, STORAGE_KEYS } from '@/store/persistStorage'
import { useToastStore } from '@/store/toastStore'
import { useUserStore } from '@/store/userStore'

let planSeq = 10
let ticketSeq = 10
let auditSeq = 20
let leadSeq = 20
let invSeq = 100

export const DEFAULT_TICKETING_MODULES = [
  'Ticket Queue & Triage',
  'SLA Escalations & Alerts',
  'Kanban Board',
  'Manager L2-to-L1 Escalation Approvals',
  'Knowledge Base & FAQs',
  'Canned Replies & Macros',
  'Customer Portal',
  'Business Hours & Holidays',
  'Multi-Role RBAC',
  'CSAT & Feedback',
  'Email & WhatsApp Routing',
  'API & Webhooks',
  'Custom Branding',
  'Audit Logs',
]

export const SEED_PLANS = [
  {
    id: 'plan-starter',
    name: 'Starter',
    tagline: 'Essential helpdesk for small support teams',
    monthlyPrice: 1499,
    annualPrice: 14990,
    maxDepartments: 2,
    maxAgents: 5,
    maxQueues: 2,
    maxTicketsPerMonth: 250,
    maxMessagesPerMonth: 1000,
    mostPopular: false,
    enabledModules: [
      'Ticket Queue & Triage',
      'Customer Portal',
      'Knowledge Base & FAQs',
      'Canned Replies & Macros',
      'Audit Logs',
    ],
  },
  {
    id: 'plan-growth',
    name: 'Growth',
    tagline: 'L1/L2 multi-channel support with SLA & escalations',
    monthlyPrice: 3999,
    annualPrice: 39990,
    maxDepartments: 5,
    maxAgents: 15,
    maxQueues: 5,
    maxTicketsPerMonth: 1000,
    maxMessagesPerMonth: 5000,
    mostPopular: true,
    enabledModules: [
      'Ticket Queue & Triage',
      'SLA Escalations & Alerts',
      'Kanban Board',
      'Manager L2-to-L1 Escalation Approvals',
      'Knowledge Base & FAQs',
      'Canned Replies & Macros',
      'Customer Portal',
      'Business Hours & Holidays',
      'CSAT & Feedback',
      'Email & WhatsApp Routing',
      'Audit Logs',
    ],
  },
  {
    id: 'plan-enterprise',
    name: 'Enterprise',
    tagline: 'Full-scale multi-department support operations',
    monthlyPrice: 9999,
    annualPrice: 99990,
    maxDepartments: 15,
    maxAgents: 50,
    maxQueues: 12,
    maxTicketsPerMonth: 10000,
    maxMessagesPerMonth: 30000,
    mostPopular: false,
    enabledModules: [...DEFAULT_TICKETING_MODULES],
  },
]

export const SEED_TENANTS = SEED_COMPANIES

export const SEED_INVOICES = [
  {
    id: 'EVA-SAAS-4402',
    tenantId: 'comp-verve',
    business: 'Verve Logistics',
    plan: 'Enterprise',
    cycle: 'Monthly',
    amount: 9999,
    date: '2026-12-11',
    status: 'Paid',
  },
]

export const SEED_PLATFORM_LEADS = [
  {
    id: 'lead-101',
    businessName: 'NovaHealth Diagnostics',
    contactPerson: 'Dr. Kavita Rao',
    email: 'kavita@novahealth.in',
    phone: '+91 98455 10293',
    leadSource: 'Website Demo',
    status: 'Qualified',
    followUpDate: new Date(Date.now() + 2 * 86400000).toISOString().slice(0, 10),
    remarks: 'Looking for 14-day trial with L1/L2 escalation workflow.',
    convertedTenantId: null,
    createdAt: new Date(Date.now() - 2 * 86400000).toISOString(),
  },
  {
    id: 'lead-102',
    businessName: 'FinBridge Capital',
    contactPerson: 'Rakesh Menon',
    email: 'rakesh@finbridge.in',
    phone: '+91 98201 77412',
    leadSource: 'Referral',
    status: 'Contacted',
    followUpDate: new Date(Date.now() + 4 * 86400000).toISOString().slice(0, 10),
    remarks: 'Interested in Growth plan for 12 support agents.',
    convertedTenantId: null,
    createdAt: new Date(Date.now() - 4 * 86400000).toISOString(),
  },
]

export const SEED_SUBSCRIPTION_REQUESTS = [
  {
    id: 'subreq-1',
    tenantId: 'comp-abc',
    requestType: 'Trial Conversion',
    currentPlanName: 'Growth (14-Day Trial)',
    requestedPlanId: 'plan-growth',
    requestedPlanName: 'Growth',
    cycle: 'Monthly',
    amount: 3999,
    paymentStatus: 'Pending Verification',
    status: 'pending',
    rejectionReason: '',
    submittedAt: new Date(Date.now() - 6 * 3600000).toISOString(),
    notes: 'Ready to convert ABC Company trial to Growth Monthly.',
  },
]

export const SEED_PAYMENT_VERIFICATIONS = [
  {
    id: 'payver-1',
    tenantId: 'comp-abc',
    businessName: 'ABC Company',
    ownerName: 'Priya Sharma',
    planId: 'plan-growth',
    planName: 'Growth',
    cycle: 'Monthly',
    amount: 3999,
    transactionRef: 'UTR-ABC-9823410',
    proofName: 'abc-growth-payment-receipt.png',
    submittedAt: new Date(Date.now() - 5 * 3600000).toISOString(),
    status: 'pending',
    rejectionReason: '',
    reviewedAt: null,
  },
]

export const SEED_SUPPORT_EMPLOYEES = [
  {
    id: 'emp-sup-1',
    name: 'Aarav Mehta',
    email: 'aarav.support@askeva.in',
    phone: '+91 98201 11001',
    roleTitle: 'Lead Platform Support Engineer',
    status: 'active',
    createdAt: '2025-01-10T09:00:00.000Z',
  },
  {
    id: 'emp-sup-2',
    name: 'Nisha Kapoor',
    email: 'nisha.support@askeva.in',
    phone: '+91 98201 11002',
    roleTitle: 'Platform Support Specialist',
    status: 'active',
    createdAt: '2025-03-15T09:00:00.000Z',
  },
]

export const SEED_TRIAL_FEEDBACK = [
  {
    id: 'tfb-1',
    tenantId: 'comp-abc',
    submittedBy: 'Priya Sharma',
    rating: 5,
    feedback: 'L1/L2 routing and SLA countdowns are working smoothly for our 10-agent team.',
    createdAt: new Date(Date.now() - 12 * 3600000).toISOString(),
  },
]

export const SEED_SUPPORT_TICKETS = [
  {
    id: 'SUP-101',
    tenantId: 'comp-abc',
    business: 'ABC Company',
    category: 'Channel Configuration',
    subject: 'Enable WhatsApp Business API webhook for ABC Company portal',
    description: 'Need assistance verifying WhatsApp webhook callback URL in ASKEVA Ticketing Tool settings.',
    requestedBy: 'Priya Sharma',
    assignedEmployeeId: 'emp-sup-1',
    assignedEmployee: 'Aarav Mehta',
    createdAt: '24 Dec 2026, 11:30 am',
    priority: 'HIGH',
    supportAccess: 'approved',
    status: 'Open',
    messages: [
      {
        id: 'supmsg-1',
        sender: 'Priya Sharma (Business Owner)',
        body: 'We need help verifying our WhatsApp webhook callback URL in ASKEVA settings.',
        createdAt: '24 Dec 2026, 11:30 am',
      },
    ],
  },
  {
    id: 'SUP-102',
    tenantId: 'comp-verve',
    business: 'Verve Logistics',
    category: 'Custom Domain & SSL',
    subject: 'Configure custom domain SSL for Verve Customer Portal',
    description: 'Requesting SSL certificate provisioning for support.vervelogistics.in.',
    requestedBy: 'Vikram Nair',
    assignedEmployeeId: 'emp-sup-2',
    assignedEmployee: 'Nisha Kapoor',
    createdAt: '22 Dec 2026, 4:40 pm',
    priority: 'MEDIUM',
    supportAccess: 'none',
    status: 'In Progress',
    messages: [
      {
        id: 'supmsg-2',
        sender: 'Vikram Nair (Business Owner)',
        body: 'Please help provision SSL for support.vervelogistics.in.',
        createdAt: '22 Dec 2026, 4:40 pm',
      },
    ],
  },
]

export const SEED_PLATFORM_AUDIT = [
  {
    id: 'aud-1',
    timestamp: '24 Dec 2026, 10:15 am',
    actor: 'Aarav Mehta (Super Admin)',
    role: 'SUPER_ADMIN',
    action: 'Onboarded ABC Company on 14-day free trial',
    context: 'ABC Company',
  },
  {
    id: 'aud-2',
    timestamp: '24 Dec 2026, 11:00 am',
    actor: 'Priya Sharma (Business Owner)',
    role: 'BUSINESS_OWNER',
    action: 'Configured 10 support agents across L1 (4) and L2 (6) tiers',
    context: 'ABC Company',
  },
]

export const SEED_MRR_SERIES = [
  { month: 'Jul', mrr: 9999 },
  { month: 'Aug', mrr: 9999 },
  { month: 'Sep', mrr: 9999 },
  { month: 'Oct', mrr: 9999 },
  { month: 'Nov', mrr: 9999 },
  { month: 'Dec', mrr: 9999 },
]

export const SEED_DEPARTMENTS = [
  'SaaS & Cloud Solutions',
  'Supply Chain & Fleet',
  'Fintech & Lending',
  'Healthcare & Diagnostics',
  'E-Commerce & Retail',
  'Technical Support',
]

export const DEFAULT_PLATFORM_SETTINGS = {
  brandName: 'AskEva Ticketing Cloud',
  currency: 'INR (₹) — India-First',
  timezone: 'Asia/Kolkata (IST)',
  trialDays: 14,
  allowSelfServe: true,
  rollouts: {
    whatsappTicketIntake: true,
    autoRoundRobin: true,
    slaRiskEscalations: true,
    autoCloseReminder24h: true,
    aiSupportAssistant: true,
  },
}

export const DEFAULT_INTEGRATIONS = [
  // Communication & Support
  {
    id: 'int-gmail',
    name: 'Gmail',
    category: 'communication',
    purpose: 'Receive and reply to customer support tickets via Gmail',
    enabled: false,
    configured: false,
    config: { supportEmail: '', clientId: '', autoCreateTicket: 'Yes' },
  },
  {
    id: 'int-outlook',
    name: 'Microsoft Outlook',
    category: 'communication',
    purpose: 'Outlook email support for incoming and outgoing ticket threads',
    enabled: false,
    configured: false,
    config: { supportEmail: '', tenantId: '', clientId: '' },
  },
  {
    id: 'int-whatsapp',
    name: 'WhatsApp Business API',
    category: 'communication',
    purpose: 'Customer support messages and automated ticket notifications',
    enabled: false,
    configured: false,
    config: { phoneNumberId: '', businessAccountId: '', webhookVerifyToken: '' },
  },
  {
    id: 'int-sms',
    name: 'SMS Gateway',
    category: 'communication',
    purpose: 'Ticket updates, OTP verification, and SLA breach alerts',
    enabled: false,
    configured: false,
    config: { provider: 'MSG91 / Twilio', senderId: 'ASKEVA', route: 'Transactional' },
  },
  // Lead Generation
  {
    id: 'int-web-lead',
    name: 'Website Lead Form',
    category: 'lead_gen',
    purpose: 'Collect website enquiries directly into Leads Pipeline',
    enabled: false,
    configured: false,
    config: { webhookUrl: 'https://api.askeva.in/webhooks/leads/web', defaultSource: 'Website' },
  },
  {
    id: 'int-meta-lead',
    name: 'Meta Lead Ads',
    category: 'lead_gen',
    purpose: 'Collect Facebook & Instagram campaign leads automatically',
    enabled: false,
    configured: false,
    config: { pageId: '', adAccountId: '', verifyToken: '' },
  },
  {
    id: 'int-linkedin-lead',
    name: 'LinkedIn Lead Gen',
    category: 'lead_gen',
    purpose: 'Collect LinkedIn B2B campaign enquiries into Leads Pipeline',
    enabled: false,
    configured: false,
    config: { organizationUrn: '', formId: '' },
  },
  {
    id: 'int-google-forms',
    name: 'Google Forms',
    category: 'lead_gen',
    purpose: 'Collect enquiry form responses into Leads Pipeline',
    enabled: false,
    configured: false,
    config: { formId: '', sheetSyncEmail: '' },
  },
  // Payment Gateway
  {
    id: 'int-razorpay',
    name: 'Razorpay',
    category: 'payment',
    purpose: 'Subscription billing, plan upgrades, and automated payment verification',
    enabled: false,
    configured: false,
    config: { mode: 'Test', keyId: '', webhookSecret: '' },
  },
]

const nowTimestamp = () =>
  new Date().toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  })

function syncTenantToUserStore(tenant) {
  const userState = useUserStore.getState()
  const exists = userState.companies.some((c) => c.id === tenant.id)
  if (exists) {
    useUserStore.setState({
      companies: userState.companies.map((c) => (c.id === tenant.id ? { ...c, ...tenant } : c)),
    })
  } else {
    useUserStore.setState({
      companies: [tenant, ...userState.companies],
    })
  }
}

export const usePlatformStore = create(
  persist(
    (set, get) => ({
      plans: SEED_PLANS.map((p) => ({ status: 'active', ...p })),
      tenants: SEED_TENANTS,
      invoices: SEED_INVOICES,
      leads: SEED_PLATFORM_LEADS,
      subscriptionRequests: SEED_SUBSCRIPTION_REQUESTS,
      paymentVerifications: SEED_PAYMENT_VERIFICATIONS,
      integrationRequests: [],
      trialFeedbacks: SEED_TRIAL_FEEDBACK,
      supportEmployees: SEED_SUPPORT_EMPLOYEES,
      supportTickets: SEED_SUPPORT_TICKETS,
      auditLogs: SEED_PLATFORM_AUDIT,
      mrrSeries: SEED_MRR_SERIES,
      industries: SEED_DEPARTMENTS,
      settings: DEFAULT_PLATFORM_SETTINGS,
      integrations: DEFAULT_INTEGRATIONS,
      moduleUsage: {},

      logAudit: (actor, role, action, context = 'Platform') => {
        const entry = {
          id: nextUid('aud', auditSeq++),
          timestamp: nowTimestamp(),
          actor,
          role,
          action,
          context,
        }
        set((s) => ({ auditLogs: [entry, ...s.auditLogs] }))
      },

      addAuditLog: ({ actor, role, action, detail }) => {
        get().logAudit(actor, role, action, detail || 'Platform')
      },

      recordModuleAccess: (tenantId, moduleName) => {
        if (!tenantId || tenantId === 'platform' || !moduleName) return
        set((s) => {
          const prevTenant = s.moduleUsage?.[tenantId] || {}
          const prevMod = prevTenant[moduleName] || { count: 0, lastAccessedAt: null }
          return {
            moduleUsage: {
              ...(s.moduleUsage || {}),
              [tenantId]: {
                ...prevTenant,
                [moduleName]: {
                  count: prevMod.count + 1,
                  lastAccessedAt: new Date().toISOString(),
                },
              },
            },
          }
        })
      },

      addTenant: ({
        name,
        industry,
        contactPerson,
        contactEmail,
        ownerName,
        ownerEmail,
        password = '',
        phone,
        location,
        planId,
        status = 'trial',
      }) => {
        const cleanName = name?.trim()
        const cleanEmail = ownerEmail?.trim().toLowerCase()
        if (!cleanName || !ownerName?.trim() || !cleanEmail) {
          return { ok: false, error: 'Organization name, Business Owner name, and email are required.' }
        }

        const dupTenant = get().tenants.find(
          (t) => t.name.toLowerCase() === cleanName.toLowerCase()
        )
        if (dupTenant) {
          return { ok: false, error: `An organization named "${cleanName}" already exists.` }
        }

        const userStore = useUserStore.getState()
        const dupUser = userStore.users.find((u) => u.email.toLowerCase() === cleanEmail)
        if (dupUser) {
          return { ok: false, error: `A user with email "${cleanEmail}" already exists.` }
        }

        const plan = get().plans.find((p) => p.id === planId) || get().plans[1] || get().plans[0]
        const slug = `/${cleanName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}`
        const nowIso = new Date().toISOString()
        const trialEndsAt = new Date(Date.now() + 14 * 86400000).toISOString()
        const isTrial = status === 'trial'

        const tenant = {
          id: `comp_${Date.now().toString(36)}`,
          name: cleanName,
          industry: industry || 'SaaS & Cloud Solutions',
          slug,
          contactPerson: contactPerson?.trim() || ownerName.trim(),
          contactEmail: contactEmail?.trim().toLowerCase() || cleanEmail,
          ownerName: ownerName.trim(),
          ownerEmail: cleanEmail,
          phone: phone?.trim() || '+91 98000 00000',
          location: location?.trim() || 'Bengaluru, India',
          timezone: 'Asia/Kolkata',
          currency: 'INR',
          gstin: 'PENDING',
          planId: plan?.id || 'plan-growth',
          plan: plan?.name || 'Growth',
          status,
          trialStartedAt: isTrial ? nowIso : null,
          trialEndsAt: isTrial ? trialEndsAt : null,
          subscriptionStartedAt: isTrial ? null : nowIso,
          renewalDate: (isTrial ? trialEndsAt : new Date(Date.now() + 30 * 86400000).toISOString()).slice(0, 10),
          joinedAt: nowIso.slice(0, 10),
          maxDepartments: plan?.maxDepartments || 5,
          maxAgents: plan?.maxAgents || 15,
          maxQueues: plan?.maxQueues || 5,
          maxTickets: plan?.maxTicketsPerMonth || 1000,
          maxTicketsPerMonth: plan?.maxTicketsPerMonth || 1000,
          maxMessagesPerMonth: plan?.maxMessagesPerMonth || 5000,
          departmentsUsed: 1,
          agentsUsed: 0,
          queuesUsed: 1,
          monthlyTickets: 0,
          messagesSent: 0,
          activeOpenTickets: 0,
          createdAt: nowIso,
        }

        // Create Business Owner login in userStore (password hashed, never plaintext)
        const ownerRes = userStore.createUser(
          {
            name: ownerName.trim(),
            email: cleanEmail,
            phone: phone?.trim() || '+91 98000 00000',
            password,
            role: 'BUSINESS_OWNER',
            companyId: tenant.id,
          },
          { role: 'SUPER_ADMIN' }
        )
        if (!ownerRes.ok) {
          return ownerRes
        }

        set((s) => ({
          tenants: [tenant, ...s.tenants],
          invoices: isTrial
            ? s.invoices
            : [
                {
                  id: nextUid('EVA-SAAS', invSeq++),
                  tenantId: tenant.id,
                  business: tenant.name,
                  plan: tenant.plan,
                  cycle: 'Monthly',
                  amount: plan?.monthlyPrice || 0,
                  date: nowIso.slice(0, 10),
                  status: 'Paid',
                },
                ...s.invoices,
              ],
        }))

        syncTenantToUserStore(tenant)
        usePermissionStore.getState().initCompanyPermissions(tenant.id)

        get().logAudit(
          'Platform Super Admin',
          'SUPER_ADMIN',
          `Onboarded organization ${tenant.name} & Business Owner ${cleanEmail} (${isTrial ? '14-day trial' : tenant.plan})`,
          tenant.name
        )

        useNotificationStore.getState().addNotification({
          companyId: 'platform',
          roleTarget: ['SUPER_ADMIN'],
          title: 'New Business Created',
          message: `${tenant.name} onboarded (${isTrial ? '14-day trial' : tenant.plan}) with Business Owner ${ownerName.trim()}.`,
        })
        useNotificationStore.getState().addNotification({
          companyId: tenant.id,
          roleTarget: ['BUSINESS_OWNER'],
          title: 'Business Owner Account Created',
          message: `Welcome to ${tenant.name}! Your ${isTrial ? '14-day free trial' : `${tenant.plan} plan`} is now active.`,
        })

        useToastStore.getState().addToast({
          title: 'Organization onboarded',
          message: `${tenant.name} created with Business Owner login (${cleanEmail}).`,
          type: 'success',
        })

        return { ok: true, tenant, owner: ownerRes.user }
      },

      updateTenant: (tenantId, patch) => {
        const current = get().tenants.find((x) => x.id === tenantId)
        if (!current) return { ok: false, error: 'Organization not found.' }

        if (patch.name && patch.name.trim().toLowerCase() !== current.name.toLowerCase()) {
          const dup = get().tenants.find(
            (x) => x.id !== tenantId && x.name.toLowerCase() === patch.name.trim().toLowerCase()
          )
          if (dup) return { ok: false, error: `Organization "${patch.name.trim()}" already exists.` }
        }

        const plan = patch.planId
          ? get().plans.find((p) => p.id === patch.planId)
          : get().plans.find((p) => p.id === current.planId)

        const updated = {
          ...current,
          ...patch,
          plan: plan?.name || current.plan,
          maxDepartments: plan?.maxDepartments || current.maxDepartments,
          maxAgents: plan?.maxAgents || current.maxAgents,
          maxQueues: plan?.maxQueues || current.maxQueues,
          maxTickets: plan?.maxTicketsPerMonth || current.maxTickets,
          maxTicketsPerMonth: plan?.maxTicketsPerMonth || current.maxTicketsPerMonth,
          maxMessagesPerMonth: plan?.maxMessagesPerMonth || current.maxMessagesPerMonth,
        }

        set((s) => ({
          tenants: s.tenants.map((x) => (x.id === tenantId ? updated : x)),
        }))
        syncTenantToUserStore(updated)

        get().logAudit(
          'Platform Super Admin',
          'SUPER_ADMIN',
          `Updated organization details for ${updated.name}`,
          updated.name
        )
        useToastStore.getState().addToast({
          title: 'Organization updated',
          message: `${updated.name} details saved.`,
          type: 'success',
        })
        return { ok: true, tenant: updated }
      },

      toggleTenantStatus: (tenantId) => {
        const t = get().tenants.find((x) => x.id === tenantId)
        if (!t) return
        const isSuspending = t.status !== 'suspended'
        const nextStatus = isSuspending ? 'suspended' : t.statusBeforeSuspend || 'active'
        const updated = {
          ...t,
          status: nextStatus,
          statusBeforeSuspend: isSuspending ? t.status : undefined,
        }
        set((s) => ({
          tenants: s.tenants.map((x) => (x.id === tenantId ? updated : x)),
        }))
        syncTenantToUserStore(updated)

        get().logAudit(
          'Platform Super Admin',
          'SUPER_ADMIN',
          `${nextStatus === 'suspended' ? 'Suspended' : 'Reactivated'} tenant ${t.name}`,
          t.name
        )
        useNotificationStore.getState().addNotification({
          companyId: 'platform',
          roleTarget: ['SUPER_ADMIN'],
          title: `Tenant ${nextStatus === 'suspended' ? 'Suspended' : 'Reactivated'}`,
          message: `${t.name} status changed to ${nextStatus}.`,
        })
        useToastStore.getState().addToast({
          title: nextStatus === 'suspended' ? 'Tenant suspended' : 'Tenant reactivated',
          message: `${t.name} is now ${nextStatus}.`,
          type: nextStatus === 'suspended' ? 'warning' : 'success',
        })
      },

      assignTenantPlan: (tenantId, planId) => {
        const t = get().tenants.find((x) => x.id === tenantId)
        const p = get().plans.find((x) => x.id === planId)
        if (!t || !p) return
        const updated = {
          ...t,
          planId,
          plan: p.name,
          maxDepartments: p.maxDepartments,
          maxAgents: p.maxAgents,
          maxQueues: p.maxQueues,
          maxTickets: p.maxTicketsPerMonth,
          maxTicketsPerMonth: p.maxTicketsPerMonth,
          maxMessagesPerMonth: p.maxMessagesPerMonth,
          status: t.status === 'trial' ? 'active' : t.status,
          subscriptionStartedAt: t.subscriptionStartedAt || new Date().toISOString(),
          renewalDate: new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10),
        }
        set((s) => ({
          tenants: s.tenants.map((x) => (x.id === tenantId ? updated : x)),
          subscriptionRequests: s.subscriptionRequests.map((r) =>
            r.tenantId === tenantId && r.status === 'pending'
              ? { ...r, status: 'approved', reviewedAt: new Date().toISOString() }
              : r
          ),
        }))
        syncTenantToUserStore(updated)
        get().logAudit(
          'Platform Super Admin',
          'SUPER_ADMIN',
          `Assigned plan ${p.name} (₹${p.monthlyPrice.toLocaleString('en-IN')}/mo) to ${t.name}`,
          t.name
        )
        useToastStore.getState().addToast({
          title: 'Plan updated',
          message: `${t.name} assigned to ${p.name}.`,
          type: 'success',
        })
      },

      addLead: (leadData) => {
        if (!leadData.businessName?.trim() || !leadData.contactPerson?.trim() || !leadData.email?.trim()) {
          return { ok: false, error: 'Business name, contact person, and email are required.' }
        }
        const lead = {
          id: nextUid('lead', leadSeq++),
          businessName: leadData.businessName.trim(),
          contactPerson: leadData.contactPerson.trim(),
          email: leadData.email.trim().toLowerCase(),
          phone: leadData.phone?.trim() || '',
          leadSource: leadData.leadSource || 'Website Demo',
          status: leadData.status || 'New',
          followUpDate: leadData.followUpDate || '',
          remarks: leadData.remarks?.trim() || '',
          convertedTenantId: null,
          createdAt: new Date().toISOString(),
        }
        set((s) => ({ leads: [lead, ...s.leads] }))
        get().logAudit('Platform Super Admin', 'SUPER_ADMIN', `Added SaaS lead ${lead.businessName}`, 'Leads Pipeline')
        useToastStore.getState().addToast({ title: 'Lead added', message: lead.businessName, type: 'success' })
        return { ok: true, lead }
      },

      updateLead: (leadId, patch) => {
        set((s) => ({
          leads: s.leads.map((l) => (l.id === leadId ? { ...l, ...patch } : l)),
        }))
        get().logAudit('Platform Super Admin', 'SUPER_ADMIN', `Updated lead ${patch.businessName || leadId}`, 'Leads Pipeline')
        useToastStore.getState().addToast({ title: 'Lead updated', message: 'Changes saved.', type: 'success' })
      },

      deleteLead: (leadId) => {
        const target = get().leads.find((l) => l.id === leadId)
        set((s) => ({ leads: s.leads.filter((l) => l.id !== leadId) }))
        if (target) {
          get().logAudit('Platform Super Admin', 'SUPER_ADMIN', `Deleted lead ${target.businessName}`, 'Leads Pipeline')
        }
        useToastStore.getState().addToast({ title: 'Lead removed', message: target?.businessName || 'Lead deleted', type: 'info' })
      },

      convertLeadToTenant: (leadId, { planId, industry } = {}) => {
        const lead = get().leads.find((l) => l.id === leadId)
        if (!lead) return { ok: false, error: 'Lead not found.' }
        if (lead.convertedTenantId) {
          return { ok: false, error: 'This lead has already been converted to a tenant.' }
        }
        const res = get().addTenant({
          name: lead.businessName,
          industry: industry || 'SaaS & Cloud Solutions',
          ownerName: lead.contactPerson,
          ownerEmail: lead.email,
          phone: lead.phone,
          planId: planId || 'plan-growth',
          status: 'trial',
        })
        if (!res.ok) return res

        set((s) => ({
          leads: s.leads.map((l) =>
            l.id === leadId
              ? { ...l, status: 'Converted', convertedTenantId: res.tenant.id }
              : l
          ),
        }))
        get().logAudit(
          'Platform Super Admin',
          'SUPER_ADMIN',
          `Converted qualified lead ${lead.businessName} to 14-day trial tenant`,
          res.tenant.name
        )
        return { ok: true, tenant: res.tenant }
      },

      addPlan: (planData) => {
        const newPlan = {
          id: nextUid('plan', planSeq++),
          name: planData.name.trim(),
          tagline: planData.tagline?.trim() || 'Custom plan tier',
          monthlyPrice: Number(planData.monthlyPrice) || 0,
          annualPrice: Number(planData.annualPrice) || (Number(planData.monthlyPrice) || 0) * 10,
          maxDepartments: Number(planData.maxDepartments) || 3,
          maxAgents: Number(planData.maxAgents) || 10,
          maxQueues: Number(planData.maxQueues) || 3,
          maxTicketsPerMonth: Number(planData.maxTicketsPerMonth) || 500,
          maxMessagesPerMonth: Number(planData.maxMessagesPerMonth) || 2000,
          mostPopular: false,
          enabledModules: planData.enabledModules || [...DEFAULT_TICKETING_MODULES.slice(0, 6)],
        }
        set((s) => ({ plans: [...s.plans, newPlan] }))
        get().logAudit('Platform Super Admin', 'SUPER_ADMIN', `Created plan tier ${newPlan.name}`, 'Subscription Plans')
        useToastStore.getState().addToast({ title: 'Plan tier created', message: newPlan.name, type: 'success' })
      },

      requestIntegrationAddon: ({ tenantId, integrationName, notes = '', requestedBy }) => {
        const tenant = get().tenants.find((t) => t.id === tenantId)
        if (!tenant || !integrationName?.trim()) return { ok: false, error: 'Invalid request.' }
        const existing = (get().integrationRequests || []).find(
          (r) => r.tenantId === tenantId && r.integrationName === integrationName && r.status === 'pending'
        )
        if (existing) return { ok: false, error: 'A pending request for this integration already exists.' }
        const req = {
          id: `IREQ-${Date.now().toString(36).toUpperCase()}`,
          tenantId,
          businessName: tenant.name,
          ownerName: requestedBy || tenant.ownerName,
          ownerEmail: tenant.ownerEmail,
          integrationName: integrationName.trim(),
          notes: notes.trim(),
          status: 'pending',
          createdAt: new Date().toISOString().slice(0, 10),
        }
        set((s) => ({ integrationRequests: [req, ...(s.integrationRequests || [])] }))
        get().logAudit(
          req.ownerName,
          'BUSINESS_OWNER',
          `Requested integration add-on: ${req.integrationName}`,
          tenant.name
        )
        useNotificationStore.getState().addNotification({
          companyId: 'platform',
          roleTarget: ['SUPER_ADMIN'],
          title: `Integration Add-on Request — ${tenant.name}`,
          message: `Requested ${req.integrationName}.`,
        })
        useToastStore.getState().addToast({
          title: 'Integration request submitted',
          message: `${req.integrationName} sent to Super Admin for approval.`,
          type: 'success',
        })
        return { ok: true, request: req }
      },

      resolveIntegrationRequest: (requestId, decision = 'approved', remarks = '') => {
        const list = get().integrationRequests || []
        const req = list.find((r) => r.id === requestId)
        if (!req) return { ok: false }
        set((s) => ({
          integrationRequests: (s.integrationRequests || []).map((r) =>
            r.id === requestId ? { ...r, status: decision, remarks } : r
          ),
          tenants:
            decision === 'approved'
              ? s.tenants.map((t) =>
                  t.id === req.tenantId
                    ? {
                        ...t,
                        approvedIntegrations: Array.from(
                          new Set([...(t.approvedIntegrations || []), req.integrationName])
                        ),
                      }
                    : t
                )
              : s.tenants,
        }))
        get().logAudit(
          'Platform Super Admin',
          'SUPER_ADMIN',
          `${decision === 'approved' ? 'Approved' : 'Rejected'} ${req.integrationName} add-on for ${req.businessName}`,
          req.id
        )
        useNotificationStore.getState().addNotification({
          companyId: req.tenantId,
          roleTarget: ['BUSINESS_OWNER'],
          title: `Integration Request ${decision === 'approved' ? 'Approved' : 'Rejected'}`,
          message: `${req.integrationName} was ${decision}.`,
        })
        useToastStore.getState().addToast({
          title: `Integration ${decision}`,
          message: `${req.integrationName} (${req.businessName})`,
          type: decision === 'approved' ? 'success' : 'info',
        })
        return { ok: true }
      },

      updatePlan: (planId, patch) => {
        set((s) => ({
          plans: s.plans.map((p) => (p.id === planId ? { ...p, ...patch } : p)),
        }))
        get().logAudit('Platform Super Admin', 'SUPER_ADMIN', 'Updated plan configuration & module access', planId)
        useToastStore.getState().addToast({ title: 'Plan saved', message: 'Access & limits updated.', type: 'success' })
      },

      togglePlanStatus: (planId) => {
        const plan = get().plans.find((p) => p.id === planId)
        if (!plan) return
        const nextStatus = plan.status === 'inactive' ? 'active' : 'inactive'
        set((s) => ({
          plans: s.plans.map((p) => (p.id === planId ? { ...p, status: nextStatus } : p)),
        }))
        get().logAudit('Platform Super Admin', 'SUPER_ADMIN', `${nextStatus === 'active' ? 'Activated' : 'Deactivated'} plan ${plan.name}`, 'Subscription Plans')
        useToastStore.getState().addToast({
          title: `Plan ${nextStatus}`,
          message: `${plan.name} is now ${nextStatus}.`,
          type: 'info',
        })
      },

      approveSubscriptionRequest: (reqId) => {
        const req = get().subscriptionRequests.find((r) => r.id === reqId)
        if (!req || req.status !== 'pending') return { ok: false, error: 'Request not found or already processed.' }
        get().assignTenantPlan(req.tenantId, req.requestedPlanId)
        set((s) => ({
          subscriptionRequests: s.subscriptionRequests.map((r) =>
            r.id === reqId ? { ...r, status: 'approved', reviewedAt: new Date().toISOString() } : r
          ),
        }))
        useNotificationStore.getState().addNotification({
          companyId: req.tenantId,
          roleTarget: ['BUSINESS_OWNER'],
          title: 'Subscription Request Approved',
          message: `Your ${req.requestedPlanName} (${req.cycle}) request has been approved.`,
        })
        return { ok: true }
      },

      rejectSubscriptionRequest: (reqId, reason) => {
        if (!reason?.trim()) return { ok: false, error: 'Rejection reason is required.' }
        const req = get().subscriptionRequests.find((r) => r.id === reqId)
        if (!req) return { ok: false, error: 'Request not found.' }
        set((s) => ({
          subscriptionRequests: s.subscriptionRequests.map((r) =>
            r.id === reqId
              ? { ...r, status: 'rejected', rejectionReason: reason.trim(), reviewedAt: new Date().toISOString() }
              : r
          ),
        }))
        get().logAudit('Platform Super Admin', 'SUPER_ADMIN', `Rejected subscription request ${reqId}: ${reason.trim()}`, 'Subscription Approvals')
        useNotificationStore.getState().addNotification({
          companyId: req.tenantId,
          roleTarget: ['BUSINESS_OWNER'],
          title: 'Subscription Request Rejected',
          message: `Reason: ${reason.trim()}`,
        })
        useToastStore.getState().addToast({ title: 'Request rejected', message: 'Business Owner notified.', type: 'warning' })
        return { ok: true }
      },

      approvePaymentVerification: (paymentId) => {
        const pv = get().paymentVerifications.find((p) => p.id === paymentId)
        if (!pv || pv.status !== 'pending') return { ok: false, error: 'Payment record not found or already reviewed.' }
        const nowIso = new Date().toISOString()
        const dueDate = new Date(Date.now() + (pv.cycle === 'Annual' ? 365 : 30) * 86400000).toISOString().slice(0, 10)
        const invoice = {
          id: nextUid('EVA-SAAS', invSeq++),
          tenantId: pv.tenantId,
          business: pv.businessName,
          plan: pv.planName,
          cycle: pv.cycle,
          amount: pv.amount,
          date: nowIso.slice(0, 10),
          dueDate,
          transactionRef: pv.transactionRef,
          status: 'Paid',
        }
        get().assignTenantPlan(pv.tenantId, pv.planId)
        set((s) => ({
          paymentVerifications: s.paymentVerifications.map((p) =>
            p.id === paymentId ? { ...p, status: 'approved', reviewedAt: nowIso } : p
          ),
          subscriptionRequests: s.subscriptionRequests.map((r) =>
            r.tenantId === pv.tenantId && r.status === 'pending'
              ? { ...r, paymentStatus: 'Verified', status: 'approved', reviewedAt: nowIso }
              : r
          ),
          invoices: [invoice, ...s.invoices],
        }))
        get().logAudit('Platform Super Admin', 'SUPER_ADMIN', `Verified payment ${pv.transactionRef} & generated invoice ${invoice.id}`, pv.businessName)
        useNotificationStore.getState().addNotification({
          companyId: pv.tenantId,
          roleTarget: ['BUSINESS_OWNER'],
          title: 'Payment Verified & Subscription Activated',
          message: `Payment ${pv.transactionRef} verified. Invoice ${invoice.id} issued.`,
        })
        useToastStore.getState().addToast({ title: 'Payment verified', message: `Invoice ${invoice.id} generated.`, type: 'success' })
        return { ok: true, invoice }
      },

      rejectPaymentVerification: (paymentId, reason) => {
        if (!reason?.trim()) return { ok: false, error: 'Rejection reason is required.' }
        const pv = get().paymentVerifications.find((p) => p.id === paymentId)
        if (!pv) return { ok: false, error: 'Payment record not found.' }
        set((s) => ({
          paymentVerifications: s.paymentVerifications.map((p) =>
            p.id === paymentId
              ? { ...p, status: 'rejected', rejectionReason: reason.trim(), reviewedAt: new Date().toISOString() }
              : p
          ),
        }))
        get().logAudit('Platform Super Admin', 'SUPER_ADMIN', `Rejected payment ${pv.transactionRef}: ${reason.trim()}`, pv.businessName)
        useNotificationStore.getState().addNotification({
          companyId: pv.tenantId,
          roleTarget: ['BUSINESS_OWNER'],
          title: 'Payment Verification Rejected',
          message: `Payment ${pv.transactionRef} was rejected: ${reason.trim()}`,
        })
        useToastStore.getState().addToast({ title: 'Payment rejected', message: 'History preserved and Business Owner notified.', type: 'warning' })
        return { ok: true }
      },

      addSupportEmployee: ({ name, email, phone, roleTitle, password = '', status = 'active' }) => {
        if (!name?.trim() || !email?.trim()) return { ok: false, error: 'Name and email are required.' }
        const cleanEmail = email.trim().toLowerCase()
        const dup = get().supportEmployees.find((e) => e.email.toLowerCase() === cleanEmail)
        if (dup) return { ok: false, error: 'An internal support employee with this email already exists.' }
        const userDup = useUserStore.getState().users.find((u) => u.email.toLowerCase() === cleanEmail)
        if (userDup) return { ok: false, error: 'A user account with this email already exists.' }

        const emp = {
          id: `emp-sup-${Date.now().toString(36)}`,
          name: name.trim(),
          email: cleanEmail,
          phone: phone?.trim() || '',
          roleTitle: roleTitle?.trim() || 'Platform Support Specialist',
          status,
          createdAt: new Date().toISOString(),
        }
        useUserStore.getState().createUser(
          {
            name: emp.name,
            email: emp.email,
            phone: emp.phone,
            password,
            status,
            role: 'PLATFORM_SUPPORT',
            companyId: 'platform',
          },
          { role: 'SUPER_ADMIN' }
        )
        set((s) => ({ supportEmployees: [emp, ...s.supportEmployees] }))
        get().logAudit('Platform Super Admin', 'SUPER_ADMIN', `Added ASKEVA platform support employee ${emp.name}`, 'Internal Support Team')
        useToastStore.getState().addToast({ title: 'Employee added', message: `${emp.name} can now log in as Platform Support.`, type: 'success' })
        return { ok: true, employee: emp }
      },

      updateSupportEmployee: (empId, patch) => {
        const target = get().supportEmployees.find((e) => e.id === empId)
        set((s) => ({
          supportEmployees: s.supportEmployees.map((e) => (e.id === empId ? { ...e, ...patch } : e)),
        }))
        if (target) {
          const userMatch = useUserStore.getState().users.find((u) => u.email.toLowerCase() === target.email.toLowerCase())
          if (userMatch) {
            useUserStore.getState().updateUser(userMatch.id, {
              ...(patch.name ? { name: patch.name } : {}),
              ...(patch.phone !== undefined ? { phone: patch.phone } : {}),
            })
          }
        }
        get().logAudit('Platform Super Admin', 'SUPER_ADMIN', `Updated internal support employee ${patch.name || empId}`, 'Internal Support Team')
        useToastStore.getState().addToast({ title: 'Employee updated', message: 'Changes saved.', type: 'success' })
      },

      toggleSupportEmployeeStatus: (empId) => {
        const emp = get().supportEmployees.find((e) => e.id === empId)
        if (!emp) return
        const nextStatus = emp.status === 'active' ? 'inactive' : 'active'
        set((s) => ({
          supportEmployees: s.supportEmployees.map((e) => (e.id === empId ? { ...e, status: nextStatus } : e)),
        }))
        const userMatch = useUserStore.getState().users.find((u) => u.email.toLowerCase() === emp.email.toLowerCase())
        if (userMatch) {
          useUserStore.getState().updateUser(userMatch.id, { status: nextStatus })
        }
        get().logAudit('Platform Super Admin', 'SUPER_ADMIN', `${nextStatus === 'active' ? 'Activated' : 'Deactivated'} internal support employee ${emp.name}`, 'Internal Support Team')
        useToastStore.getState().addToast({ title: `Employee ${nextStatus}`, message: emp.name, type: 'info' })
      },

      assignSupportEmployee: (ticketId, employeeId) => {
        const emp = get().supportEmployees.find((e) => e.id === employeeId)
        const tk = get().supportTickets.find((x) => x.id === ticketId)
        if (!emp || !tk) return
        set((s) => ({
          supportTickets: s.supportTickets.map((x) =>
            x.id === ticketId
              ? { ...x, assignedEmployeeId: emp.id, assignedEmployee: emp.name, status: x.status === 'Open' ? 'In Progress' : x.status }
              : x
          ),
        }))
        get().logAudit('Platform Super Admin', 'SUPER_ADMIN', `Assigned platform support ticket ${ticketId} to ${emp.name}`, tk.business)
        useToastStore.getState().addToast({ title: 'Ticket assigned', message: `${ticketId} -> ${emp.name}`, type: 'success' })
      },

      updateSupportTicketStatus: (ticketId, status) => {
        const tk = get().supportTickets.find((x) => x.id === ticketId)
        if (!tk) return
        set((s) => ({
          supportTickets: s.supportTickets.map((x) => (x.id === ticketId ? { ...x, status } : x)),
        }))
        get().logAudit('Platform Super Admin', 'SUPER_ADMIN', `Updated platform support ticket ${ticketId} to ${status}`, tk.business)
        useNotificationStore.getState().addNotification({
          companyId: tk.tenantId,
          roleTarget: ['BUSINESS_OWNER'],
          title: `ASKEVA Support ${ticketId} Updated`,
          message: `Status changed to ${status}.`,
        })
      },

      addSupportTicketReply: (ticketId, body, sender = 'Aarav Mehta (ASKEVA Support)', isInternal = false) => {
        if (!body?.trim()) return
        const tk = get().supportTickets.find((x) => x.id === ticketId)
        if (!tk) return
        const msg = {
          id: `supmsg-${Date.now().toString(36)}`,
          sender,
          body: body.trim(),
          isInternal,
          createdAt: nowTimestamp(),
        }
        set((s) => ({
          supportTickets: s.supportTickets.map((x) =>
            x.id === ticketId ? { ...x, messages: [...(x.messages || []), msg] } : x
          ),
        }))
        if (!isInternal) {
          useNotificationStore.getState().addNotification({
            companyId: tk.tenantId,
            roleTarget: ['BUSINESS_OWNER'],
            title: `Reply on ASKEVA Support ${ticketId}`,
            message: body.trim().slice(0, 100),
          })
        }
      },

      updateSupportTicketPriority: (ticketId, priority) => {
        const tk = get().supportTickets.find((x) => x.id === ticketId)
        if (!tk) return
        set((s) => ({
          supportTickets: s.supportTickets.map((x) => (x.id === ticketId ? { ...x, priority } : x)),
        }))
        get().logAudit('Platform Support', 'PLATFORM_SUPPORT', `Updated ${ticketId} priority to ${priority}`, tk.business)
      },

      toggleSupportAccess: (ticketId) => {
        const tk = get().supportTickets.find((x) => x.id === ticketId)
        if (!tk) return
        const nextAccess = tk.supportAccess === 'approved' ? 'none' : 'approved'
        set((s) => ({
          supportTickets: s.supportTickets.map((x) =>
            x.id === ticketId ? { ...x, supportAccess: nextAccess } : x
          ),
        }))
        get().logAudit(
          'Platform Super Admin',
          'SUPER_ADMIN',
          `${nextAccess === 'approved' ? 'Approved' : 'Revoked'} audited support access for ${tk.business}`,
          tk.subject
        )
        useToastStore.getState().addToast({
          title: nextAccess === 'approved' ? 'Access approved' : 'Access revoked',
          message: tk.business,
          type: 'info',
        })
      },

      resolveSupportTicket: (ticketId) => {
        const tk = get().supportTickets.find((x) => x.id === ticketId)
        if (!tk) return
        set((s) => ({
          supportTickets: s.supportTickets.map((x) =>
            x.id === ticketId ? { ...x, status: 'Resolved' } : x
          ),
        }))
        get().logAudit('Platform Super Admin', 'SUPER_ADMIN', `Resolved support ticket ${ticketId}`, tk.business)
        useToastStore.getState().addToast({
          title: 'Ticket resolved',
          message: tk.subject,
          type: 'success',
        })
      },

      submitTrialFeedback: ({ tenantId, submittedBy, rating, feedback }) => {
        if (!feedback?.trim()) return { ok: false, error: 'Feedback text is required.' }
        const entry = {
          id: `tfb-${Date.now().toString(36)}`,
          tenantId,
          submittedBy,
          rating: Number(rating) || 5,
          feedback: feedback.trim(),
          createdAt: new Date().toISOString(),
        }
        set((s) => ({ trialFeedbacks: [entry, ...(s.trialFeedbacks || [])] }))
        get().logAudit(submittedBy, 'BUSINESS_OWNER', 'Submitted 14-day trial feedback', tenantId)
        useToastStore.getState().addToast({ title: 'Trial feedback submitted', message: 'Thank you for your feedback.', type: 'success' })
        return { ok: true, entry }
      },

      submitPlanChangeRequest: ({ tenantId, requestedPlanId, cycle = 'Monthly', transactionRef, proofName, notes = '', submittedBy }) => {
        const tenant = get().tenants.find((t) => t.id === tenantId)
        const plan = get().plans.find((p) => p.id === requestedPlanId)
        if (!tenant || !plan) return { ok: false, error: 'Tenant or plan not found.' }
        if (!transactionRef?.trim()) return { ok: false, error: 'Transaction reference is required.' }

        const amount = cycle === 'Annual' ? plan.annualPrice : plan.monthlyPrice
        const nowIso = new Date().toISOString()

        const subReq = {
          id: `subreq-${Date.now().toString(36)}`,
          tenantId,
          requestType: tenant.status === 'trial' ? 'Trial Conversion' : 'Plan Upgrade / Change',
          currentPlanName: tenant.status === 'trial' ? `${tenant.plan} (14-Day Trial)` : tenant.plan,
          requestedPlanId: plan.id,
          requestedPlanName: plan.name,
          cycle,
          amount,
          paymentStatus: 'Pending Verification',
          status: 'pending',
          rejectionReason: '',
          submittedAt: nowIso,
          notes: notes.trim(),
        }

        const payVer = {
          id: `payver-${Date.now().toString(36)}`,
          tenantId,
          businessName: tenant.name,
          ownerName: submittedBy || tenant.ownerName,
          planId: plan.id,
          planName: plan.name,
          cycle,
          amount,
          transactionRef: transactionRef.trim(),
          proofName: proofName?.trim() || 'payment-proof.png',
          submittedAt: nowIso,
          status: 'pending',
          rejectionReason: '',
          reviewedAt: null,
        }

        set((s) => ({
          subscriptionRequests: [subReq, ...(s.subscriptionRequests || [])],
          paymentVerifications: [payVer, ...(s.paymentVerifications || [])],
        }))

        get().logAudit(submittedBy || tenant.ownerName, 'BUSINESS_OWNER', `Requested ${plan.name} (${cycle}) with payment ref ${transactionRef.trim()}`, tenant.name)
        useNotificationStore.getState().addNotification({
          companyId: 'platform',
          roleTarget: ['SUPER_ADMIN'],
          title: 'Plan Change & Payment Proof Submitted',
          message: `${tenant.name} requested ${plan.name} (${cycle}) — Ref: ${transactionRef.trim()}.`,
        })
        useToastStore.getState().addToast({
          title: 'Plan change request submitted',
          message: 'Awaiting Super Admin approval and payment verification.',
          type: 'success',
        })
        return { ok: true, subReq, payVer }
      },

      addSupportTicket: ({ tenantId = 'comp-abc', business, subject, description = '', category = 'Software Issue', requestedBy, priority = 'MEDIUM' }) => {
        const tk = {
          id: nextUid('SUP', ticketSeq++),
          tenantId,
          business,
          category,
          subject: subject.trim(),
          description: description.trim(),
          requestedBy,
          assignedEmployeeId: 'emp-sup-2',
          assignedEmployee: 'Nisha Kapoor',
          createdAt: nowTimestamp(),
          priority,
          supportAccess: 'none',
          status: 'Open',
          messages: [
            {
              id: `supmsg-${Date.now().toString(36)}`,
              sender: `${requestedBy} (Business Owner)`,
              body: description.trim() || subject.trim(),
              isInternal: false,
              createdAt: nowTimestamp(),
            },
          ],
        }
        set((s) => ({ supportTickets: [tk, ...s.supportTickets] }))
        get().logAudit(requestedBy, 'BUSINESS_OWNER', `Raised ASKEVA Platform Support ticket ${tk.id}`, business)
        useNotificationStore.getState().addNotification({
          companyId: 'platform',
          roleTarget: ['SUPER_ADMIN', 'PLATFORM_SUPPORT'],
          title: `New Platform Support Ticket ${tk.id}`,
          message: `${business}: ${tk.subject}`,
        })
        useToastStore.getState().addToast({
          title: `Support ticket ${tk.id} raised`,
          message: 'ASKEVA Platform Support has been notified.',
          type: 'success',
        })
        return tk
      },

      updateSettings: (patch) => {
        set((s) => ({ settings: { ...s.settings, ...patch } }))
        get().logAudit('Platform Super Admin', 'SUPER_ADMIN', 'Saved Global Platform Settings', 'Platform Settings')
        useToastStore.getState().addToast({
          title: 'Platform settings saved',
          message: 'Global defaults and feature rollouts updated.',
          type: 'success',
        })
      },

      addIndustry: (name) => {
        const clean = name?.trim()
        if (!clean) return
        if (get().industries.some((i) => i.toLowerCase() === clean.toLowerCase())) return
        set((s) => ({ industries: [...s.industries, clean] }))
        get().logAudit('Platform Super Admin', 'SUPER_ADMIN', `Added industry "${clean}" to catalog`, 'Industry Catalog')
        useToastStore.getState().addToast({ title: 'Industry added', message: clean, type: 'success' })
      },

      removeIndustry: (name) => {
        set((s) => ({ industries: s.industries.filter((i) => i !== name) }))
      },

      toggleIntegration: (integrationId) => {
        const list = get().integrations || DEFAULT_INTEGRATIONS
        const target = list.find((i) => i.id === integrationId)
        if (!target) return
        const nextEnabled = !target.enabled
        set({
          integrations: list.map((i) =>
            i.id === integrationId ? { ...i, enabled: nextEnabled } : i
          ),
        })
        get().logAudit(
          'Platform Super Admin',
          'SUPER_ADMIN',
          `${nextEnabled ? 'Enabled' : 'Disabled'} ${target.name} integration`,
          'Integrations'
        )
        useToastStore.getState().addToast({
          title: `${target.name} ${nextEnabled ? 'enabled' : 'disabled'}`,
          message: nextEnabled
            ? 'Integration is active for platform workflows.'
            : 'Integration has been paused.',
          type: 'info',
        })
      },

      updateIntegrationConfig: (integrationId, configPatch = {}) => {
        const list = get().integrations || DEFAULT_INTEGRATIONS
        const target = list.find((i) => i.id === integrationId)
        if (!target) return
        set({
          integrations: list.map((i) =>
            i.id === integrationId
              ? {
                  ...i,
                  configured: true,
                  enabled: true,
                  config: { ...(i.config || {}), ...configPatch },
                  updatedAt: nowTimestamp(),
                }
              : i
          ),
        })
        get().logAudit(
          'Platform Super Admin',
          'SUPER_ADMIN',
          `Configured ${target.name} integration`,
          'Integrations'
        )
        useToastStore.getState().addToast({
          title: `${target.name} saved`,
          message: 'Integration credentials and settings updated.',
          type: 'success',
        })
      },

      deleteTenant: (tenantId) => {
        const target = get().tenants.find((t) => t.id === tenantId)
        if (!target) return { ok: false, error: 'Organization not found.' }
        set((s) => ({
          tenants: s.tenants.filter((t) => t.id !== tenantId),
          invoices: s.invoices.filter((i) => i.tenantId !== tenantId),
          subscriptionRequests: s.subscriptionRequests.filter((r) => r.tenantId !== tenantId),
          paymentVerifications: s.paymentVerifications.filter((p) => p.tenantId !== tenantId),
          trialFeedbacks: s.trialFeedbacks.filter((f) => f.tenantId !== tenantId),
          supportTickets: s.supportTickets.filter((tk) => tk.tenantId !== tenantId),
        }))
        useUserStore.setState((uState) => ({
          companies: uState.companies.filter((c) => c.id !== tenantId),
          users: uState.users.filter((u) => u.companyId !== tenantId),
          accounts: uState.accounts.filter((a) => a.companyId !== tenantId),
        }))
        get().logAudit(
          'Platform Super Admin',
          'SUPER_ADMIN',
          `Deleted organization ${target.name}`,
          `Tenant ${tenantId}`
        )
        useToastStore.getState().addToast({
          title: 'Organization deleted',
          message: `${target.name} and its associated records were removed.`,
          type: 'info',
        })
        return { ok: true }
      },

      resetDemoData: () => {
        set({
          plans: SEED_PLANS.map((p) => ({ status: 'active', ...p })),
          tenants: SEED_TENANTS,
          invoices: SEED_INVOICES,
          leads: SEED_PLATFORM_LEADS,
          subscriptionRequests: SEED_SUBSCRIPTION_REQUESTS,
          paymentVerifications: SEED_PAYMENT_VERIFICATIONS,
          trialFeedbacks: SEED_TRIAL_FEEDBACK,
          supportEmployees: SEED_SUPPORT_EMPLOYEES,
          supportTickets: SEED_SUPPORT_TICKETS,
          auditLogs: SEED_PLATFORM_AUDIT,
          mrrSeries: SEED_MRR_SERIES,
          industries: SEED_DEPARTMENTS,
          settings: DEFAULT_PLATFORM_SETTINGS,
          moduleUsage: {},
        })
        useToastStore.getState().addToast({
          title: 'Demo data reset',
          message: 'AskEva Ticketing Cloud restored to default seed data.',
          type: 'info',
        })
      },
    }),
    {
      name: STORAGE_KEYS.TENANTS,
      version: 5,
      migrate: (persisted, version) => {
        if (version < 5 || !Array.isArray(persisted?.tenants)) {
          return {
            plans: SEED_PLANS.map((p) => ({ status: 'active', ...p })),
            tenants: SEED_TENANTS,
            invoices: SEED_INVOICES,
            leads: SEED_PLATFORM_LEADS,
            subscriptionRequests: SEED_SUBSCRIPTION_REQUESTS,
            paymentVerifications: SEED_PAYMENT_VERIFICATIONS,
            trialFeedbacks: SEED_TRIAL_FEEDBACK,
            supportEmployees: SEED_SUPPORT_EMPLOYEES,
            supportTickets: SEED_SUPPORT_TICKETS,
            auditLogs: SEED_PLATFORM_AUDIT,
            mrrSeries: SEED_MRR_SERIES,
            industries: SEED_DEPARTMENTS,
            settings: DEFAULT_PLATFORM_SETTINGS,
            moduleUsage: {},
          }
        }
        return persisted
      },
      storage: getSafeStorage('local'),
    }
  )
)

registerCrossTabSync(STORAGE_KEYS.TENANTS, usePlatformStore)
