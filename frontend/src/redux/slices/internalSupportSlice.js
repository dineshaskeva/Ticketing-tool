import { createSlice } from '@reduxjs/toolkit'
import {
  getInternalStatuses,
  getSeedInternalAudit,
  getSeedInternalCustomers,
  getSeedInternalEscalations,
  getSeedInternalFollowups,
  getSeedInternalMessages,
  getSeedInternalNotifications,
  getSeedInternalProducts,
  getSeedInternalTickets,
} from '@/utils/entities/internalSupportUtils'
import { addToast } from '@/redux/slices/toastsSlice'
import { createUser, toggleStatus, updateUser } from '@/redux/slices/usersSlice'
import { nextUid, STORAGE_KEYS } from '@/utils/storage/storageService'

const INTERNAL_STATUSES = getInternalStatuses()
const SEED_INTERNAL_AUDIT = getSeedInternalAudit()
const SEED_INTERNAL_CUSTOMERS = getSeedInternalCustomers()
const SEED_INTERNAL_ESCALATIONS = getSeedInternalEscalations()
const SEED_INTERNAL_FOLLOWUPS = getSeedInternalFollowups()
const SEED_INTERNAL_MESSAGES = getSeedInternalMessages()
const SEED_INTERNAL_NOTIFICATIONS = getSeedInternalNotifications()
const SEED_INTERNAL_PRODUCTS = getSeedInternalProducts()
const SEED_INTERNAL_TICKETS = getSeedInternalTickets()

let seq = 200

const internalSupportSlice = createSlice({
  name: 'internalSupport',
  initialState: {
    products: SEED_INTERNAL_PRODUCTS,
    customers: SEED_INTERNAL_CUSTOMERS,
    tickets: SEED_INTERNAL_TICKETS,
    messages: SEED_INTERNAL_MESSAGES,
    escalations: SEED_INTERNAL_ESCALATIONS,
    notifications: SEED_INTERNAL_NOTIFICATIONS,
    auditEvents: SEED_INTERNAL_AUDIT,
    followUps: SEED_INTERNAL_FOLLOWUPS,
    nextNum: 106,
  },
  reducers: {
    internalSupportPatched: (state, action) => {
      Object.assign(state, action.payload)
    },
  },
})

export const { internalSupportPatched } = internalSupportSlice.actions

/** Merge changes into this slice. Accepts an object, or a function of the current slice state. */
export const patchInternalSupport = (update) => (dispatch, getState) => {
  dispatch(
    internalSupportPatched(typeof update === 'function' ? update(getState().internalSupport) : update)
  )
}

export const addAudit =
  ({ ticketId = null, actor, action, detail = '' }) =>
  (dispatch) => {
    const evt = {
      id: nextUid('iaud', seq++),
      ticketId,
      actorName: actor?.name || 'System',
      actorRole: actor?.role || 'SYSTEM',
      action,
      detail,
      createdAt: new Date().toISOString(),
    }
    dispatch(patchInternalSupport((s) => ({ auditEvents: [evt, ...s.auditEvents] })))
  }

export const addNotification =
  ({ roleTarget = [], userId = null, ticketId = null, title, message }) =>
  (dispatch) => {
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
    dispatch(patchInternalSupport((s) => ({ notifications: [n, ...s.notifications] })))
  }

export const markNotificationRead =
  (id) =>
  (dispatch) => {
  dispatch(patchInternalSupport((s) => ({
      notifications: s.notifications.map((n) => (n.id === id ? { ...n, read: true } : n)),
    })))
  }

export const markAllNotificationsRead =
  (user) =>
  (dispatch) => {
    if (!user) return
    dispatch(patchInternalSupport((s) => ({
      notifications: s.notifications.map((n) => {
        const match =
          (n.userId && n.userId === user.id) ||
          (!n.userId && n.roleTarget.includes(user.role))
        return match ? { ...n, read: true } : n
      }),
    })))
  }

export const addFollowUp =
  ({ ticketId, followUpDate, remarks }, actor) =>
  (dispatch) => {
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
    dispatch(patchInternalSupport((s) => ({
      followUps: [entry, ...(s.followUps || [])],
      tickets: s.tickets.map((t) =>
        t.id === ticketId ? { ...t, followUpDate, updatedAt: new Date().toISOString() } : t
      ),
    })))
    dispatch(addAudit({ ticketId, actor, action: `Logged follow-up for ${ticketId}`, detail: `${followUpDate}: ${remarks.trim()}` }))
    dispatch(addToast({ title: 'Follow-up logged', message: `${ticketId} (${followUpDate})`, type: 'success' }))
    return { ok: true, entry }
  }

