import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { getSafeStorage, nextUid, registerCrossTabSync, STORAGE_KEYS } from '@/utils/storage/persistStorage'
import { useToastStore } from '@/store/toastStore'
import { useUserStore } from '@/store/userStore'

let seq = 200
const hoursAgo = (h) => new Date(Date.now() - h * 3600000).toISOString()

export const INTERNAL_STATUSES = ['New', 'To Do', 'In Progress', 'On Hold', 'Resolved', 'Closed']
export const INTERNAL_PRIORITIES = ['Critical', 'High', 'Medium', 'Low']
export const INTERNAL_SOURCES = ['Website', 'Email', 'Phone', 'WhatsApp']
export const INTERNAL_CATEGORIES = ['Technical Bug', 'Account & Billing', 'Integration', 'Onboarding', 'Feature Query']

export const SEED_INTERNAL_PRODUCTS = [
  {
    id: 'prod-1',
    name: 'AskEva WhatsApp Marketing Suite',
    websiteUrl: 'https://askeva.io/whatsapp',
    description: 'Broadcast campaigns, template approvals, and automated chat flows.',
    assignedTeam: 'ASKEVA Web & WhatsApp',
    status: 'active',
    createdAt: hoursAgo(720),
  },
  {
    id: 'prod-2',
    name: 'AskEva Cloud API & Webhooks',
    websiteUrl: 'https://developers.askeva.io',
    description: 'Developer REST APIs, webhook delivery, and OAuth apps.',
    assignedTeam: 'ASKEVA Cloud & API',
    status: 'active',
    createdAt: hoursAgo(600),
  },
  {
    id: 'prod-3',
    name: 'AskEva CRM & Lead Hub',
    websiteUrl: 'https://crm.askeva.io',
    description: 'Lead capture forms, Meta Lead Ads sync, and pipeline automation.',
    assignedTeam: 'ASKEVA Product Enquiries',
    status: 'active',
    createdAt: hoursAgo(480),
  },
]

export const SEED_INTERNAL_CUSTOMERS = [
  {
    id: 'icus-1',
    name: 'Meenakshi Sundaram',
    email: 'meenakshi@freshmart.in',
    phone: '+91 98400 55101',
    companyName: 'FreshMart Retail',
    productId: 'prod-1',
    status: 'active',
    createdAt: hoursAgo(240),
  },
  {
    id: 'icus-2',
    name: 'Rohan Deshpande',
    email: 'rohan@paygrid.in',
    phone: '+91 98220 66202',
    companyName: 'PayGrid FinTech',
    productId: 'prod-2',
    status: 'active',
    createdAt: hoursAgo(120),
  },
  {
    id: 'icus-3',
    name: 'Kavita Krishnan',
    email: 'kavita@medpluscare.in',
    phone: '+91 98450 77303',
    companyName: 'MedPlus Care',
    productId: 'prod-3',
    status: 'active',
    createdAt: hoursAgo(96),
  },
  {
    id: 'icus-4',
    name: 'Arvind Swaminathan',
    email: 'arvind@eduspark.in',
    phone: '+91 98100 88404',
    companyName: 'EduSpark Academy',
    productId: 'prod-1',
    status: 'active',
    createdAt: hoursAgo(72),
  },
]

export const SEED_INTERNAL_TICKETS = []

export const SEED_INTERNAL_MESSAGES = []

export const SEED_INTERNAL_ESCALATIONS = []

export const SEED_INTERNAL_NOTIFICATIONS = [
  {
    id: 'inotif-1',
    roleTarget: ['INTERNAL_SUPPORT_MANAGER'],
    userId: null,
    ticketId: null,
    title: 'Internal Customer Onboarded',
    message: 'MedPlus Care (AskEva CRM & Lead Hub) added to Internal Support directory.',
    read: false,
    createdAt: hoursAgo(4),
  },
  {
    id: 'inotif-2',
    roleTarget: ['INTERNAL_SUPPORT_L1'],
    userId: 'usr-int-l1-1',
    ticketId: null,
    title: 'Scheduled Customer Follow-up',
    message: 'Follow-up scheduled with MedPlus Care regarding Meta Lead Ads onboarding.',
    read: false,
    createdAt: hoursAgo(7),
  },
  {
    id: 'inotif-3',
    roleTarget: ['INTERNAL_SUPPORT_L2'],
    userId: 'usr-int-l2-1',
    ticketId: null,
    title: 'Product Documentation Updated',
    message: 'AskEva Cloud API & Webhooks sandbox OAuth guide updated.',
    read: false,
    createdAt: hoursAgo(5),
  },
]

