import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import {
  SEED_ACTIVITY_LOG,
  SEED_APPROVALS,
  SEED_CANNED_REPLIES,
  SEED_MESSAGES,
  SEED_TICKETS,
} from '@/data/mockData'
import { canTransition, getTransitionError, STATUS_LABELS, ticketService } from '@/services/ticketService'
import { useFinanceStore } from '@/store/financeStore'
import { useNotificationStore } from '@/store/notificationStore'
import { getSafeStorage, nextUid, registerCrossTabSync } from '@/store/persistStorage'
import { useToastStore } from '@/store/toastStore'
import { useUserStore } from '@/store/userStore'
import { computeSlaDeadline, getSlaStatus } from '@/utils/sla'

let msgSeq = 500
let actSeq = 500
let aprSeq = 50
let crSeq = 50
const TICKET_STORAGE_KEY = 'askeva-tickets'

export const useTicketStore = create(
  persist(
    (set, get) => ({
  tickets: SEED_TICKETS,
  messages: SEED_MESSAGES,
  activityLog: SEED_ACTIVITY_LOG,
  approvals: SEED_APPROVALS,
  cannedReplies: SEED_CANNED_REPLIES,
  starredIds: ['#ASK-101', '#ASK-102'],
  spamIds: [],
  nextTicketNum: 131,
  nextJiraNum: 45,

  createTicket: ({
    title,
    description,
    category = 'Bug',
    requestedPriority = 'medium',
    source = 'web',
    customerId,
    companyId,
    createdBy,
    attachments = [],
    tags = [],
  }) => {
    const users = useUserStore.getState().users
    const state = get()
    const id = `#ASK-${state.nextTicketNum}`
    const nowIso = new Date().toISOString()
    const priority = requestedPriority
    const routing = ticketService.routeTicket({
      priority,
      companyId,
      users,
      tickets: state.tickets,
      autoAssignLowMedium: false,
    })

    const newTicket = {
      id,
      companyId,
      title: title.trim(),
      description: description.trim(),
      category,
      requestedPriority,
      priority,
      status: routing.status,
      source,
      customerId,
      createdBy,
      assigneeId: routing.assigneeId,
      createdAt: nowIso,
      updatedAt: nowIso,
      slaDeadline: computeSlaDeadline(priority, nowIso),
      attachments,
      tags,
      jiraKey: null,
      rating: null,
      feedbackComment: '',
      slaRiskNotified: false,
    }

    const ackMsg = {
      id: nextUid('msg', msgSeq++),
      ticketId: id,
      companyId,
      senderId: 'system',
      type: 'system',
      body: `Ticket ${id} created. Acknowledgement sent — our support team will respond per ${priority.toUpperCase()} SLA.`,
      createdAt: nowIso,
    }

    const actEntry = {
      id: nextUid('act', actSeq++),
      ticketId: id,
      companyId,
      actorId: createdBy,
      action: 'created',
      from: null,
      to: routing.status,
      reason: `${routing.note} (Source: ${source})`,
      createdAt: nowIso,
    }

    set((s) => ({
      tickets: [newTicket, ...s.tickets],
      messages: [...s.messages, ackMsg],
      activityLog: [actEntry, ...s.activityLog],
      nextTicketNum: s.nextTicketNum + 1,
    }))

    useNotificationStore.getState().addNotification({
      companyId,
      roleTarget: ['admin', 'manager', 'tl'],
      ticketId: id,
      title: `New ${priority.toUpperCase()} ticket ${id}`,
      message: newTicket.title,
    })

    useToastStore.getState().addToast({
      title: `Ticket ${id} created`,
      message: 'Acknowledgement sent automatically.',
      type: 'success',
    })

    return newTicket
  },

  assignTicket: (ticketId, assigneeId, actor) => {
    const ticket = get().tickets.find((t) => t.id === ticketId)
    if (!ticket) return { ok: false, error: 'Ticket not found.' }
    const users = useUserStore.getState().users
    const assignee = users.find((u) => u.id === assigneeId)
    if (!assignee) return { ok: false, error: 'Assignee not found.' }

    const nowIso = new Date().toISOString()
    const nextStatus = ticket.status === 'new' ? 'assigned' : ticket.status

    set((s) => ({
      tickets: s.tickets.map((t) =>
        t.id === ticketId
          ? { ...t, assigneeId, status: nextStatus, updatedAt: nowIso }
          : t
      ),
      messages: [
        ...s.messages,
        {
          id: nextUid('msg', msgSeq++),
          ticketId,
          companyId: ticket.companyId,
          senderId: 'system',
          type: 'system',
          body: `Ticket ${ticketId} assigned to ${assignee.name}.`,
          createdAt: nowIso,
        },
      ],
      activityLog: [
        {
          id: nextUid('act', actSeq++),
          ticketId,
          companyId: ticket.companyId,
          actorId: actor?.id || 'system',
          action: 'assigned',
          from: ticket.status,
          to: nextStatus,
          reason: `Assigned to ${assignee.name}`,
          createdAt: nowIso,
        },
        ...s.activityLog,
      ],
    }))

    useNotificationStore.getState().addNotification({
      companyId: ticket.companyId,
      roleTarget: [assignee.role],
      userId: assignee.id,
      ticketId,
      title: `Ticket ${ticketId} assigned to you`,
      message: ticket.title,
    })

    useToastStore.getState().addToast({
      title: 'Ticket assigned',
      message: `${ticketId} assigned to ${assignee.name}.`,
      type: 'success',
    })

    return { ok: true }
  },

  autoAssignSelected: (ticketIds, companyId, actor) => {
    const users = useUserStore.getState().users
    let workingTickets = [...get().tickets]
    let assignedCount = 0
    let skippedHighCount = 0

    ticketIds.forEach((id) => {
      const ticket = workingTickets.find((t) => t.id === id && t.companyId === companyId)
      if (!ticket || ticket.status !== 'new') return
      if (ticket.priority === 'high') {
        skippedHighCount++
        return
      }
      const loads = ticketService.getAgentLoads(users, workingTickets, companyId)
      if (loads.length === 0) return
      const chosen = loads[0].agent
      get().assignTicket(id, chosen.id, actor)
      workingTickets = get().tickets
      assignedCount++
    })

    useToastStore.getState().addToast({
      title: 'Auto-assign complete',
      message:
        skippedHighCount > 0
          ? `Assigned ${assignedCount} ticket(s). Kept ${skippedHighCount} High priority ticket(s) in Manager/TL pool.`
          : `Assigned ${assignedCount} ticket(s) balanced by lowest workload.`,
      type: assignedCount > 0 ? 'success' : 'info',
    })

    return { assignedCount, skippedHighCount }
  },

  moveTicket: (ticketId, toStatus, actor, reason = '') => {
    const ticket = get().tickets.find((t) => t.id === ticketId)
    if (!ticket) return { ok: false, error: 'Ticket not found.' }
    if (!actor) return { ok: false, error: 'Authentication required.' }

    if (!canTransition(actor.role, ticket.status, toStatus)) {
      const error = getTransitionError(actor.role, ticket.status, toStatus)
      useToastStore.getState().addToast({
        title: 'Transition blocked',
        message: error,
        type: 'error',
      })
      return { ok: false, error }
    }

    const nowIso = new Date().toISOString()
    const extraMessages = []

    if (toStatus === 'in_progress') {
      extraMessages.push({
        id: nextUid('msg', msgSeq++),
        ticketId,
        companyId: ticket.companyId,
        senderId: actor.id,
        type: 'public',
        body: `Your ticket ${ticketId} is now in progress`,
        createdAt: nowIso,
      })
    } else if (toStatus === 'resolved') {
      extraMessages.push({
        id: nextUid('msg', msgSeq++),
        ticketId,
        companyId: ticket.companyId,
        senderId: 'system',
        type: 'system',
        body: `Ticket ${ticketId} resolved by ${actor.name}.`,
        createdAt: nowIso,
      })
    }

    set((s) => ({
      tickets: s.tickets.map((t) =>
        t.id === ticketId ? { ...t, status: toStatus, updatedAt: nowIso } : t
      ),
      messages: [...s.messages, ...extraMessages],
      activityLog: [
        {
          id: nextUid('act', actSeq++),
          ticketId,
          companyId: ticket.companyId,
          actorId: actor.id,
          action: toStatus === 'resolved' ? 'resolved' : 'status_change',
          from: ticket.status,
          to: toStatus,
          reason: reason || `Moved from ${STATUS_LABELS[ticket.status]} to ${STATUS_LABELS[toStatus]}`,
          createdAt: nowIso,
        },
        ...s.activityLog,
      ],
    }))

    if (toStatus === 'in_progress') {
      useToastStore.getState().addToast({
        title: 'Customer notified automatically',
        message: `Public update sent for ${ticketId}.`,
        type: 'success',
      })
      useNotificationStore.getState().addNotification({
        companyId: ticket.companyId,
        roleTarget: ['customer'],
        userId: ticket.customerId,
        ticketId,
        title: `${ticketId} is now in progress`,
        message: `${actor.name} started working on your ticket.`,
      })
    } else if (toStatus === 'resolved') {
      useToastStore.getState().addToast({
        title: 'Ticket resolved — customer notified',
        message: `${ticketId} marked as Resolved.`,
        type: 'success',
      })
      useNotificationStore.getState().addNotification({
        companyId: ticket.companyId,
        roleTarget: ['customer'],
        userId: ticket.customerId,
        ticketId,
        title: `Ticket ${ticketId} resolved`,
        message: 'Your ticket has been resolved. Share your feedback anytime.',
      })
    } else {
      useToastStore.getState().addToast({
        title: 'Status updated',
        message: `${ticketId} moved to ${STATUS_LABELS[toStatus]}.`,
        type: 'info',
      })
    }

    return { ok: true }
  },

  changePriority: (ticketId, newPriority, reason, actor) => {
    const ticket = get().tickets.find((t) => t.id === ticketId)
    if (!ticket) return { ok: false, error: 'Ticket not found.' }
    if (!['manager', 'tl'].includes(actor?.role)) {
      return { ok: false, error: 'Only Managers or Team Leads can change ticket priority.' }
    }

    const nowIso = new Date().toISOString()
    const oldPriority = ticket.priority
    const newDeadline = computeSlaDeadline(newPriority, nowIso)
    const users = useUserStore.getState().users
    const routing = ticketService.routeTicket({
      priority: newPriority,
      companyId: ticket.companyId,
      users,
      tickets: get().tickets,
      autoAssignLowMedium: ticket.status === 'new' && !ticket.assigneeId && newPriority !== 'high',
    })

    const reasonText = reason?.trim() || 'Priority reassessed during triage'

    set((s) => ({
      tickets: s.tickets.map((t) =>
        t.id === ticketId
          ? {
              ...t,
              priority: newPriority,
              status: t.status === 'new' && !t.assigneeId && routing.assigneeId ? routing.status : t.status,
              assigneeId: t.assigneeId || routing.assigneeId || null,
              slaDeadline: newDeadline,
              slaRiskNotified: false,
              updatedAt: nowIso,
            }
          : t
      ),
      messages: [
        ...s.messages,
        {
          id: nextUid('msg', msgSeq++),
          ticketId,
          companyId: ticket.companyId,
          senderId: 'system',
          type: 'system',
          body: `${actor.name} updated priority from ${oldPriority.toUpperCase()} to ${newPriority.toUpperCase()}. SLA reset (${reasonText}). ${routing.note}`,
          createdAt: nowIso,
        },
      ],
      activityLog: [
        {
          id: nextUid('act', actSeq++),
          ticketId,
          companyId: ticket.companyId,
          actorId: actor.id,
          action: 'priority_change',
          from: oldPriority,
          to: newPriority,
          reason: `${reasonText} — ${routing.note}`,
          createdAt: nowIso,
        },
        ...s.activityLog,
      ],
    }))

    useNotificationStore.getState().addNotification({
      companyId: ticket.companyId,
      roleTarget: ['customer'],
      userId: ticket.customerId,
      ticketId,
      title: `Priority updated on ${ticketId}`,
      message: `Priority changed to ${newPriority.toUpperCase()} (${reasonText}).`,
    })

    useToastStore.getState().addToast({
      title: 'Priority updated & SLA reset',
      message: `${ticketId} set to ${newPriority.toUpperCase()}. Customer notified.`,
      type: 'success',
    })

    return { ok: true }
  },

  requestPriorityChangeNote: (ticketId, suggestedPriority, reason, actor) => {
    const ticket = get().tickets.find((t) => t.id === ticketId)
    if (!ticket) return
    const nowIso = new Date().toISOString()

    set((s) => ({
      messages: [
        ...s.messages,
        {
          id: nextUid('msg', msgSeq++),
          ticketId,
          companyId: ticket.companyId,
          senderId: actor.id,
          type: 'internal',
          body: `[Priority Change Request -> ${suggestedPriority.toUpperCase()}]: ${reason}`,
          createdAt: nowIso,
        },
      ],
      activityLog: [
        {
          id: nextUid('act', actSeq++),
          ticketId,
          companyId: ticket.companyId,
          actorId: actor.id,
          action: 'priority_request',
          from: ticket.priority,
          to: suggestedPriority,
          reason,
          createdAt: nowIso,
        },
        ...s.activityLog,
      ],
    }))

    useNotificationStore.getState().addNotification({
      companyId: ticket.companyId,
      roleTarget: ['tl', 'manager'],
      ticketId,
      title: `Priority change requested (${ticketId})`,
      message: `${actor.name} requested ${suggestedPriority.toUpperCase()}: ${reason}`,
    })

    useToastStore.getState().addToast({
      title: 'Request sent to Team Lead',
      message: `Internal note logged on ${ticketId}.`,
      type: 'success',
    })
  },

  addMessage: (ticketId, { body, type = 'public', senderId }) => {
    const ticket = get().tickets.find((t) => t.id === ticketId)
    if (!ticket || !body?.trim()) return null
    const nowIso = new Date().toISOString()
    const newMsg = {
      id: nextUid('msg', msgSeq++),
      ticketId,
      companyId: ticket.companyId,
      senderId,
      type,
      body: body.trim(),
      createdAt: nowIso,
    }
    set((s) => ({
      messages: [...s.messages, newMsg],
      tickets: s.tickets.map((t) => (t.id === ticketId ? { ...t, updatedAt: nowIso } : t)),
    }))

    if (type === 'public' && senderId !== 'system') {
      const sender = useUserStore.getState().users.find((u) => u.id === senderId)
      if (sender?.role === 'customer') {
        useNotificationStore.getState().addNotification({
          companyId: ticket.companyId,
          roleTarget: ticket.assigneeId ? ['agent', 'tl', 'manager'] : ['manager', 'tl'],
          userId: ticket.assigneeId || null,
          ticketId,
          title: `New customer reply on ${ticketId}`,
          message: `${sender.name}: ${body.trim().slice(0, 90)}`,
        })
      } else if (sender) {
        useNotificationStore.getState().addNotification({
          companyId: ticket.companyId,
          roleTarget: ['customer'],
          userId: ticket.customerId,
          ticketId,
          title: `Support replied on ${ticketId}`,
          message: `${sender.name}: ${body.trim().slice(0, 90)}`,
        })
      }
    }

    return newMsg
  },

  updateTags: (ticketId, tags) =>
    set((s) => ({
      tickets: s.tickets.map((t) => (t.id === ticketId ? { ...t, tags } : t)),
    })),

  requestApproval: (ticketId, { description, module, riskLevel = 'medium' }, actor) => {
    const ticket = get().tickets.find((t) => t.id === ticketId)
    if (!ticket) return { ok: false, error: 'Ticket not found.' }
    const nowIso = new Date().toISOString()

    const approval = {
      id: nextUid('apr', aprSeq++),
      ticketId,
      companyId: ticket.companyId,
      requestedBy: actor.id,
      description: description.trim(),
      module: module.trim(),
      riskLevel,
      status: 'pending',
      reviewedBy: null,
      reviewReason: '',
      createdAt: nowIso,
      reviewedAt: null,
    }

    set((s) => ({
      approvals: [approval, ...s.approvals],
      tickets: s.tickets.map((t) =>
        t.id === ticketId ? { ...t, status: 'approval', updatedAt: nowIso } : t
      ),
      messages: [
        ...s.messages,
        {
          id: nextUid('msg', msgSeq++),
          ticketId,
          companyId: ticket.companyId,
          senderId: actor.id,
          type: 'internal',
          body: `Code change approval requested for module "${module}" (Risk: ${riskLevel.toUpperCase()}): ${description}`,
          createdAt: nowIso,
        },
      ],
      activityLog: [
        {
          id: nextUid('act', actSeq++),
          ticketId,
          companyId: ticket.companyId,
          actorId: actor.id,
          action: 'approval_requested',
          from: ticket.status,
          to: 'approval',
          reason: `${module}: ${description}`,
          createdAt: nowIso,
        },
        ...s.activityLog,
      ],
    }))

    useNotificationStore.getState().addNotification({
      companyId: ticket.companyId,
      roleTarget: ['manager', 'tl'],
      ticketId,
      title: `Code approval requested (${ticketId})`,
      message: `${actor.name} submitted changes in ${module}.`,
    })

    useToastStore.getState().addToast({
      title: 'Approval requested',
      message: `${ticketId} moved to Code Approval.`,
      type: 'success',
    })

    return { ok: true, approval }
  },

  resolveApproval: (approvalId, { decision, reason = '' }, actor) => {
    const approval = get().approvals.find((a) => a.id === approvalId)
    if (!approval) return { ok: false, error: 'Approval item not found.' }
    if (decision === 'rejected' && !reason.trim()) {
      return { ok: false, error: 'Rejection reason is required.' }
    }

    const ticket = get().tickets.find((t) => t.id === approval.ticketId)
    const nowIso = new Date().toISOString()
    const jiraCfg = useFinanceStore.getState().getJiraSettings(approval.companyId)
    const autoPush = decision === 'approved' && jiraCfg?.autoPushApproved

    const nextStatus = decision === 'approved' ? 'jira_dev' : 'in_progress'
    const jiraKey = autoPush ? `${jiraCfg.projectKey || 'ASK-JRA'}-${get().nextJiraNum}` : ticket?.jiraKey || null

    set((s) => ({
      approvals: s.approvals.map((a) =>
        a.id === approvalId
          ? {
              ...a,
              status: decision,
              reviewedBy: actor.id,
              reviewReason: reason.trim(),
              reviewedAt: nowIso,
            }
          : a
      ),
      tickets: s.tickets.map((t) =>
        t.id === approval.ticketId
          ? { ...t, status: nextStatus, jiraKey, updatedAt: nowIso }
          : t
      ),
      nextJiraNum: autoPush ? s.nextJiraNum + 1 : s.nextJiraNum,
      messages: [
        ...s.messages,
        {
          id: nextUid('msg', msgSeq++),
          ticketId: approval.ticketId,
          companyId: approval.companyId,
          senderId: 'system',
          type: 'internal',
          body:
            decision === 'approved'
              ? `Code change approved by ${actor.name}.${autoPush ? ` Auto-pushed to Jira (${jiraKey}).` : ' Ready to push to Jira.'}`
              : `Code change rejected by ${actor.name}: ${reason.trim()}`,
          createdAt: nowIso,
        },
      ],
      activityLog: [
        {
          id: nextUid('act', actSeq++),
          ticketId: approval.ticketId,
          companyId: approval.companyId,
          actorId: actor.id,
          action: decision === 'approved' ? 'approval_approved' : 'approval_rejected',
          from: 'approval',
          to: nextStatus,
          reason:
            decision === 'approved'
              ? reason.trim() || `Approved code change in ${approval.module}`
              : reason.trim(),
          createdAt: nowIso,
        },
        ...s.activityLog,
      ],
    }))

    useNotificationStore.getState().addNotification({
      companyId: approval.companyId,
      roleTarget: ['agent'],
      userId: approval.requestedBy,
      ticketId: approval.ticketId,
      title:
        decision === 'approved'
          ? `Approval granted for ${approval.ticketId}`
          : `Approval rejected for ${approval.ticketId}`,
      message:
        decision === 'approved'
          ? `${actor.name} approved your code change request.`
          : `Rejected: ${reason.trim()}`,
    })

    useToastStore.getState().addToast({
      title: decision === 'approved' ? 'Code change approved' : 'Code change rejected',
      message:
        decision === 'approved'
          ? `${approval.ticketId} moved to Jira Dev.`
          : `${approval.ticketId} returned to In Progress.`,
      type: decision === 'approved' ? 'success' : 'info',
    })

    return { ok: true, jiraKey }
  },

  pushToJira: (ticketId, { summary } = {}, actor) => {
    const ticket = get().tickets.find((t) => t.id === ticketId)
    if (!ticket) return { ok: false, error: 'Ticket not found.' }
    const jiraCfg = useFinanceStore.getState().getJiraSettings(ticket.companyId)
    const prefix = jiraCfg?.projectKey || 'ASK-JRA'
    const jiraKey = ticket.jiraKey || `${prefix}-${get().nextJiraNum}`
    const nowIso = new Date().toISOString()

    set((s) => ({
      tickets: s.tickets.map((t) =>
        t.id === ticketId
          ? { ...t, jiraKey, status: 'jira_dev', updatedAt: nowIso }
          : t
      ),
      nextJiraNum: ticket.jiraKey ? s.nextJiraNum : s.nextJiraNum + 1,
      messages: [
        ...s.messages,
        {
          id: nextUid('msg', msgSeq++),
          ticketId,
          companyId: ticket.companyId,
          senderId: 'system',
          type: 'system',
          body: `Pushed to Jira as ${jiraKey}${summary ? ` — ${summary}` : ''}.`,
          createdAt: nowIso,
        },
      ],
      activityLog: [
        {
          id: nextUid('act', actSeq++),
          ticketId,
          companyId: ticket.companyId,
          actorId: actor?.id || 'system',
          action: 'jira_push',
          from: ticket.status,
          to: 'jira_dev',
          reason: `Linked Jira issue ${jiraKey}`,
          createdAt: nowIso,
        },
        ...s.activityLog,
      ],
    }))

    useToastStore.getState().addToast({
      title: `Pushed to Jira (${jiraKey})`,
      message: `${ticketId} is now tracked in Jira Dev.`,
      type: 'success',
    })

    return { ok: true, jiraKey }
  },

  reopenTicket: (ticketId, reason, actor) => {
    const ticket = get().tickets.find((t) => t.id === ticketId)
    if (!ticket) return { ok: false, error: 'Ticket not found.' }
    if (!reason?.trim()) return { ok: false, error: 'A reason is required to reopen a ticket.' }

    const nowIso = new Date().toISOString()
    const users = useUserStore.getState().users
    let assigneeId = ticket.assigneeId
    if (!assigneeId) {
      const loads = ticketService.getAgentLoads(users, get().tickets, ticket.companyId)
      assigneeId = loads[0]?.agent?.id || null
    }

    set((s) => ({
      tickets: s.tickets.map((t) =>
        t.id === ticketId
          ? {
              ...t,
              status: 'assigned',
              assigneeId,
              slaDeadline: computeSlaDeadline(t.priority, nowIso),
              slaRiskNotified: false,
              updatedAt: nowIso,
            }
          : t
      ),
      messages: [
        ...s.messages,
        {
          id: nextUid('msg', msgSeq++),
          ticketId,
          companyId: ticket.companyId,
          senderId: actor.id,
          type: 'public',
          body: `Ticket reopened by customer: ${reason.trim()}`,
          createdAt: nowIso,
        },
      ],
      activityLog: [
        {
          id: nextUid('act', actSeq++),
          ticketId,
          companyId: ticket.companyId,
          actorId: actor.id,
          action: 'reopened',
          from: ticket.status,
          to: 'assigned',
          reason: reason.trim(),
          createdAt: nowIso,
        },
        ...s.activityLog,
      ],
    }))

    useNotificationStore.getState().addNotification({
      companyId: ticket.companyId,
      roleTarget: ['manager', 'tl', 'agent'],
      userId: assigneeId || null,
      ticketId,
      title: `Ticket ${ticketId} reopened`,
      message: `${actor.name}: ${reason.trim()}`,
    })

    useToastStore.getState().addToast({
      title: `Ticket ${ticketId} reopened`,
      message: 'Reassigned to support team.',
      type: 'info',
    })

    return { ok: true }
  },

  submitFeedback: (ticketId, { rating, comment = '' }, actor) => {
    const ticket = get().tickets.find((t) => t.id === ticketId)
    if (!ticket) return
    const nowIso = new Date().toISOString()

    set((s) => ({
      tickets: s.tickets.map((t) =>
        t.id === ticketId
          ? { ...t, rating, feedbackComment: comment.trim(), updatedAt: nowIso }
          : t
      ),
      activityLog: [
        {
          id: nextUid('act', actSeq++),
          ticketId,
          companyId: ticket.companyId,
          actorId: actor.id,
          action: 'feedback',
          from: null,
          to: `${rating}/5`,
          reason: comment.trim() || `Rated ${rating} stars`,
          createdAt: nowIso,
        },
        ...s.activityLog,
      ],
    }))

    useToastStore.getState().addToast({
      title: 'Thank you for your feedback!',
      message: `Rated ${ticketId} ${rating} out of 5 stars.`,
      type: 'success',
    })
  },

  checkSlaRisks: (companyId) => {
    const tickets = get().tickets
    const atRisk = tickets.filter((t) => {
      if (companyId && t.companyId !== companyId) return false
      if (t.slaRiskNotified || ['resolved', 'closed'].includes(t.status)) return false
      const { riskLevel } = getSlaStatus(t)
      return riskLevel === 'critical' || riskLevel === 'breached'
    })

    if (atRisk.length === 0) return 0

    const nowIso = new Date().toISOString()
    const ids = new Set(atRisk.map((t) => t.id))

    set((s) => ({
      tickets: s.tickets.map((t) => (ids.has(t.id) ? { ...t, slaRiskNotified: true } : t)),
      activityLog: [
        ...atRisk.map((t) => ({
          id: nextUid('act', actSeq++),
          ticketId: t.id,
          companyId: t.companyId,
          actorId: 'system',
          action: 'sla_risk',
          from: t.status,
          to: t.status,
          reason: 'SLA at risk (<20% remaining)',
          createdAt: nowIso,
        })),
        ...s.activityLog,
      ],
    }))

    atRisk.forEach((t) => {
      useNotificationStore.getState().addNotification({
        companyId: t.companyId,
        roleTarget: ['manager', 'tl'],
        ticketId: t.id,
        title: `SLA at risk on ${t.id}`,
        message: `Less than 20% SLA remaining on "${t.title}".`,
      })
    })

    return atRisk.length
  },

  addCannedReply: ({ companyId, title, category, body }) => {
    const item = {
      id: nextUid('cr', crSeq++),
      companyId,
      title: title.trim(),
      category: category || 'General',
      body: body.trim(),
    }
    set((s) => ({ cannedReplies: [item, ...s.cannedReplies] }))
    useToastStore.getState().addToast({
      title: 'Canned reply saved',
      message: item.title,
      type: 'success',
    })
    return item
  },

  updateCannedReply: (id, updates) => {
    set((s) => ({
      cannedReplies: s.cannedReplies.map((c) => (c.id === id ? { ...c, ...updates } : c)),
    }))
    useToastStore.getState().addToast({
      title: 'Canned reply updated',
      type: 'success',
    })
  },

  toggleStar: (ticketId) =>
    set((s) => {
      const exists = s.starredIds.includes(ticketId)
      return {
        starredIds: exists
          ? s.starredIds.filter((id) => id !== ticketId)
          : [...s.starredIds, ticketId],
      }
    }),

  toggleSpam: (ticketId) =>
    set((s) => {
      const exists = s.spamIds.includes(ticketId)
      return {
        spamIds: exists
          ? s.spamIds.filter((id) => id !== ticketId)
          : [...s.spamIds, ticketId],
      }
    }),

  setBulkSpam: (ticketIds, isSpam) => {
    set((s) => {
      const setIds = new Set(ticketIds)
      if (isSpam) {
        return { spamIds: Array.from(new Set([...s.spamIds, ...ticketIds])) }
      }
      return { spamIds: s.spamIds.filter((id) => !setIds.has(id)) }
    })
    useToastStore.getState().addToast({
      title: isSpam ? 'Marked as spam' : 'Removed from spam',
      message: `${ticketIds.length} ticket(s) updated.`,
      type: 'info',
    })
  },
    }),
    {
      name: TICKET_STORAGE_KEY,
      storage: getSafeStorage('local'),
      partialize: (state) => ({
        tickets: state.tickets,
        messages: state.messages,
        activityLog: state.activityLog,
        approvals: state.approvals,
        cannedReplies: state.cannedReplies,
        starredIds: state.starredIds,
        spamIds: state.spamIds,
        nextTicketNum: state.nextTicketNum,
        nextJiraNum: state.nextJiraNum,
      }),
    }
  )
)

registerCrossTabSync(TICKET_STORAGE_KEY, useTicketStore)