export const createEmployee =
  ({ name, email, phone, role, team }, actor) =>
  (dispatch) => {
    if (!['INTERNAL_SUPPORT_MANAGER', 'INTERNAL_SUPPORT_L1', 'INTERNAL_SUPPORT_L2'].includes(role)) {
      return { ok: false, error: 'Invalid internal support role.' }
    }
    const res = dispatch(createUser(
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
    ))
    if (!res.ok) return res
    dispatch(updateUser(res.user.id, { team: team || 'ASKEVA Products Core' }))
    dispatch(addAudit({
      actor,
      action: `Created internal employee ${res.user.name} (${role})`,
      detail: team || '',
    }))
    return res
  }

export const updateEmployee =
  (userId, patch, actor) =>
  (dispatch) => {
    dispatch(updateUser(userId, patch))
    dispatch(addAudit({
      actor,
      action: `Updated internal employee ${patch.name || userId}`,
    }))
    dispatch(addToast({ title: 'Employee updated', message: 'Saved.', type: 'success' }))
  }

export const toggleEmployeeStatus =
  (userId, actor) =>
  (dispatch) => {
    const res = dispatch(toggleStatus(userId))
    if (res.ok) {
      dispatch(addAudit({
        actor,
        action: `Changed employee ${userId} status to ${res.status}`,
      }))
    }
    return res
  }

// --- Products / Websites ---
export const createProduct =
  ({ name, websiteUrl, description, assignedTeam, status = 'active' }, actor) =>
  (dispatch) => {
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
    dispatch(patchInternalSupport((s) => ({ products: [product, ...s.products] })))
    dispatch(addAudit({ actor, action: `Created product ${product.name}`, detail: product.websiteUrl }))
    dispatch(addToast({ title: 'Product added', message: product.name, type: 'success' }))
    return { ok: true, product }
  }

export const updateProduct =
  (productId, patch, actor) =>
  (dispatch) => {
    dispatch(patchInternalSupport((s) => ({
      products: s.products.map((p) => (p.id === productId ? { ...p, ...patch } : p)),
    })))
    dispatch(addAudit({ actor, action: `Updated product ${patch.name || productId}` }))
    dispatch(addToast({ title: 'Product updated', message: 'Saved.', type: 'success' }))
  }

export const toggleProductStatus =
  (productId, actor) =>
  (dispatch, getState) => {
    const target = getState().internalSupport.products.find((p) => p.id === productId)
    if (!target) return
    const nextStatus = target.status === 'active' ? 'inactive' : 'active'
    dispatch(patchInternalSupport((s) => ({
      products: s.products.map((p) => (p.id === productId ? { ...p, status: nextStatus } : p)),
    })))
    dispatch(addAudit({ actor, action: `Set product ${target.name} to ${nextStatus}` }))
  }

// --- Internal Customers ---
export const createCustomer =
  ({ name, email, phone, companyName, productId, status = 'active' }, actor) =>
  (dispatch, getState) => {
    if (!name?.trim() || !email?.trim()) {
      return { ok: false, error: 'Customer name and email are required.' }
    }
    const dup = getState().internalSupport.customers.find((c) => c.email.toLowerCase() === email.trim().toLowerCase())
    if (dup) return { ok: false, error: 'An internal customer with this email already exists.' }
    const customer = {
      id: nextUid('icus', seq++),
      name: name.trim(),
      email: email.trim().toLowerCase(),
      phone: phone?.trim() || '',
      companyName: companyName?.trim() || '',
      productId: productId || getState().internalSupport.products[0]?.id || '',
      status,
      createdAt: new Date().toISOString(),
    }
    dispatch(patchInternalSupport((s) => ({ customers: [customer, ...s.customers] })))
    dispatch(addAudit({ actor, action: `Added internal customer ${customer.name}`, detail: customer.companyName }))
    dispatch(addToast({ title: 'Customer created', message: customer.name, type: 'success' }))
    return { ok: true, customer }
  }

export const updateCustomer =
  (customerId, patch, actor) =>
  (dispatch) => {
    dispatch(patchInternalSupport((s) => ({
      customers: s.customers.map((c) => (c.id === customerId ? { ...c, ...patch } : c)),
    })))
    dispatch(addAudit({ actor, action: `Updated internal customer ${patch.name || customerId}` }))
    dispatch(addToast({ title: 'Customer updated', message: 'Saved.', type: 'success' }))
  }