export const SEED_INTERNAL_AUDIT = [
  {
    id: 'iaud-1',
    ticketId: null,
    actorName: 'Suresh Menon',
    actorRole: 'INTERNAL_SUPPORT_MANAGER',
    action: 'Onboarded internal customer FreshMart Retail',
    detail: 'Linked to AskEva WhatsApp Marketing Suite',
    createdAt: hoursAgo(12),
  },
  {
    id: 'iaud-2',
    ticketId: null,
    actorName: 'Suresh Menon',
    actorRole: 'INTERNAL_SUPPORT_MANAGER',
    action: 'Configured product AskEva CRM & Lead Hub',
    detail: 'Assigned to ASKEVA Product Enquiries team',
    createdAt: hoursAgo(8),
  },
]

export const SEED_INTERNAL_FOLLOWUPS = [
  {
    id: 'ifup-1',
    customerId: 'icus-3',
    ticketId: null,
    followUpDate: new Date(Date.now() - 86400000).toISOString().slice(0, 10),
    remarks: 'Confirm Meta Lead Ads phone normalization setup with Kavita (MedPlus Care).',
    actorName: 'Divya Nair',
    createdAt: hoursAgo(24),
  },
  {
    id: 'ifup-2',
    customerId: 'icus-1',
    ticketId: null,
    followUpDate: new Date().toISOString().slice(0, 10),
    remarks: 'Walk FreshMart team through recurring broadcast scheduler.',
    actorName: 'Suresh Menon',
    createdAt: hoursAgo(2),
  },
  {
    id: 'ifup-3',
    customerId: 'icus-2',
    ticketId: null,
    followUpDate: new Date(Date.now() + 2 * 86400000).toISOString().slice(0, 10),
    remarks: 'Review sandbox webhook rotation checklist with PayGrid FinTech.',
    actorName: 'Raghav Bhat',
    createdAt: hoursAgo(1),
  },
]