// --- Internal Tickets ---
export const createTicket =
  (
    { customerId, productId, subject, description, category = 'Technical Bug', priority = 'Medium', source = 'Website', assigneeId = null, attachments = [] },
    actor
  ) =>
  (dispatch, getState) => {
    if (!customerId || !productId || !subject?.trim()) {
      return { ok: false, error: 'Customer, Product, and Subject are required.' }
    }
    const num = getState().internalSupport.nextNum
    const ticketId = `INT-${num}`
    const assignee = assigneeId ? getState().users.users.find((u) => u.id === assigneeId) : null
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
  
    dispatch(patchInternalSupport((s) => ({ tickets: [ticket, ...s.tickets], nextNum: num + 1 })))
    dispatch(addAudit({
      ticketId,
      actor,
      action: `Created internal ticket ${ticketId}`,
      detail: `${priority} · ${source}`,
    }))
    dispatch(addNotification({
      roleTarget: assignee ? [assignee.role] : ['INTERNAL_SUPPORT_MANAGER'],
      userId: assignee?.id || null,
      ticketId,
      title: `New Internal Ticket ${ticketId}`,
      message: ticket.subject,
    }))
    dispatch(addToast({ title: `Created ${ticketId}`, message: ticket.subject, type: 'success' }))
    return { ok: true, ticket }
  }

export const assignTicket =
  (ticketId, assigneeId, actor) =>
  (dispatch, getState) => {
    const assignee = getState().users.users.find((u) => u.id === assigneeId)
    if (!assignee) return { ok: false, error: 'Assignee not found.' }
    dispatch(patchInternalSupport((s) => ({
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
    })))
    dispatch(addAudit({
      ticketId,
      actor,
      action: `Assigned ${ticketId} to ${assignee.name} (${assignee.role})`,
    }))
    dispatch(addNotification({
      roleTarget: [assignee.role],
      userId: assignee.id,
      ticketId,
      title: `Ticket Assigned: ${ticketId}`,
      message: `Assigned to you by ${actor?.name || 'Manager'}.`,
    }))
    dispatch(addToast({ title: 'Ticket assigned', message: `${ticketId} -> ${assignee.name}`, type: 'success' }))
    return { ok: true }
  }

export const transitionTicket =
  (ticketId, nextStatus, actor, remarks = '') =>
  (dispatch, getState) => {
    if (!INTERNAL_STATUSES.includes(nextStatus)) return { ok: false, error: 'Invalid status.' }
    const tk = getState().internalSupport.tickets.find((t) => t.id === ticketId)
    if (!tk) return { ok: false, error: 'Ticket not found.' }
  
    dispatch(patchInternalSupport((s) => ({
      tickets: s.tickets.map((t) =>
        t.id === ticketId ? { ...t, status: nextStatus, updatedAt: new Date().toISOString() } : t
      ),
    })))
    dispatch(addAudit({
      ticketId,
      actor,
      action: `Moved ${ticketId} from ${tk.status} to ${nextStatus}`,
      detail: remarks,
    }))
    if (nextStatus === 'Resolved') {
      dispatch(addNotification({
        roleTarget: ['INTERNAL_SUPPORT_MANAGER'],
        ticketId,
        title: `${ticketId} Resolved`,
        message: `Resolved by ${actor?.name || 'Agent'}.`,
      }))
    }
    dispatch(addToast({ title: `${ticketId} -> ${nextStatus}`, message: 'Status updated.', type: 'success' }))
    return { ok: true }
  }

export const addMessage =
  (ticketId, { body, isInternal = false }, actor) =>
  (dispatch) => {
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
    dispatch(patchInternalSupport((s) => ({ messages: [...s.messages, msg] })))
    dispatch(addAudit({
      ticketId,
      actor,
      action: isInternal ? `Added internal note on ${ticketId}` : `Replied on ${ticketId}`,
    }))
  }

export const requestL2Escalation =
  (ticketId, { reason, diagnostics }, actor) =>
  (dispatch) => {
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
    dispatch(patchInternalSupport((s) => ({ escalations: [esc, ...s.escalations] })))
    dispatch(addAudit({
      ticketId,
      actor,
      action: `Requested L1->L2 escalation for ${ticketId}`,
      detail: reason.trim(),
    }))
    dispatch(addNotification({
      roleTarget: ['INTERNAL_SUPPORT_MANAGER'],
      ticketId,
      title: `L2 Escalation Request: ${ticketId}`,
      message: `${actor.name} requested L2 assistance.`,
    }))
    dispatch(addToast({ title: 'Escalation requested', message: `Sent to Internal Support Manager.`, type: 'success' }))
    return { ok: true, escalation: esc }
  }

export const approveL2Escalation =
  (escId, targetL2Id, actor, remarks = '') =>
  (dispatch, getState) => {
    const esc = getState().internalSupport.escalations.find((e) => e.id === escId)
    const l2 = getState().users.users.find((u) => u.id === targetL2Id)
    if (!esc || !l2) return { ok: false, error: 'Escalation or L2 agent not found.' }
    const nowIso = new Date().toISOString()
  
    dispatch(patchInternalSupport((s) => ({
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
    })))
    dispatch(addAudit({
      ticketId: esc.ticketId,
      actor,
      action: `Approved L2 escalation for ${esc.ticketId} -> ${l2.name}`,
      detail: remarks,
    }))
    dispatch(addNotification({
      roleTarget: ['INTERNAL_SUPPORT_L2'],
      userId: l2.id,
      ticketId: esc.ticketId,
      title: `Approved Escalation: ${esc.ticketId}`,
      message: `Escalated to you from ${esc.requestedByName}.`,
    }))
    dispatch(addToast({ title: 'Escalation approved', message: `${esc.ticketId} assigned to ${l2.name}.`, type: 'success' }))
    return { ok: true }
  }

export const rejectL2Escalation =
  (escId, actor, remarks) =>
  (dispatch, getState) => {
    if (!remarks?.trim()) return { ok: false, error: 'Rejection remarks are required.' }
    const esc = getState().internalSupport.escalations.find((e) => e.id === escId)
    if (!esc) return { ok: false, error: 'Escalation not found.' }
    const nowIso = new Date().toISOString()
    dispatch(patchInternalSupport((s) => ({
      escalations: s.escalations.map((e) =>
        e.id === escId
          ? { ...e, status: 'rejected', reviewedById: actor.id, reviewRemarks: remarks.trim(), reviewedAt: nowIso }
          : e
      ),
    })))
    dispatch(addAudit({
      ticketId: esc.ticketId,
      actor,
      action: `Rejected L2 escalation for ${esc.ticketId}`,
      detail: remarks.trim(),
    }))
    dispatch(addNotification({
      roleTarget: ['INTERNAL_SUPPORT_L1'],
      userId: esc.requestedById,
      ticketId: esc.ticketId,
      title: `Escalation Rejected: ${esc.ticketId}`,
      message: remarks.trim(),
    }))
    dispatch(addToast({ title: 'Escalation rejected', message: 'L1 agent notified.', type: 'warning' }))
    return { ok: true }
  }

export const returnFromL2ToL1 =
  (ticketId, targetL1Id, remarks, actor) =>
  (dispatch, getState) => {
    if (!remarks?.trim()) return { ok: false, error: 'Return remarks are required.' }
    const l1 = getState().users.users.find((u) => u.id === targetL1Id)
    if (!l1) return { ok: false, error: 'Target L1 agent not found.' }
    dispatch(patchInternalSupport((s) => ({
      tickets: s.tickets.map((t) =>
        t.id === ticketId
          ? { ...t, assigneeId: l1.id, assigneeRole: 'INTERNAL_SUPPORT_L1', status: 'To Do', updatedAt: new Date().toISOString() }
          : t
      ),
    })))
    dispatch(addMessage(ticketId, { body: `Returned from L2 (${actor.name}): ${remarks.trim()}`, isInternal: true }, actor))
    dispatch(addAudit({ ticketId, actor, action: `Returned ${ticketId} to L1 (${l1.name})`, detail: remarks.trim() }))
    dispatch(addNotification({
      roleTarget: ['INTERNAL_SUPPORT_L1'],
      userId: l1.id,
      ticketId,
      title: `Returned from L2: ${ticketId}`,
      message: remarks.trim(),
    }))
    dispatch(addToast({ title: 'Ticket returned to L1', message: l1.name, type: 'info' }))
    return { ok: true }
  }

export const internalSupportPersist = {
  key: 'internalSupport',
  storageKey: STORAGE_KEYS.INTERNAL_SUPPORT,
  version: 1,
  crossTab: true,
  hydrate: internalSupportPatched,
  migrate: (persisted) => persisted,
}

export default internalSupportSlice.reducer