export const useInternalSupportStore = create(
  persist(
    (set, get) => ({
      products: SEED_INTERNAL_PRODUCTS,
      customers: SEED_INTERNAL_CUSTOMERS,
      tickets: SEED_INTERNAL_TICKETS,
      messages: SEED_INTERNAL_MESSAGES,
      escalations: SEED_INTERNAL_ESCALATIONS,
      notifications: SEED_INTERNAL_NOTIFICATIONS,
      auditEvents: SEED_INTERNAL_AUDIT,
      followUps: SEED_INTERNAL_FOLLOWUPS,
      nextNum: 106,

      addAudit: ({ ticketId = null, actor, action, detail = '' }) => {
        const evt = {
          id: nextUid('iaud', seq++),
          ticketId,
          actorName: actor?.name || 'System',
          actorRole: actor?.role || 'SYSTEM',
          action,
          detail,
          createdAt: new Date().toISOString(),
        }
        set((s) => ({ auditEvents: [evt, ...s.auditEvents] }))
      },

      addNotification: ({ roleTarget = [], userId = null, ticketId = null, title, message }) => {
        const n = {
          id: nextUid('inotif', seq++),
          roleTarget,
          userId,
          ticketId,
          title,
          message,
          read: false,
          createdAt: new Date().toISOString(),
        }
        set((s) => ({ notifications: [n, ...s.notifications] }))
      },

      markNotificationRead: (id) =>
        set((s) => ({
          notifications: s.notifications.map((n) => (n.id === id ? { ...n, read: true } : n)),
        })),

      markAllNotificationsRead: (user) => {
        if (!user) return
        set((s) => ({
          notifications: s.notifications.map((n) => {
            const match =
              (n.userId && n.userId === user.id) ||
              (!n.userId && n.roleTarget.includes(user.role))
            return match ? { ...n, read: true } : n
          }),
        }))
      },

      addFollowUp: ({ ticketId, followUpDate, remarks }, actor) => {
        if (!ticketId || !followUpDate || !remarks?.trim()) {
          return { ok: false, error: 'Enquiry, follow-up date, and remarks are required.' }
        }
        const entry = {
          id: nextUid('ifup', seq++),
          ticketId,
          followUpDate,
          remarks: remarks.trim(),
          actorName: actor?.name || 'Internal Support',
          createdAt: new Date().toISOString(),
        }
        set((s) => ({
          followUps: [entry, ...(s.followUps || [])],
          tickets: s.tickets.map((t) =>
            t.id === ticketId ? { ...t, followUpDate, updatedAt: new Date().toISOString() } : t
          ),
        }))
        get().addAudit({ ticketId, actor, action: `Logged follow-up for ${ticketId}`, detail: `${followUpDate}: ${remarks.trim()}` })
        useToastStore.getState().addToast({ title: 'Follow-up logged', message: `${ticketId} (${followUpDate})`, type: 'success' })
        return { ok: true, entry }
      },
      createEmployee: ({ name, email, phone, role, team }, actor) => {
        if (!['INTERNAL_SUPPORT_MANAGER', 'INTERNAL_SUPPORT_L1', 'INTERNAL_SUPPORT_L2'].includes(role)) {
          return { ok: false, error: 'Invalid internal support role.' }
        }
        const res = useUserStore.getState().createUser(
          {
            name,
            email,
            phone,
            role,
            tier: role === 'INTERNAL_SUPPORT_L1' ? 'L1' : role === 'INTERNAL_SUPPORT_L2' ? 'L2' : null,
            companyId: 'internal',
            organization: team || 'ASKEVA Internal Support',
          },
          { role: 'SUPER_ADMIN' }
        )
        if (!res.ok) return res
        useUserStore.getState().updateUser(res.user.id, { team: team || 'ASKEVA Products Core' })
        get().addAudit({
          actor,
          action: `Created internal employee ${res.user.name} (${role})`,
          detail: team || '',
        })
        return res
      },

      updateEmployee: (userId, patch, actor) => {
        useUserStore.getState().updateUser(userId, patch)
        get().addAudit({
          actor,
          action: `Updated internal employee ${patch.name || userId}`,
        })
        useToastStore.getState().addToast({ title: 'Employee updated', message: 'Saved.', type: 'success' })
      },

      toggleEmployeeStatus: (userId, actor) => {
        const res = useUserStore.getState().toggleStatus(userId)
        if (res.ok) {
          get().addAudit({
            actor,
            action: `Changed employee ${userId} status to ${res.status}`,
          })
        }
        return res
      },

      // --- Products / Websites ---
      createProduct: ({ name, websiteUrl, description, assignedTeam, status = 'active' }, actor) => {
        if (!name?.trim() || !websiteUrl?.trim()) {
          return { ok: false, error: 'Product name and website URL are required.' }
        }
        const product = {
          id: nextUid('prod', seq++),
          name: name.trim(),
          websiteUrl: websiteUrl.trim(),
          description: description?.trim() || '',
          assignedTeam: assignedTeam?.trim() || 'ASKEVA Products Core',
          status,
          createdAt: new Date().toISOString(),
        }
        set((s) => ({ products: [product, ...s.products] }))
        get().addAudit({ actor, action: `Created product ${product.name}`, detail: product.websiteUrl })
        useToastStore.getState().addToast({ title: 'Product added', message: product.name, type: 'success' })
        return { ok: true, product }
      },

      updateProduct: (productId, patch, actor) => {
        set((s) => ({
          products: s.products.map((p) => (p.id === productId ? { ...p, ...patch } : p)),
        }))
        get().addAudit({ actor, action: `Updated product ${patch.name || productId}` })
        useToastStore.getState().addToast({ title: 'Product updated', message: 'Saved.', type: 'success' })
      },

      toggleProductStatus: (productId, actor) => {
        const target = get().products.find((p) => p.id === productId)
        if (!target) return
        const nextStatus = target.status === 'active' ? 'inactive' : 'active'
        set((s) => ({
          products: s.products.map((p) => (p.id === productId ? { ...p, status: nextStatus } : p)),
        }))
        get().addAudit({ actor, action: `Set product ${target.name} to ${nextStatus}` })
      },

      // --- Internal Customers ---
      createCustomer: ({ name, email, phone, companyName, productId, status = 'active' }, actor) => {
        if (!name?.trim() || !email?.trim()) {
          return { ok: false, error: 'Customer name and email are required.' }
        }
        const dup = get().customers.find((c) => c.email.toLowerCase() === email.trim().toLowerCase())
        if (dup) return { ok: false, error: 'An internal customer with this email already exists.' }
        const customer = {
          id: nextUid('icus', seq++),
          name: name.trim(),
          email: email.trim().toLowerCase(),
          phone: phone?.trim() || '',
          companyName: companyName?.trim() || '',
          productId: productId || get().products[0]?.id || '',
          status,
          createdAt: new Date().toISOString(),
        }
        set((s) => ({ customers: [customer, ...s.customers] }))
        get().addAudit({ actor, action: `Added internal customer ${customer.name}`, detail: customer.companyName })
        useToastStore.getState().addToast({ title: 'Customer created', message: customer.name, type: 'success' })
        return { ok: true, customer }
      },

      updateCustomer: (customerId, patch, actor) => {
        set((s) => ({
          customers: s.customers.map((c) => (c.id === customerId ? { ...c, ...patch } : c)),
        }))
        get().addAudit({ actor, action: `Updated internal customer ${patch.name || customerId}` })
        useToastStore.getState().addToast({ title: 'Customer updated', message: 'Saved.', type: 'success' })
      },

      // --- Internal Tickets ---
      createTicket: (
        { customerId, productId, subject, description, category = 'Technical Bug', priority = 'Medium', source = 'Website', assigneeId = null, attachments = [] },
        actor
      ) => {
        if (!customerId || !productId || !subject?.trim()) {
          return { ok: false, error: 'Customer, Product, and Subject are required.' }
        }
        const num = get().nextNum
        const ticketId = `INT-${num}`
        const assignee = assigneeId ? useUserStore.getState().users.find((u) => u.id === assigneeId) : null
        const nowIso = new Date().toISOString()

        const ticket = {
          id: ticketId,
          customerId,
          productId,
          subject: subject.trim(),
          description: description?.trim() || '',
          category,
          priority,
          source,
          status: assignee ? 'To Do' : 'New',
          assigneeId: assignee?.id || null,
          assigneeRole: assignee?.role || null,
          attachments,
          createdAt: nowIso,
          updatedAt: nowIso,
        }

        set((s) => ({ tickets: [ticket, ...s.tickets], nextNum: num + 1 }))
        get().addAudit({
          ticketId,
          actor,
          action: `Created internal ticket ${ticketId}`,
          detail: `${priority} · ${source}`,
        })
        get().addNotification({
          roleTarget: assignee ? [assignee.role] : ['INTERNAL_SUPPORT_MANAGER'],
          userId: assignee?.id || null,
          ticketId,
          title: `New Internal Ticket ${ticketId}`,
          message: ticket.subject,
        })
        useToastStore.getState().addToast({ title: `Created ${ticketId}`, message: ticket.subject, type: 'success' })
        return { ok: true, ticket }
      },

      assignTicket: (ticketId, assigneeId, actor) => {
        const assignee = useUserStore.getState().users.find((u) => u.id === assigneeId)
        if (!assignee) return { ok: false, error: 'Assignee not found.' }
        set((s) => ({
          tickets: s.tickets.map((t) =>
            t.id === ticketId
              ? {
                  ...t,
                  assigneeId: assignee.id,
                  assigneeRole: assignee.role,
                  status: t.status === 'New' ? 'To Do' : t.status,
                  updatedAt: new Date().toISOString(),
                }
              : t
          ),
        }))
        get().addAudit({
          ticketId,
          actor,
          action: `Assigned ${ticketId} to ${assignee.name} (${assignee.role})`,
        })
        get().addNotification({
          roleTarget: [assignee.role],
          userId: assignee.id,
          ticketId,
          title: `Ticket Assigned: ${ticketId}`,
          message: `Assigned to you by ${actor?.name || 'Manager'}.`,
        })
        useToastStore.getState().addToast({ title: 'Ticket assigned', message: `${ticketId} -> ${assignee.name}`, type: 'success' })
        return { ok: true }
      },

      transitionTicket: (ticketId, nextStatus, actor, remarks = '') => {
        if (!INTERNAL_STATUSES.includes(nextStatus)) return { ok: false, error: 'Invalid status.' }
        const tk = get().tickets.find((t) => t.id === ticketId)
        if (!tk) return { ok: false, error: 'Ticket not found.' }

        set((s) => ({
          tickets: s.tickets.map((t) =>
            t.id === ticketId ? { ...t, status: nextStatus, updatedAt: new Date().toISOString() } : t
          ),
        }))
        get().addAudit({
          ticketId,
          actor,
          action: `Moved ${ticketId} from ${tk.status} to ${nextStatus}`,
          detail: remarks,
        })
        if (nextStatus === 'Resolved') {
          get().addNotification({
            roleTarget: ['INTERNAL_SUPPORT_MANAGER'],
            ticketId,
            title: `${ticketId} Resolved`,
            message: `Resolved by ${actor?.name || 'Agent'}.`,
          })
        }
        useToastStore.getState().addToast({ title: `${ticketId} -> ${nextStatus}`, message: 'Status updated.', type: 'success' })
        return { ok: true }
      },

      addMessage: (ticketId, { body, isInternal = false }, actor) => {
        if (!body?.trim()) return
        const msg = {
          id: nextUid('imsg', seq++),
          ticketId,
          senderId: actor?.id || 'system',
          senderName: actor?.name || 'Support',
          senderRole: actor?.role || 'INTERNAL_SUPPORT_L1',
          isInternal,
          body: body.trim(),
          createdAt: new Date().toISOString(),
        }
        set((s) => ({ messages: [...s.messages, msg] }))
        get().addAudit({
          ticketId,
          actor,
          action: isInternal ? `Added internal note on ${ticketId}` : `Replied on ${ticketId}`,
        })
      },

      requestL2Escalation: (ticketId, { reason, diagnostics }, actor) => {
        if (!reason?.trim() || !diagnostics?.trim()) {
          return { ok: false, error: 'Reason and diagnostics are mandatory for L2 escalation.' }
        }
        const esc = {
          id: nextUid('iesc', seq++),
          ticketId,
          requestedById: actor.id,
          requestedByName: actor.name,
          reason: reason.trim(),
          diagnostics: diagnostics.trim(),
          status: 'pending',
          reviewedById: null,
          targetL2Id: null,
          reviewRemarks: '',
          createdAt: new Date().toISOString(),
          reviewedAt: null,
        }
        set((s) => ({ escalations: [esc, ...s.escalations] }))
        get().addAudit({
          ticketId,
          actor,
          action: `Requested L1->L2 escalation for ${ticketId}`,
          detail: reason.trim(),
        })
        get().addNotification({
          roleTarget: ['INTERNAL_SUPPORT_MANAGER'],
          ticketId,
          title: `L2 Escalation Request: ${ticketId}`,
          message: `${actor.name} requested L2 assistance.`,
        })
        useToastStore.getState().addToast({ title: 'Escalation requested', message: `Sent to Internal Support Manager.`, type: 'success' })
        return { ok: true, escalation: esc }
      },

      approveL2Escalation: (escId, targetL2Id, actor, remarks = '') => {
        const esc = get().escalations.find((e) => e.id === escId)
        const l2 = useUserStore.getState().users.find((u) => u.id === targetL2Id)
        if (!esc || !l2) return { ok: false, error: 'Escalation or L2 agent not found.' }
        const nowIso = new Date().toISOString()

        set((s) => ({
          escalations: s.escalations.map((e) =>
            e.id === escId
              ? { ...e, status: 'approved', reviewedById: actor.id, targetL2Id: l2.id, reviewRemarks: remarks, reviewedAt: nowIso }
              : e
          ),
          tickets: s.tickets.map((t) =>
            t.id === esc.ticketId
              ? { ...t, assigneeId: l2.id, assigneeRole: 'INTERNAL_SUPPORT_L2', status: 'In Progress', updatedAt: nowIso }
              : t
          ),
        }))
        get().addAudit({
          ticketId: esc.ticketId,
          actor,
          action: `Approved L2 escalation for ${esc.ticketId} -> ${l2.name}`,
          detail: remarks,
        })
        get().addNotification({
          roleTarget: ['INTERNAL_SUPPORT_L2'],
          userId: l2.id,
          ticketId: esc.ticketId,
          title: `Approved Escalation: ${esc.ticketId}`,
          message: `Escalated to you from ${esc.requestedByName}.`,
        })
        useToastStore.getState().addToast({ title: 'Escalation approved', message: `${esc.ticketId} assigned to ${l2.name}.`, type: 'success' })
        return { ok: true }
      },

      rejectL2Escalation: (escId, actor, remarks) => {
        if (!remarks?.trim()) return { ok: false, error: 'Rejection remarks are required.' }
        const esc = get().escalations.find((e) => e.id === escId)
        if (!esc) return { ok: false, error: 'Escalation not found.' }
        const nowIso = new Date().toISOString()
        set((s) => ({
          escalations: s.escalations.map((e) =>
            e.id === escId
              ? { ...e, status: 'rejected', reviewedById: actor.id, reviewRemarks: remarks.trim(), reviewedAt: nowIso }
              : e
          ),
        }))
        get().addAudit({
          ticketId: esc.ticketId,
          actor,
          action: `Rejected L2 escalation for ${esc.ticketId}`,
          detail: remarks.trim(),
        })
        get().addNotification({
          roleTarget: ['INTERNAL_SUPPORT_L1'],
          userId: esc.requestedById,
          ticketId: esc.ticketId,
          title: `Escalation Rejected: ${esc.ticketId}`,
          message: remarks.trim(),
        })
        useToastStore.getState().addToast({ title: 'Escalation rejected', message: 'L1 agent notified.', type: 'warning' })
        return { ok: true }
      },

      returnFromL2ToL1: (ticketId, targetL1Id, remarks, actor) => {
        if (!remarks?.trim()) return { ok: false, error: 'Return remarks are required.' }
        const l1 = useUserStore.getState().users.find((u) => u.id === targetL1Id)
        if (!l1) return { ok: false, error: 'Target L1 agent not found.' }
        set((s) => ({
          tickets: s.tickets.map((t) =>
            t.id === ticketId
              ? { ...t, assigneeId: l1.id, assigneeRole: 'INTERNAL_SUPPORT_L1', status: 'To Do', updatedAt: new Date().toISOString() }
              : t
          ),
        }))
        get().addMessage(ticketId, { body: `Returned from L2 (${actor.name}): ${remarks.trim()}`, isInternal: true }, actor)
        get().addAudit({ ticketId, actor, action: `Returned ${ticketId} to L1 (${l1.name})`, detail: remarks.trim() })
        get().addNotification({
          roleTarget: ['INTERNAL_SUPPORT_L1'],
          userId: l1.id,
          ticketId,
          title: `Returned from L2: ${ticketId}`,
          message: remarks.trim(),
        })
        useToastStore.getState().addToast({ title: 'Ticket returned to L1', message: l1.name, type: 'info' })
        return { ok: true }
      },
    }),
    {
      name: STORAGE_KEYS.INTERNAL_SUPPORT,
      version: 1,
      storage: getSafeStorage('local'),
      migrate: (persisted) => persisted,
    }
  )
)

registerCrossTabSync(STORAGE_KEYS.INTERNAL_SUPPORT, useInternalSupportStore)
