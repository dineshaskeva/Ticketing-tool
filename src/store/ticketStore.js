import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import {
  getSeedActivityLog,
  getSeedApprovals,
  getSeedMessages,
  getSeedTickets,
} from '@/utils/entities/ticketUtils'
import { getSeedCannedReplies } from '@/utils/entities/settingsUtils'

const SEED_ACTIVITY_LOG = getSeedActivityLog()
const SEED_APPROVALS = getSeedApprovals()
const SEED_CANNED_REPLIES = getSeedCannedReplies()
const SEED_MESSAGES = getSeedMessages()
const SEED_TICKETS = getSeedTickets()
import { checkQuota } from '@/services/entitlementService'
import { normalizeRole } from '@/utils/domain/permissions'
import {
  canTransition,
  getTransitionError,
  PRIORITY_TIER,
  renderTemplate,
  STATUS_LABELS,
  ticketService,
} from '@/services/ticketService'
import { useFinanceStore } from '@/store/financeStore'
import { useNotificationStore } from '@/store/notificationStore'
import { getSafeStorage, nextUid, registerCrossTabSync, STORAGE_KEYS } from '@/utils/storage/persistStorage'
import { useToastStore } from '@/store/toastStore'
import { useUserStore } from '@/store/userStore'
import { computeSlaDeadline, getSlaStatus } from '@/utils/domain/sla'

let msgSeq = 500
let actSeq = 500
let aprSeq = 50
let crSeq = 50
let timeSeq = 100
const TICKET_STORAGE_KEY = STORAGE_KEYS.TICKETS

const shiftSlaForPause = (ticket, nowIso) => {
  if (!ticket.pausedAt) return {}
  const pausedMs = Math.max(0, new Date(nowIso).getTime() - new Date(ticket.pausedAt).getTime())
  const shiftIso = (iso) =>
    iso ? new Date(new Date(iso).getTime() + pausedMs).toISOString() : iso
  return {
    pausedAt: null,
    slaDeadline: shiftIso(ticket.slaDeadline),
    slaResolutionDue: shiftIso(ticket.slaResolutionDue || ticket.slaDeadline),
    slaFirstResponseDue: shiftIso(ticket.slaFirstResponseDue),
  }
}

export const useTicketStore = create(
  persist(
    (set, get) => ({
      tickets: SEED_TICKETS,
      messages: SEED_MESSAGES,
      activityLog: SEED_ACTIVITY_LOG,
      approvals: SEED_APPROVALS,
      cannedReplies: SEED_CANNED_REPLIES,
      starredIds: [],
      spamIds: [],
      nextTicketNum: 410,
      nextJiraNum: 1,
      activeViewers: {},

      setViewingTicket: (ticketId, user) => {
        if (!ticketId || !user?.id) return
        set((s) => {
          const current = s.activeViewers[ticketId] || []
          const filtered = current.filter((v) => v.userId !== user.id)
          return {
            activeViewers: {
              ...s.activeViewers,
              [ticketId]: [
                ...filtered,
                {
                  userId: user.id,
                  name: user.name,
                  role: user.role,
                  tier: user.tier || null,
                  since: new Date().toISOString(),
                },
              ],
            },
          }
        })
      },

      clearViewingTicket: (ticketId, userId) => {
        if (!ticketId || !userId) return
        set((s) => {
          const current = s.activeViewers[ticketId] || []
          const next = current.filter((v) => v.userId !== userId)
          const updated = { ...s.activeViewers }
          if (next.length === 0) delete updated[ticketId]
          else updated[ticketId] = next
          return { activeViewers: updated }
        })
      },

      addAuditEntry: ({ companyId, actorId, actorName, action, detail = '', ticketId = null }) => {
        if (!companyId || !action) return
        const entry = {
          id: nextUid('act', actSeq++),
          companyId,
          ticketId,
          actorId: actorId || 'system',
          actorName: actorName || 'System',
          action,
          detail,
          createdAt: new Date().toISOString(),
        }
        set((s) => ({ activityLog: [entry, ...s.activityLog] }))
        return entry
      },

      createTicket: ({
        title,
        subject = '',
        department = '',
        subDepartment = '',
        description,
        category = 'Bug',
        classification = 'Questions',
        requestedPriority = 'medium',
        source = 'web',
        customerId = '',
        customerName = '',
        customerPhone = '',
        customerCompany = '',
        contactEmail = '',
        productName = '',
        language = 'English',
        dueDate = '',
        assigneeId = null,
        companyId,
        createdBy,
        attachments = [],
        tags = [],
        product = '',
        version = '',
        environment = '',
        testField = '',
        stepsToReproduce = '',
        accountId = null,
        branchId = undefined,
      }) => {
        const userState = useUserStore.getState()
        const users = userState.users
        const branches = (userState.branches || []).filter(
          (b) => b.companyId === companyId && b.status === 'active'
        )
        const customerRecord = users.find((u) => u.id === customerId)
        const resolvedBranchId =
          branchId !== undefined
            ? branchId
            : customerRecord?.branchId ||
              branches.find((b) => b.isDefault)?.id ||
              null
        const state = get()
        const companyTicketCount = state.tickets.filter((t) => t.companyId === companyId).length
        const ticketQuota = checkQuota(companyId, 'tickets', companyTicketCount)
        if (!ticketQuota.allowed) {
          useToastStore.getState().addToast({
            title: 'Plan limit reached',
            message: ticketQuota.reason,
            type: 'error',
          })
          return { ok: false, error: ticketQuota.reason }
        }
        const id = `#ASK-${state.nextTicketNum}`
        const nowIso = new Date().toISOString()
        const priority = requestedPriority
        const settings = useFinanceStore.getState().getTicketSettings(companyId)
        const assignmentCfg = settings?.assignment || {}
        const slaHours =
          settings?.sla?.[priority] ||
          (priority === 'high'
            ? { response: 1, resolution: settings?.sla?.highHours || 4 }
            : priority === 'medium'
            ? { response: 4, resolution: settings?.sla?.mediumHours || 24 }
            : { response: 8, resolution: settings?.sla?.lowHours || 48 })

        const bhList = settings?.businessHours || []
        const activeBhId = settings?.sla?.businessHoursId || settings?.sla?.businessHourId
        const activeBh =
          bhList.find((b) => b.id === activeBhId) ||
          bhList.find((b) => b.isDefault) ||
          bhList[0] ||
          null

        const manualAssignee = assigneeId && assigneeId !== 'auto' ? assigneeId : null
        const routing = manualAssignee
          ? { assigneeId: manualAssignee, status: 'assigned', reason: 'Manually assigned at creation.' }
          : ticketService.routeTicket({
              priority,
              companyId,
              users,
              tickets: state.tickets,
              branchId: resolvedBranchId,
              department: department || category,
              priorityTierMap: assignmentCfg.priorityTierMap || PRIORITY_TIER,
              capacityLimit: assignmentCfg.capacityLimit || 10,
              autoAssign: assignmentCfg.autoAssign !== false,
            })

        const slaResolutionDue = computeSlaDeadline(priority, nowIso, {
          hours: slaHours.resolution,
          businessHours: activeBh,
          holidays: settings?.holidays || [],
        })
        const slaFirstResponseDue = computeSlaDeadline(priority, nowIso, {
          hours: slaHours.response,
          businessHours: activeBh,
          holidays: settings?.holidays || [],
        })
        const customer = users.find((u) => u.id === customerId)
        const assignedAgent = routing.assigneeId
          ? users.find((u) => u.id === routing.assigneeId)
          : null

        const newTicket = {
          id,
          companyId,
          branchId: resolvedBranchId,
          accountId: accountId || customer?.accountId || null,
          businessHoursId: activeBh?.id || null,
          businessHoursName: activeBh?.name || '',
          title: (title || subject).trim(),
          subject: (subject || title).trim(),
          department: department || category,
          subDepartment: subDepartment.trim(),
          classification: classification || 'Questions',
          description: description.trim(),
          category: category || department,
          requestedPriority,
          priority,
          status: routing.status,
          source,
          language,
          dueDate: dueDate || slaResolutionDue,
          customerId,
          customerName: (customerName || customer?.name || '').trim(),
          customerPhone: (customerPhone || customer?.phone || '').trim(),
          customerCompany: (customerCompany || customer?.organization || '').trim(),
          contactEmail: (contactEmail || customer?.email || '').trim(),
          productName: (productName || product || '').trim(),
          createdBy,
          ownerAgentId: routing.assigneeId || null,
          assigneeId: routing.assigneeId || null,
          devAssigneeId: null,
          createdAt: nowIso,
          updatedAt: nowIso,
          slaDeadline: dueDate ? new Date(dueDate).toISOString() : slaResolutionDue,
          slaFirstResponseDue,
          slaResolutionDue,
          pausedAt: null,
          reviewStartedAt: null,
          reviewDeadline: null,
          reminderSentAt: null,
          autoClosed: false,
          closedAt: null,
          reopenCount: 0,
          escalated: false,
          product: product.trim(),
          version: version.trim(),
          environment: environment.trim(),
          testField: testField.trim(),
          stepsToReproduce: stepsToReproduce.trim(),
          attachments,
          tags,
          jiraKey: null,
          rating: null,
          feedbackComment: '',
          slaRiskNotified: false,
          timeEntries: [],
        }

        const tplCreated = settings?.notificationTemplates?.created
        const ackBody =
          tplCreated?.enabled === false
            ? `Ticket ${id} created. Acknowledgement sent — our support team will respond per ${priority.toUpperCase()} SLA.`
            : renderTemplate(tplCreated?.body, {
                ticket_id: id,
                customer_name: customer?.name || 'Customer',
                agent_name: assignedAgent?.name || 'Support Team',
              })

        const ackMsg = {
          id: nextUid('msg', msgSeq++),
          ticketId: id,
          companyId,
          senderId: 'system',
          type: 'system',
          body: ackBody,
          createdAt: nowIso,
        }

        const actEntries = [
          {
            id: nextUid('act', actSeq++),
            ticketId: id,
            companyId,
            actorId: createdBy,
            action: 'created',
            from: null,
            to: 'new',
            reason: `Raised via ${source.toUpperCase()} (${priority.toUpperCase()})`,
            createdAt: nowIso,
          },
        ]

        if (routing.assigneeId && assignedAgent) {
          actEntries.unshift({
            id: nextUid('act', actSeq++),
            ticketId: id,
            companyId,
            actorId: 'system',
            action: 'assigned_auto',
            from: 'new',
            to: routing.status,
            reason: routing.note,
            createdAt: nowIso,
          })
        }

        set((s) => ({
          tickets: [newTicket, ...s.tickets],
          messages: [...s.messages, ackMsg],
          activityLog: [...actEntries, ...s.activityLog],
          nextTicketNum: s.nextTicketNum + 1,
        }))

        if (assignedAgent) {
          useNotificationStore.getState().addNotification({
            companyId,
            roleTarget: [assignedAgent.role],
            userId: assignedAgent.id,
            ticketId: id,
            title: `Auto-assigned ${id} (${assignedAgent.tier || 'Agent'})`,
            message: newTicket.title,
          })
        } else {
          useNotificationStore.getState().addNotification({
            companyId,
            roleTarget: ['admin', 'manager', 'tl'],
            ticketId: id,
            title: `Unassigned ${priority.toUpperCase()} ticket ${id}`,
            message: `No online ${routing.targetTier} agent free — requires triage.`,
          })
        }

        useToastStore.getState().addToast({
          title: `Ticket ${id} created`,
          message: assignedAgent
            ? `Acknowledgement sent & routed to ${assignedAgent.name} (${assignedAgent.tier || 'Agent'}).`
            : 'Acknowledgement sent. Queued for triage.',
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
              ? {
                  ...t,
                  assigneeId,
                  ownerAgentId: assignee.role === 'agent' ? assigneeId : t.ownerAgentId || assigneeId,
                  status: nextStatus,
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
              body: `Ticket ${ticketId} assigned to ${assignee.name}${assignee.tier ? ` (${assignee.tier})` : ''}.`,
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
        const settings = useFinanceStore.getState().getTicketSettings(companyId)
        const priorityTierMap = settings?.assignment?.priorityTierMap || PRIORITY_TIER
        const capacityLimit = settings?.assignment?.capacityLimit || 10
        let workingTickets = [...get().tickets]
        let assignedCount = 0
        let unroutedCount = 0

        ticketIds.forEach((id) => {
          const ticket = workingTickets.find((t) => t.id === id && t.companyId === companyId)
          if (!ticket || !['new', 'assigned'].includes(ticket.status)) return
          const targetTier = priorityTierMap[ticket.priority] || 'L2'
          const loads = ticketService.getAgentLoads(users, workingTickets, companyId, {
            tierFilter: targetTier,
            onlyAvailable: true,
            capacityLimit,
          })
          if (loads.length === 0) {
            unroutedCount++
            return
          }
          const chosen = loads[0].agent
          get().assignTicket(id, chosen.id, actor)
          workingTickets = get().tickets
          assignedCount++
        })

        useToastStore.getState().addToast({
          title: 'Auto-assign complete',
          message:
            unroutedCount > 0
              ? `Assigned ${assignedCount} ticket(s). ${unroutedCount} kept in queue (no free online agent in target tier).`
              : `Assigned ${assignedCount} ticket(s) balanced by tier & lowest workload.`,
          type: assignedCount > 0 ? 'success' : 'info',
        })

        return { assignedCount, skippedHighCount: unroutedCount }
      },

      moveTicket: (ticketId, toStatus, actor, reason = '', meta = {}) => {
        const ticket = get().tickets.find((t) => t.id === ticketId)
        if (!ticket) return { ok: false, error: 'Ticket not found.' }
        if (!actor) return { ok: false, error: 'Authentication required.' }

        if (!meta.systemOverride && !canTransition(actor.role, ticket.status, toStatus)) {
          const error = getTransitionError(actor.role, ticket.status, toStatus)
          useToastStore.getState().addToast({
            title: 'Transition blocked',
            message: error,
            type: 'error',
          })
          return { ok: false, error }
        }

        const nowIso = new Date().toISOString()
        const settings = useFinanceStore.getState().getTicketSettings(ticket.companyId)
        const wf = settings?.workflow || {}
        const tplCfg = settings?.notificationTemplates || {}
        const users = useUserStore.getState().users
        const customer = users.find((u) => u.id === ticket.customerId)
        const extraMessages = []
        const extraLogs = []

        const shouldPause =
          (toStatus === 'on_hold' && wf.pauseSlaOnHold !== false) ||
          (['approval', 'jira_dev'].includes(toStatus) && wf.pauseSlaWithDev) ||
          (toStatus === 'resolved' && wf.pauseSlaInReview !== false)

        let slaPatch = {}
        if (shouldPause && !ticket.pausedAt) {
          slaPatch = { pausedAt: nowIso }
        } else if (!shouldPause && ticket.pausedAt) {
          slaPatch = shiftSlaForPause(ticket, nowIso)
        }

        let lifecyclePatch = {}

        if (toStatus === 'in_progress') {
          if (tplCfg.started?.enabled !== false) {
            const startedText = renderTemplate(
              tplCfg.started?.body || 'Your ticket {{ticket_id}} has been started by {{agent_name}}.',
              {
                ticket_id: ticketId,
                agent_name: actor.name,
                customer_name: customer?.name || 'Customer',
              }
            )
            extraMessages.push({
              id: nextUid('msg', msgSeq++),
              ticketId,
              companyId: ticket.companyId,
              senderId: 'system',
              type: 'public',
              body: startedText,
              createdAt: nowIso,
            })
            extraLogs.push({
              id: nextUid('act', actSeq++),
              ticketId,
              companyId: ticket.companyId,
              actorId: 'system',
              action: 'auto_message',
              from: ticket.status,
              to: toStatus,
              reason: `Automated customer update: "${startedText}"`,
              createdAt: nowIso,
            })
          }
        } else if (toStatus === 'resolved') {
          const autoHours = Number(wf.autoCompleteHours) || 48
          const deadlineIso = new Date(Date.now() + autoHours * 3600 * 1000).toISOString()
          lifecyclePatch = {
            reviewStartedAt: nowIso,
            reviewDeadline: deadlineIso,
            reminderSentAt: null,
          }
          const approveLink =
            typeof window !== 'undefined' ? `${window.location.origin}/track/${ticketId.replace('#', '%23')}` : `/track/${ticketId}`
          const reviewText =
            tplCfg.review?.enabled !== false
              ? renderTemplate(
                  tplCfg.review?.body ||
                    'Your ticket {{ticket_id}} is fixed. Please verify: {{approve_link}}',
                  {
                    ticket_id: ticketId,
                    agent_name: actor.name,
                    customer_name: customer?.name || 'Customer',
                    approve_link: approveLink,
                  }
                )
              : `Ticket ${ticketId} moved to Review by ${actor.name}.`
          extraMessages.push({
            id: nextUid('msg', msgSeq++),
            ticketId,
            companyId: ticket.companyId,
            senderId: 'system',
            type: 'public',
            body: reviewText,
            createdAt: nowIso,
          })
          extraLogs.push({
            id: nextUid('act', actSeq++),
            ticketId,
            companyId: ticket.companyId,
            actorId: 'system',
            action: 'review_started',
            from: ticket.status,
            to: 'resolved',
            reason: `Auto-complete timer set (${autoHours}h)`,
            createdAt: nowIso,
          })
        } else if (toStatus === 'closed') {
          lifecyclePatch = {
            closedAt: nowIso,
            reviewDeadline: null,
          }
          extraMessages.push({
            id: nextUid('msg', msgSeq++),
            ticketId,
            companyId: ticket.companyId,
            senderId: 'system',
            type: 'system',
            body: `Ticket ${ticketId} marked Complete.`,
            createdAt: nowIso,
          })
        } else if (toStatus === 'on_hold') {
          extraMessages.push({
            id: nextUid('msg', msgSeq++),
            ticketId,
            companyId: ticket.companyId,
            senderId: 'system',
            type: 'system',
            body: `Ticket ${ticketId} placed On Hold${reason ? `: ${reason}` : ''}. SLA timer paused.`,
            createdAt: nowIso,
          })
        }

        set((s) => ({
          tickets: s.tickets.map((t) =>
            t.id === ticketId
              ? {
                  ...t,
                  status: toStatus,
                  updatedAt: nowIso,
                  ...slaPatch,
                  ...lifecyclePatch,
                }
              : t
          ),
          messages: [...s.messages, ...extraMessages],
          activityLog: [
            {
              id: nextUid('act', actSeq++),
              ticketId,
              companyId: ticket.companyId,
              actorId: meta.systemOverride ? 'system' : actor.id,
              action: toStatus === 'resolved' ? 'resolved' : 'status_change',
              from: ticket.status,
              to: toStatus,
              reason:
                reason ||
                `Moved from ${STATUS_LABELS[ticket.status] || ticket.status} to ${STATUS_LABELS[toStatus] || toStatus}`,
              createdAt: nowIso,
            },
            ...extraLogs,
            ...s.activityLog,
          ],
        }))

        if (toStatus === 'in_progress') {
          useToastStore.getState().addToast({
            title: 'Customer notified automatically',
            message: `Started update sent for ${ticketId}.`,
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
            title: 'Moved to Review — customer notified',
            message: `Verification prompt sent for ${ticketId}.`,
            type: 'success',
          })
          useNotificationStore.getState().addNotification({
            companyId: ticket.companyId,
            roleTarget: ['customer'],
            userId: ticket.customerId,
            ticketId,
            title: `Verify fix for ${ticketId}`,
            message: 'Please review the resolution and Approve or mark Not fixed.',
          })
        } else {
          useToastStore.getState().addToast({
            title: 'Status updated',
            message: `${ticketId} moved to ${STATUS_LABELS[toStatus] || toStatus}.`,
            type: 'info',
          })
        }

        return { ok: true }
      },

      changePriority: (ticketId, newPriority, reason, actor) => {
        const ticket = get().tickets.find((t) => t.id === ticketId)
        if (!ticket) return { ok: false, error: 'Ticket not found.' }
        if (!['manager', 'tl', 'admin'].includes(actor?.role)) {
          return { ok: false, error: 'Only Team Leads or Admins can change ticket priority.' }
        }

        const nowIso = new Date().toISOString()
        const oldPriority = ticket.priority
        const settings = useFinanceStore.getState().getTicketSettings(ticket.companyId)
        const slaHours =
          settings?.sla?.[newPriority] ||
          (newPriority === 'high' ? { response: 1, resolution: 4 } : newPriority === 'medium' ? { response: 4, resolution: 24 } : { response: 8, resolution: 48 })
        const newDeadline = computeSlaDeadline(newPriority, nowIso, { hours: slaHours.resolution })
        const newFirstResp = computeSlaDeadline(newPriority, nowIso, { hours: slaHours.response })
        const users = useUserStore.getState().users
        const routing = ticketService.routeTicket({
          priority: newPriority,
          companyId: ticket.companyId,
          users,
          tickets: get().tickets,
          priorityTierMap: settings?.assignment?.priorityTierMap || PRIORITY_TIER,
          capacityLimit: settings?.assignment?.capacityLimit || 10,
          autoAssign: ticket.status === 'new' && !ticket.assigneeId,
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
                  ownerAgentId: t.ownerAgentId || routing.assigneeId || null,
                  slaDeadline: newDeadline,
                  slaResolutionDue: newDeadline,
                  slaFirstResponseDue: newFirstResp,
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

      addMessage: (ticketId, { body, type = 'public', senderId, attachments = [] }) => {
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
          attachments,
          createdAt: nowIso,
        }

        const sender = useUserStore.getState().users.find((u) => u.id === senderId)
        const settings = useFinanceStore.getState().getTicketSettings(ticket.companyId)
        const stickyMap = settings?.workflow?.stickyStatuses || { on_hold: true, closed: true }
        const isSticky = Array.isArray(stickyMap)
          ? stickyMap.includes(ticket.status)
          : Boolean(stickyMap[ticket.status])
        const shouldAutoReopen =
          type === 'public' &&
          sender?.role === 'customer' &&
          isSticky

        const slaResume = shouldAutoReopen ? shiftSlaForPause(ticket, nowIso) : {}
        const statusPatch = shouldAutoReopen
          ? {
              status: 'in_progress',
              reopenCount:
                ticket.status === 'closed' ? (ticket.reopenCount || 0) + 1 : ticket.reopenCount || 0,
              closedAt: null,
              ...slaResume,
            }
          : {}

        set((s) => ({
          messages: [...s.messages, newMsg],
          tickets: s.tickets.map((t) =>
            t.id === ticketId ? { ...t, updatedAt: nowIso, ...statusPatch } : t
          ),
          activityLog: shouldAutoReopen
            ? [
                {
                  id: nextUid('act', actSeq++),
                  ticketId,
                  companyId: ticket.companyId,
                  actorId: 'system',
                  action: 'sticky_reopen',
                  from: ticket.status,
                  to: 'in_progress',
                  reason: 'Customer reply received on sticky status — returned to In Progress',
                  createdAt: nowIso,
                },
                ...s.activityLog,
              ]
            : s.activityLog,
        }))

        if (type === 'public' && senderId !== 'system') {
          if (sender?.role === 'customer') {
            useNotificationStore.getState().addNotification({
              companyId: ticket.companyId,
              roleTarget: ticket.assigneeId ? ['agent', 'tl', 'manager'] : ['manager', 'tl'],
              userId: ticket.ownerAgentId || ticket.assigneeId || null,
              ticketId,
              title: shouldAutoReopen
                ? `${ticketId} reopened by customer reply`
                : `New customer reply on ${ticketId}`,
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

        if (type === 'internal' && senderId !== 'system') {
          const companyStaff = useUserStore
            .getState()
            .users.filter(
              (u) =>
                u.companyId === ticket.companyId &&
                u.id !== senderId &&
                normalizeRole(u.role, u.tier) !== 'CUSTOMER'
            )
          const lowerBody = body.toLowerCase()
          const mentioned = companyStaff.filter((u) =>
            lowerBody.includes(`@${u.name.toLowerCase()}`)
          )
          mentioned.forEach((u) => {
            useNotificationStore.getState().addNotification({
              companyId: ticket.companyId,
              roleTarget: [normalizeRole(u.role, u.tier) || 'agent'],
              userId: u.id,
              ticketId,
              title: `You were mentioned on ${ticketId}`,
              message: `${sender?.name || 'Teammate'}: ${body.trim().slice(0, 90)}`,
            })
          })
        }

        return newMsg
      },

      updateTags: (ticketId, tags) =>
        set((s) => ({
          tickets: s.tickets.map((t) => (t.id === ticketId ? { ...t, tags } : t)),
        })),

      requestApproval: (
        ticketId,
        { description, module, riskLevel = 'medium', logs = '', stepsToReproduce = '', attachments = [] },
        actor
      ) => {
        const ticket = get().tickets.find((t) => t.id === ticketId)
        if (!ticket) return { ok: false, error: 'Ticket not found.' }
        if (!description?.trim()) {
          return { ok: false, error: 'Change description / notes are required.' }
        }
        const nowIso = new Date().toISOString()
        const settings = useFinanceStore.getState().getTicketSettings(ticket.companyId)
        const wf = settings?.workflow || {}
        const slaPatch = wf.pauseSlaWithDev && !ticket.pausedAt ? { pausedAt: nowIso } : {}

        const approval = {
          id: nextUid('apr', aprSeq++),
          ticketId,
          companyId: ticket.companyId,
          requestedBy: actor.id,
          description: description.trim(),
          module: (module || 'Core Module').trim(),
          logs: logs.trim(),
          stepsToReproduce: (stepsToReproduce || ticket.stepsToReproduce || '').trim(),
          attachments,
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
            t.id === ticketId
              ? {
                  ...t,
                  status: 'approval',
                  ownerAgentId: t.ownerAgentId || t.assigneeId || actor.id,
                  stepsToReproduce: stepsToReproduce?.trim() || t.stepsToReproduce || '',
                  updatedAt: nowIso,
                  ...slaPatch,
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
              type: 'internal',
              body: `Developer change approval requested (${approval.module}, Risk: ${riskLevel.toUpperCase()}): ${description.trim()}${logs ? `\nLogs: ${logs.trim()}` : ''}`,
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
              reason: `${approval.module}: ${description.trim()}`,
              createdAt: nowIso,
            },
            ...s.activityLog,
          ],
        }))

        const approverRole = wf.approverRole || 'tl'
        useNotificationStore.getState().addNotification({
          companyId: ticket.companyId,
          roleTarget: [approverRole, 'manager', 'tl'],
          ticketId,
          title: `Developer approval requested (${ticketId})`,
          message: `${actor.name} submitted handoff for ${approval.module}.`,
        })

        useToastStore.getState().addToast({
          title: 'Developer handoff requested',
          message: `${ticketId} moved to Approval Pending.`,
          type: 'success',
        })

        return { ok: true, approval }
      },

      requestEscalation: ({ ticketId, reason, diagnostics = '' }, actor) => {
        if (!ticketId || !reason?.trim()) {
          return { ok: false, error: 'Ticket and mandatory reason are required.' }
        }
        const ticket = get().tickets.find((t) => t.id === ticketId)
        if (!ticket || ticket.companyId !== actor?.companyId) {
          return { ok: false, error: 'Ticket not found in your organization.' }
        }
        if (ticket.assigneeId !== actor.id && ticket.ownerAgentId !== actor.id) {
          return { ok: false, error: 'You can only request escalation/handoff for tickets assigned to you.' }
        }
        const existingPending = get().approvals.find(
          (a) => a.ticketId === ticketId && a.status === 'pending'
        )
        if (existingPending) {
          return { ok: false, error: 'A pending escalation/handoff request already exists for this ticket.' }
        }

        const isL1 = actor.role === 'L1_AGENT'
        const type = isL1 ? 'L1_TO_L2_HANDOFF' : 'L2_TO_L1_ESCALATION'
        const fromTier = isL1 ? 'L1' : 'L2'
        const toTier = isL1 ? 'L2' : 'L1'
        const nowIso = new Date().toISOString()

        const approval = {
          id: nextUid('apr', aprSeq++),
          companyId: ticket.companyId,
          ticketId,
          type,
          requestedBy: actor.id,
          requestedByName: actor.name,
          fromTier,
          toTier,
          reason: reason.trim(),
          diagnostics: diagnostics.trim(),
          riskLevel: ticket.priority === 'critical' || ticket.priority === 'high' ? 'high' : 'medium',
          status: 'pending',
          reviewedBy: null,
          reviewReason: '',
          createdAt: nowIso,
          reviewedAt: null,
        }

        set((s) => ({
          approvals: [approval, ...s.approvals],
          tickets: s.tickets.map((t) =>
            t.id === ticketId
              ? { ...t, status: 'approval', updatedAt: nowIso }
              : t
          ),
          messages: [
            ...s.messages,
            {
              id: nextUid('msg', msgSeq++),
              ticketId,
              companyId: ticket.companyId,
              senderId: actor.id,
              type: 'internal',
              body: `${isL1 ? 'L1-to-L2 Handoff' : 'L2-to-L1 Escalation'} requested by ${actor.name}: ${reason.trim()}${diagnostics.trim() ? `\nDiagnostics: ${diagnostics.trim()}` : ''}`,
              createdAt: nowIso,
            },
          ],
          activityLog: [
            {
              id: nextUid('act', actSeq++),
              ticketId,
              companyId: ticket.companyId,
              actorId: actor.id,
              actorName: actor.name,
              action: isL1 ? 'l1_to_l2_requested' : 'l2_to_l1_requested',
              from: ticket.status,
              to: 'approval',
              reason: reason.trim(),
              createdAt: nowIso,
            },
            ...s.activityLog,
          ],
        }))

        useNotificationStore.getState().addNotification({
          companyId: ticket.companyId,
          roleTarget: ['MANAGER'],
          ticketId,
          title: `${isL1 ? 'L1-to-L2 Handoff' : 'L2-to-L1 Escalation'} Requested (${ticketId})`,
          message: `${actor.name} requested Manager approval: ${reason.trim()}`,
        })

        useToastStore.getState().addToast({
          title: isL1 ? 'L2 escalation requested' : 'L1 handoff requested',
          message: `${ticketId} sent to Manager for approval.`,
          type: 'success',
        })

        return { ok: true, approval }
      },

      resolveApproval: (approvalId, { decision, reason = '', devAssigneeId = null, targetAgentId = null }, actor) => {
        const approval = get().approvals.find((a) => a.id === approvalId)
        if (!approval) return { ok: false, error: 'Approval item not found.' }
        if (decision === 'rejected' && !reason.trim()) {
          return { ok: false, error: 'Rejection reason is required.' }
        }

        const ticket = get().tickets.find((t) => t.id === approval.ticketId)
        const nowIso = new Date().toISOString()
        const settings = useFinanceStore.getState().getTicketSettings(approval.companyId)
        const companyUsers = useUserStore.getState().users.filter(
          (u) => u.companyId === approval.companyId && u.status === 'active'
        )

        const isL2ToL1 = approval.type === 'L2_TO_L1_ESCALATION' || approval.toTier === 'L1'
        const targetRole = isL2ToL1 ? 'L1_AGENT' : 'L2_AGENT'
        const eligibleAgents = companyUsers.filter((u) => u.role === targetRole)
        const chosenAgentId =
          decision === 'approved'
            ? targetAgentId || devAssigneeId || eligibleAgents[0]?.id || null
            : null
        const chosenAgent = companyUsers.find((u) => u.id === chosenAgentId)

        const nextStatus =
          decision === 'approved'
            ? isL2ToL1
              ? 'assigned'
              : 'jira_dev'
            : 'in_progress'

        const slaPatch =
          decision === 'rejected' && ticket?.pausedAt
            ? shiftSlaForPause(ticket, nowIso)
            : {}

        const extraMsgs = [
          {
            id: nextUid('msg', msgSeq++),
            ticketId: approval.ticketId,
            companyId: approval.companyId,
            senderId: 'system',
            type: 'internal',
            body:
              decision === 'approved'
                ? `${isL2ToL1 ? 'L2-to-L1 Escalation' : 'L1-to-L2 Handoff'} approved by ${actor.name}${chosenAgent ? ` -> Assigned to ${chosenAgent.name}` : ''}.${reason.trim() ? ` Remarks: ${reason.trim()}` : ''}`
                : `Request rejected by ${actor.name}: ${reason.trim()}`,
            createdAt: nowIso,
          },
        ]

        if (decision === 'approved' && settings?.notificationTemplates?.sentToDev?.enabled) {
          const customer = useUserStore.getState().users.find((u) => u.id === ticket?.customerId)
          extraMsgs.push({
            id: nextUid('msg', msgSeq++),
            ticketId: approval.ticketId,
            companyId: approval.companyId,
            senderId: 'system',
            type: 'public',
            body: renderTemplate(settings.notificationTemplates.sentToDev.body, {
              ticket_id: approval.ticketId,
              customer_name: customer?.name || 'Customer',
              agent_name: chosenAgent?.name || actor.name,
            }),
            createdAt: nowIso,
          })
        }

        set((s) => ({
          approvals: s.approvals.map((a) =>
            a.id === approvalId
              ? {
                  ...a,
                  status: decision,
                  reviewedBy: actor.id,
                  reviewedByName: actor.name,
                  targetAgentId: chosenAgentId,
                  reviewReason: reason.trim(),
                  reviewedAt: nowIso,
                }
              : a
          ),
          tickets: s.tickets.map((t) =>
            t.id === approval.ticketId
              ? {
                  ...t,
                  status: nextStatus,
                  ...(decision === 'approved' && chosenAgentId
                    ? { assigneeId: chosenAgentId, ownerAgentId: chosenAgentId, escalated: true }
                    : {}),
                  updatedAt: nowIso,
                  ...slaPatch,
                }
              : t
          ),
          messages: [...s.messages, ...extraMsgs],
          activityLog: [
            {
              id: nextUid('act', actSeq++),
              ticketId: approval.ticketId,
              companyId: approval.companyId,
              actorId: actor.id,
              actorName: actor.name,
              action: decision === 'approved' ? 'approval_approved' : 'approval_rejected',
              from: 'approval',
              to: nextStatus,
              reason:
                decision === 'approved'
                  ? reason.trim() || `Approved & assigned to ${chosenAgent?.name || targetRole}`
                  : reason.trim(),
              createdAt: nowIso,
            },
            ...s.activityLog,
          ],
        }))

        useNotificationStore.getState().addNotification({
          companyId: approval.companyId,
          roleTarget: ['L1_AGENT', 'L2_AGENT'],
          userId: ticket?.ownerAgentId || approval.requestedBy,
          ticketId: approval.ticketId,
          title:
            decision === 'approved'
              ? `${isL2ToL1 ? 'Escalation' : 'Handoff'} approved for ${approval.ticketId}`
              : `Request rejected for ${approval.ticketId}`,
          message:
            decision === 'approved'
              ? `${actor.name} approved and assigned ${approval.ticketId} to ${chosenAgent?.name || targetRole}.`
              : `Rejected: ${reason.trim()}`,
        })

        if (decision === 'approved' && chosenAgentId) {
          useNotificationStore.getState().addNotification({
            companyId: approval.companyId,
            roleTarget: [targetRole],
            userId: chosenAgentId,
            ticketId: approval.ticketId,
            title: `Escalated Ticket Assigned: ${approval.ticketId}`,
            message: `${actor.name} assigned ${approval.ticketId} to you.`,
          })
        }

        useToastStore.getState().addToast({
          title: decision === 'approved' ? 'Request approved' : 'Request rejected',
          message:
            decision === 'approved'
              ? `${approval.ticketId} assigned to ${chosenAgent?.name || targetRole}.`
              : `${approval.ticketId} returned to In Progress.`,
          type: decision === 'approved' ? 'success' : 'info',
        })

        return { ok: true, targetAgentId: chosenAgentId }
      },

      pushToJira: (ticketId, { summary, devAssigneeId = null } = {}, actor) => {
        const ticket = get().tickets.find((t) => t.id === ticketId)
        if (!ticket) return { ok: false, error: 'Ticket not found.' }
        const jiraCfg = useFinanceStore.getState().getJiraSettings(ticket.companyId)
        const prefix = jiraCfg?.projectKey || 'ASK-JRA'
        const jiraKey = ticket.jiraKey || `${prefix}-${get().nextJiraNum}`
        const devs = useUserStore.getState().developers.filter((d) => d.companyId === ticket.companyId)
        const chosenDevId = devAssigneeId || ticket.devAssigneeId || devs[0]?.id || null
        const nowIso = new Date().toISOString()

        set((s) => ({
          tickets: s.tickets.map((t) =>
            t.id === ticketId
              ? { ...t, jiraKey, devAssigneeId: chosenDevId, status: 'jira_dev', updatedAt: nowIso }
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
              type: 'internal',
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
          message: `${ticketId} is now tracked With Developer.`,
          type: 'success',
        })

        return { ok: true, jiraKey }
      },

      devComplete: (ticketId, { summary = 'Developer fix committed & ready for agent verification.' } = {}, actor) => {
        const ticket = get().tickets.find((t) => t.id === ticketId)
        if (!ticket) return { ok: false, error: 'Ticket not found.' }
        const nowIso = new Date().toISOString()
        const ownerId = ticket.ownerAgentId || ticket.assigneeId || null
        const slaPatch = ticket.pausedAt ? shiftSlaForPause(ticket, nowIso) : {}

        set((s) => ({
          tickets: s.tickets.map((t) =>
            t.id === ticketId
              ? {
                  ...t,
                  status: 'in_progress',
                  devAssigneeId: null,
                  assigneeId: ownerId,
                  updatedAt: nowIso,
                  ...slaPatch,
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
              type: 'internal',
              body: `Developer completed work${ticket.jiraKey ? ` (${ticket.jiraKey})` : ''}: ${summary}. Returned to ticket owner as In Progress.`,
              createdAt: nowIso,
            },
          ],
          activityLog: [
            {
              id: nextUid('act', actSeq++),
              ticketId,
              companyId: ticket.companyId,
              actorId: actor?.id || 'system',
              action: 'dev_complete',
              from: ticket.status,
              to: 'in_progress',
              reason: summary,
              createdAt: nowIso,
            },
            ...s.activityLog,
          ],
        }))

        if (ownerId) {
          useNotificationStore.getState().addNotification({
            companyId: ticket.companyId,
            roleTarget: ['agent', 'tl'],
            userId: ownerId,
            ticketId,
            title: `Developer completed ${ticketId}`,
            message: 'Returned to your In Progress queue for verification & customer review.',
          })
        }

        useToastStore.getState().addToast({
          title: 'Developer marked fix complete',
          message: `${ticketId} returned to owner agent (In Progress).`,
          type: 'success',
        })

        return { ok: true }
      },

      customerApproveReview: (ticketId, actor) => {
        const ticket = get().tickets.find((t) => t.id === ticketId)
        if (!ticket) return { ok: false, error: 'Ticket not found.' }
        const nowIso = new Date().toISOString()

        set((s) => ({
          tickets: s.tickets.map((t) =>
            t.id === ticketId
              ? {
                  ...t,
                  status: 'closed',
                  closedAt: nowIso,
                  autoClosed: false,
                  reviewDeadline: null,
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
              senderId: actor?.id || 'system',
              type: 'public',
              body: `Customer approved the resolution. Ticket ${ticketId} is now Complete.`,
              createdAt: nowIso,
            },
          ],
          activityLog: [
            {
              id: nextUid('act', actSeq++),
              ticketId,
              companyId: ticket.companyId,
              actorId: actor?.id || 'system',
              action: 'review_approved',
              from: ticket.status,
              to: 'closed',
              reason: 'Customer confirmed issue is resolved',
              createdAt: nowIso,
            },
            ...s.activityLog,
          ],
        }))

        useNotificationStore.getState().addNotification({
          companyId: ticket.companyId,
          roleTarget: ['agent', 'tl'],
          userId: ticket.ownerAgentId || ticket.assigneeId || null,
          ticketId,
          title: `Customer approved ${ticketId}`,
          message: 'Ticket moved to Complete.',
        })

        useToastStore.getState().addToast({
          title: 'Fix approved — Ticket Complete!',
          message: 'Feel free to share an optional rating below.',
          type: 'success',
        })

        return { ok: true }
      },

      customerNotFixed: (ticketId, reason, actor) => {
        const ticket = get().tickets.find((t) => t.id === ticketId)
        if (!ticket) return { ok: false, error: 'Ticket not found.' }
        if (!reason?.trim()) return { ok: false, error: 'Please explain what is still not fixed.' }

        const nowIso = new Date().toISOString()
        const ownerId = ticket.ownerAgentId || ticket.assigneeId || null
        const slaPatch = ticket.pausedAt ? shiftSlaForPause(ticket, nowIso) : {}

        set((s) => ({
          tickets: s.tickets.map((t) =>
            t.id === ticketId
              ? {
                  ...t,
                  status: 'in_progress',
                  assigneeId: ownerId,
                  reopenCount: (t.reopenCount || 0) + 1,
                  reviewStartedAt: null,
                  reviewDeadline: null,
                  reminderSentAt: null,
                  slaRiskNotified: false,
                  updatedAt: nowIso,
                  ...slaPatch,
                }
              : t
          ),
          messages: [
            ...s.messages,
            {
              id: nextUid('msg', msgSeq++),
              ticketId,
              companyId: ticket.companyId,
              senderId: actor?.id || 'system',
              type: 'public',
              body: `Customer reported issue is not fixed: ${reason.trim()}`,
              createdAt: nowIso,
            },
          ],
          activityLog: [
            {
              id: nextUid('act', actSeq++),
              ticketId,
              companyId: ticket.companyId,
              actorId: actor?.id || 'system',
              action: 'review_rejected',
              from: ticket.status,
              to: 'in_progress',
              reason: reason.trim(),
              createdAt: nowIso,
            },
            ...s.activityLog,
          ],
        }))

        useNotificationStore.getState().addNotification({
          companyId: ticket.companyId,
          roleTarget: ['tl', 'manager', 'agent'],
          userId: ownerId,
          ticketId,
          title: `Ticket ${ticketId} marked Not Fixed`,
          message: `${actor?.name || 'Customer'}: ${reason.trim()}`,
        })

        useToastStore.getState().addToast({
          title: `Ticket ${ticketId} returned to In Progress`,
          message: 'Your support engineer has been notified.',
          type: 'info',
        })

        return { ok: true }
      },

      reopenTicket: (ticketId, reason, actor) => {
        const ticket = get().tickets.find((t) => t.id === ticketId)
        if (!ticket) return { ok: false, error: 'Ticket not found.' }
        if (!reason?.trim()) return { ok: false, error: 'A reason is required to reopen a ticket.' }

        const nowIso = new Date().toISOString()
        const users = useUserStore.getState().users
        let assigneeId = ticket.ownerAgentId || ticket.assigneeId
        if (!assigneeId) {
          const loads = ticketService.getAgentLoads(users, get().tickets, ticket.companyId, {
            tierFilter: PRIORITY_TIER[ticket.priority] || 'L2',
            onlyAvailable: true,
          })
          assigneeId = loads[0]?.agent?.id || null
        }

        set((s) => ({
          tickets: s.tickets.map((t) =>
            t.id === ticketId
              ? {
                  ...t,
                  status: 'in_progress',
                  assigneeId,
                  ownerAgentId: t.ownerAgentId || assigneeId,
                  reopenCount: (t.reopenCount || 0) + 1,
                  closedAt: null,
                  pausedAt: null,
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
              to: 'in_progress',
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
          message: 'Returned to support engineer.',
          type: 'info',
        })

        return { ok: true }
      },

      runAutoReviewChecks: (companyId) => {
        const now = Date.now()
        const nowIso = new Date(now).toISOString()
        const settings = companyId
          ? useFinanceStore.getState().getTicketSettings(companyId)
          : null
        const tickets = get().tickets
        const users = useUserStore.getState().users

        const toRemind = []
        const toAutoClose = []

        tickets.forEach((t) => {
          if (companyId && t.companyId !== companyId) return
          if (t.status !== 'resolved' || !t.reviewStartedAt) return
          const deadlineMs = t.reviewDeadline ? new Date(t.reviewDeadline).getTime() : null
          const startedMs = new Date(t.reviewStartedAt).getTime()

          if (deadlineMs && now >= deadlineMs) {
            toAutoClose.push(t)
          } else if (!t.reminderSentAt && now - startedMs >= 24 * 3600 * 1000) {
            toRemind.push(t)
          }
        })

        if (toRemind.length === 0 && toAutoClose.length === 0) return 0

        const remindIds = new Set(toRemind.map((t) => t.id))
        const closeIds = new Set(toAutoClose.map((t) => t.id))
        const newMsgs = []
        const newLogs = []

        toRemind.forEach((t) => {
          const tpl = settings?.notificationTemplates?.reminder24h
          if (tpl?.enabled === false) return
          const customer = users.find((u) => u.id === t.customerId)
          newMsgs.push({
            id: nextUid('msg', msgSeq++),
            ticketId: t.id,
            companyId: t.companyId,
            senderId: 'system',
            type: 'public',
            body: renderTemplate(
              tpl?.body || 'Reminder: Please review and verify ticket {{ticket_id}}.',
              { ticket_id: t.id, customer_name: customer?.name || 'Customer' }
            ),
            createdAt: nowIso,
          })
          newLogs.push({
            id: nextUid('act', actSeq++),
            ticketId: t.id,
            companyId: t.companyId,
            actorId: 'system',
            action: 'review_reminder',
            from: 'resolved',
            to: 'resolved',
            reason: '24h Review verification reminder sent',
            createdAt: nowIso,
          })
        })

        toAutoClose.forEach((t) => {
          const tpl = settings?.notificationTemplates?.autoCompleted
          const customer = users.find((u) => u.id === t.customerId)
          newMsgs.push({
            id: nextUid('msg', msgSeq++),
            ticketId: t.id,
            companyId: t.companyId,
            senderId: 'system',
            type: 'public',
            body:
              tpl?.enabled === false
                ? `Ticket ${t.id} auto-completed after review window.`
                : renderTemplate(tpl?.body, {
                    ticket_id: t.id,
                    customer_name: customer?.name || 'Customer',
                  }),
            createdAt: nowIso,
          })
          newLogs.push({
            id: nextUid('act', actSeq++),
            ticketId: t.id,
            companyId: t.companyId,
            actorId: 'system',
            action: 'auto_completed',
            from: 'resolved',
            to: 'closed',
            reason: 'Auto-completed after customer review deadline elapsed',
            createdAt: nowIso,
          })
        })

        set((s) => ({
          tickets: s.tickets.map((t) => {
            if (closeIds.has(t.id)) {
              return {
                ...t,
                status: 'closed',
                autoClosed: true,
                closedAt: nowIso,
                reviewDeadline: null,
                updatedAt: nowIso,
              }
            }
            if (remindIds.has(t.id)) {
              return { ...t, reminderSentAt: nowIso }
            }
            return t
          }),
          messages: [...s.messages, ...newMsgs],
          activityLog: [...newLogs, ...s.activityLog],
        }))

        return toRemind.length + toAutoClose.length
      },

      simulateReviewElapsed: (ticketId, hours = 48) => {
        const ticket = get().tickets.find((t) => t.id === ticketId)
        if (!ticket || ticket.status !== 'resolved') {
          return { ok: false, error: 'Ticket must be in Review status.' }
        }
        const now = Date.now()
        const settings = useFinanceStore.getState().getTicketSettings(ticket.companyId)
        const autoCompleteHours = Number(settings?.workflow?.autoCompleteHours) || 48
        const simulatedStartIso = new Date(now - hours * 3600 * 1000).toISOString()
        const simulatedDeadlineIso =
          hours >= autoCompleteHours
            ? new Date(now - 1000).toISOString()
            : new Date(now + (autoCompleteHours - hours) * 3600 * 1000).toISOString()

        set((s) => ({
          tickets: s.tickets.map((t) =>
            t.id === ticketId
              ? {
                  ...t,
                  reviewStartedAt: simulatedStartIso,
                  reviewDeadline: simulatedDeadlineIso,
                }
              : t
          ),
        }))

        get().runAutoReviewChecks(ticket.companyId)
        useToastStore.getState().addToast({
          title: hours >= autoCompleteHours ? `Simulated ${hours}h — Auto-completed` : `Simulated ${hours}h`,
          message:
            hours >= autoCompleteHours
              ? `${ticketId} auto-completed with no customer response.`
              : `24h review reminder triggered on ${ticketId}.`,
          type: 'info',
        })
        return { ok: true }
      },

      escalateTicket: (ticketId, reason = 'Manual escalation triggered', actor) => {
        const ticket = get().tickets.find((t) => t.id === ticketId)
        if (!ticket) return { ok: false, error: 'Ticket not found.' }
        const nowIso = new Date().toISOString()

        set((s) => ({
          tickets: s.tickets.map((t) =>
            t.id === ticketId ? { ...t, escalated: true, updatedAt: nowIso } : t
          ),
          messages: [
            ...s.messages,
            {
              id: nextUid('msg', msgSeq++),
              ticketId,
              companyId: ticket.companyId,
              senderId: 'system',
              type: 'internal',
              body: `Ticket ${ticketId} marked ESCALATED by ${actor?.name || 'Askeva Automation'}: ${reason}`,
              createdAt: nowIso,
            },
          ],
          activityLog: [
            {
              id: nextUid('act', actSeq++),
              ticketId,
              companyId: ticket.companyId,
              actorId: actor?.id || 'system',
              action: 'escalated',
              from: ticket.status,
              to: ticket.status,
              reason,
              createdAt: nowIso,
            },
            ...s.activityLog,
          ],
        }))

        useNotificationStore.getState().addNotification({
          companyId: ticket.companyId,
          roleTarget: ['tl', 'manager', 'admin'],
          ticketId,
          title: `Ticket ${ticketId} escalated`,
          message: reason,
        })

        useToastStore.getState().addToast({
          title: `Ticket ${ticketId} escalated`,
          message: 'High-permission team notified.',
          type: 'error',
        })

        return { ok: true }
      },

      addAttachment: (ticketId, incomingFiles = []) => {
        if (!incomingFiles.length) return
        set((s) => ({
          tickets: s.tickets.map((t) =>
            t.id === ticketId
              ? {
                  ...t,
                  attachments: [...(t.attachments || []), ...incomingFiles].slice(0, 6),
                  updatedAt: new Date().toISOString(),
                }
              : t
          ),
        }))
        useToastStore.getState().addToast({
          title: 'Attachment added',
          message: `Uploaded ${incomingFiles.length} file(s) to ${ticketId}.`,
          type: 'success',
        })
      },

      addTimeEntry: (ticketId, { minutes, note = '', automatic = false }, actor) => {
        const ticket = get().tickets.find((t) => t.id === ticketId)
        if (!ticket || !minutes || minutes <= 0) return null
        const entry = {
          id: nextUid('tm', timeSeq++),
          userId: actor?.id || 'system',
          userName: actor?.name || 'Agent',
          minutes: Number(minutes),
          note: note.trim(),
          automatic,
          createdAt: new Date().toISOString(),
        }
        set((s) => ({
          tickets: s.tickets.map((t) =>
            t.id === ticketId
              ? { ...t, timeEntries: [...(t.timeEntries || []), entry] }
              : t
          ),
        }))
        if (!automatic) {
          useToastStore.getState().addToast({
            title: 'Time logged',
            message: `Added ${minutes} min to ${ticketId}.`,
            type: 'success',
          })
        }
        return entry
      },

      applyMacro: (ticketId, macro, actor) => {
        const ticket = get().tickets.find((t) => t.id === ticketId)
        if (!ticket || !macro) return { ok: false, error: 'Macro or ticket not found.' }
        const users = useUserStore.getState().users
        const customer = users.find((u) => u.id === ticket.customerId)

        if (macro.replyBody) {
          const body = renderTemplate(macro.replyBody, {
            ticket_id: ticketId,
            customer_name: customer?.name || 'Customer',
            agent_name: actor?.name || 'Support Agent',
          })
          get().addMessage(ticketId, {
            body,
            type: 'public',
            senderId: actor.id,
          })
        }

        if (macro.addTag && !ticket.tags?.includes(macro.addTag)) {
          get().updateTags(ticketId, [...(ticket.tags || []), macro.addTag])
        }

        if (macro.targetStatus && macro.targetStatus !== ticket.status) {
          get().moveTicket(ticketId, macro.targetStatus, actor, `Macro "${macro.title}" applied`)
        }

        set((s) => ({
          activityLog: [
            {
              id: nextUid('act', actSeq++),
              ticketId,
              companyId: ticket.companyId,
              actorId: actor.id,
              action: 'macro_applied',
              from: ticket.status,
              to: macro.targetStatus || ticket.status,
              reason: `Executed macro "${macro.title}"`,
              createdAt: new Date().toISOString(),
            },
            ...s.activityLog,
          ],
        }))

        useToastStore.getState().addToast({
          title: `Macro applied: ${macro.title}`,
          message: `Updated ${ticketId}.`,
          type: 'success',
        })
        return { ok: true }
      },

      submitFeedback: (ticketId, { rating, comment = '' }, actor) => {
        const ticket = get().tickets.find((t) => t.id === ticketId)
        if (!ticket) return
        const nowIso = new Date().toISOString()
        const settings = useFinanceStore.getState().getTicketSettings(ticket.companyId)
        const thankTpl = settings?.notificationTemplates?.feedbackThankYou
        const extraMsgs = []
        if (thankTpl?.enabled !== false) {
          extraMsgs.push({
            id: nextUid('msg', msgSeq++),
            ticketId,
            companyId: ticket.companyId,
            senderId: 'system',
            type: 'public',
            body: renderTemplate(thankTpl?.body || 'Thank you for rating ticket {{ticket_id}}.', {
              ticket_id: ticketId,
              customer_name: actor?.name || 'Customer',
            }),
            createdAt: nowIso,
          })
        }

        set((s) => ({
          tickets: s.tickets.map((t) =>
            t.id === ticketId
              ? { ...t, rating, feedbackComment: comment.trim(), updatedAt: nowIso }
              : t
          ),
          messages: [...s.messages, ...extraMsgs],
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
        const settings = companyId
          ? useFinanceStore.getState().getTicketSettings(companyId)
          : null
        const escalationCfg = settings?.assignment?.escalation || {}
        const atRisk = tickets.filter((t) => {
          if (companyId && t.companyId !== companyId) return false
          if (t.slaRiskNotified || t.pausedAt || ['resolved', 'closed', 'on_hold'].includes(t.status)) return false
          const { riskLevel } = getSlaStatus(t)
          return riskLevel === 'critical' || riskLevel === 'breached'
        })

        if (atRisk.length === 0) return 0

        const nowIso = new Date().toISOString()
        const ids = new Set(atRisk.map((t) => t.id))

        set((s) => ({
          tickets: s.tickets.map((t) => {
            if (!ids.has(t.id)) return t
            const { breached } = getSlaStatus(t)
            return {
              ...t,
              slaRiskNotified: true,
              escalated: breached && escalationCfg.autoEscalateOnBreach !== false ? true : t.escalated,
            }
          }),
          activityLog: [
            ...atRisk.map((t) => ({
              id: nextUid('act', actSeq++),
              ticketId: t.id,
              companyId: t.companyId,
              actorId: 'system',
              action: 'sla_risk',
              from: t.status,
              to: t.status,
              reason: getSlaStatus(t).breached ? 'SLA breached — auto-escalated' : 'SLA at risk (<20% remaining)',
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
            title: getSlaStatus(t).breached ? `SLA Breached on ${t.id}` : `SLA at risk on ${t.id}`,
            message: `Action needed on "${t.title}".`,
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

      deleteCannedReply: (id) => {
        set((s) => ({
          cannedReplies: s.cannedReplies.filter((c) => c.id !== id),
        }))
        useToastStore.getState().addToast({
          title: 'Canned reply removed',
          type: 'info',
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

      updateTicket: (ticketId, patch = {}) => {
        const target = get().tickets.find((t) => t.id === ticketId)
        if (!target) return { ok: false, error: 'Ticket not found.' }
        const nowIso = new Date().toISOString()
        set((s) => ({
          tickets: s.tickets.map((t) =>
            t.id === ticketId
              ? {
                  ...t,
                  ...patch,
                  updatedAt: nowIso,
                }
              : t
          ),
        }))
        useToastStore.getState().addToast({
          title: `Ticket ${ticketId} updated`,
          message: 'Changes saved.',
          type: 'success',
        })
        return { ok: true }
      },

      rescheduleTicket: (ticketId, targetDateKey, actor) => {
        const target = get().tickets.find((t) => t.id === ticketId)
        if (!target) return { ok: false, error: 'Ticket not found.' }
        if (actor?.companyId && target.companyId !== actor.companyId) {
          return { ok: false, error: 'Tenant isolation check failed.' }
        }
        const nowIso = new Date().toISOString()
        const oldDate = (target.scheduledAt || target.createdAt || '').slice(0, 10)
        const scheduledIso = `${targetDateKey}T09:00:00.000Z`
        set((s) => ({
          tickets: s.tickets.map((t) =>
            t.id === ticketId ? { ...t, scheduledAt: scheduledIso, updatedAt: nowIso } : t
          ),
          activityLog: [
            {
              id: nextUid('act', actSeq++),
              ticketId,
              companyId: target.companyId,
              actorId: actor?.id || 'system',
              action: 'rescheduled',
              from: oldDate,
              to: targetDateKey,
              reason: `Rescheduled on calendar from ${oldDate || 'unscheduled'} to ${targetDateKey}`,
              createdAt: nowIso,
            },
            ...s.activityLog,
          ],
        }))
        get().addAuditEntry({
          companyId: target.companyId,
          actorId: actor?.id || 'system',
          actorName: actor?.name || 'System',
          action: 'Ticket rescheduled',
          detail: `${ticketId} moved to ${targetDateKey}`,
          ticketId,
        })
        useToastStore.getState().addToast({
          title: `${ticketId} rescheduled`,
          message: `Moved to ${targetDateKey}`,
          type: 'success',
        })
        return { ok: true }
      },

      bulkUpdateStatus: (ticketIds = [], toStatus, actor) => {
        let updated = 0
        let skipped = 0
        ticketIds.forEach((id) => {
          const t = get().tickets.find((tk) => tk.id === id)
          if (!t || (actor?.companyId && t.companyId !== actor.companyId)) {
            skipped += 1
            return
          }
          const res = get().moveTicket(
            id,
            toStatus,
            actor,
            `Bulk status update to ${toStatus}`
          )
          if (res?.ok) updated += 1
          else skipped += 1
        })
        useToastStore.getState().addToast({
          title: `Updated ${updated} ticket(s)`,
          message: skipped > 0 ? `${skipped} ticket(s) skipped due to transition rules.` : 'Bulk status update complete.',
          type: updated > 0 ? 'success' : 'warning',
        })
        return { updated, skipped }
      },

      bulkAssignTickets: (ticketIds = [], assigneeId, actor) => {
        let updated = 0
        ticketIds.forEach((id) => {
          const t = get().tickets.find((tk) => tk.id === id)
          if (!t || (actor?.companyId && t.companyId !== actor.companyId)) return
          const res = get().assignTicket(id, assigneeId, actor)
          if (res?.ok) updated += 1
        })
        useToastStore.getState().addToast({
          title: `Reassigned ${updated} ticket(s)`,
          message: 'Selected tickets have been assigned.',
          type: 'success',
        })
        return { updated }
      },

      requestOrCancelTicket: (ticketId, { reason = '', remarks = '' } = {}, actor, policy = {}) => {
        const target = get().tickets.find((t) => t.id === ticketId)
        if (!target) return { ok: false, error: 'Ticket not found.' }
        if (!policy.allowCustomerCancellation) {
          return { ok: false, error: 'Customer ticket cancellation is disabled by organization policy.' }
        }
        const allowedStatuses = Array.isArray(policy.allowedStatuses)
          ? policy.allowedStatuses
          : ['new', 'assigned', 'in_progress', 'on_hold']
        if (!allowedStatuses.includes(target.status)) {
          return {
            ok: false,
            error: `Tickets in "${target.status}" status cannot be cancelled under current policy.`,
          }
        }
        if (policy.reasonMandatory && !reason?.trim()) {
          return { ok: false, error: 'Cancellation reason is mandatory.' }
        }
        const nowIso = new Date().toISOString()
        const cleanReason = reason?.trim() || 'Cancelled by customer'
        const cleanRemarks = remarks?.trim() || ''

        if (policy.requireApproval && !policy.autoCancelWhenPermitted) {
          const reqId = `CAN-${Date.now().toString(36).toUpperCase()}`
          set((s) => ({
            approvals: [
              {
                id: reqId,
                ticketId,
                companyId: target.companyId,
                type: 'cancellation',
                requestedBy: actor?.id || target.customerId,
                requestedByName: actor?.name || target.customerName || 'Customer',
                reason: cleanReason,
                remarks: cleanRemarks,
                status: 'pending',
                createdAt: nowIso,
              },
              ...(s.approvals || []),
            ],
            activityLog: [
              {
                id: `act-${Date.now()}`,
                ticketId,
                companyId: target.companyId,
                actorId: actor?.id || target.customerId,
                actorName: actor?.name || 'Customer',
                action: 'cancellation_requested',
                detail: `Cancellation requested: ${cleanReason}`,
                createdAt: nowIso,
              },
              ...(s.activityLog || []),
            ],
          }))
          useToastStore.getState().addToast({
            title: 'Cancellation request submitted',
            message: `Support team will review cancellation for ${ticketId}.`,
            type: 'info',
          })
          return { ok: true, mode: 'approval_pending' }
        }

        set((s) => ({
          tickets: s.tickets.map((t) =>
            t.id === ticketId
              ? {
                  ...t,
                  status: 'cancelled',
                  cancellationReason: cleanReason,
                  cancellationRemarks: cleanRemarks,
                  cancelledAt: nowIso,
                  updatedAt: nowIso,
                }
              : t
          ),
          activityLog: [
            {
              id: `act-${Date.now()}`,
              ticketId,
              companyId: target.companyId,
              actorId: actor?.id || target.customerId,
              actorName: actor?.name || 'Customer',
              action: 'ticket_cancelled',
              detail: `Ticket cancelled by customer: ${cleanReason}`,
              createdAt: nowIso,
            },
            ...(s.activityLog || []),
          ],
        }))
        useToastStore.getState().addToast({
          title: `Ticket ${ticketId} cancelled`,
          message: 'Cancellation recorded in ticket timeline.',
          type: 'info',
        })
        return { ok: true, mode: 'cancelled' }
      },

      deleteTicket: (ticketId) => {
        const target = get().tickets.find((t) => t.id === ticketId)
        if (!target) return { ok: false, error: 'Ticket not found.' }
        set((s) => ({
          tickets: s.tickets.filter((t) => t.id !== ticketId),
          messages: s.messages.filter((m) => m.ticketId !== ticketId),
          activityLog: s.activityLog.filter((a) => a.ticketId !== ticketId),
          approvals: s.approvals.filter((ap) => ap.ticketId !== ticketId),
          starredIds: s.starredIds.filter((id) => id !== ticketId),
          spamIds: s.spamIds.filter((id) => id !== ticketId),
        }))
        useToastStore.getState().addToast({
          title: `Ticket ${ticketId} deleted`,
          message: 'Ticket and conversation logs removed.',
          type: 'info',
        })
        return { ok: true }
      },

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
      version: 4,
      storage: getSafeStorage('local'),
      migrate: (persisted, version) => {
        if (version < 2) {
          return {
            tickets: SEED_TICKETS,
            messages: SEED_MESSAGES,
            activityLog: SEED_ACTIVITY_LOG,
            approvals: SEED_APPROVALS,
            cannedReplies: SEED_CANNED_REPLIES,
            starredIds: [],
            spamIds: [],
            nextTicketNum: 410,
            nextJiraNum: 1,
          }
        }
        if (version < 4) {
          const existing = Array.isArray(persisted?.tickets) ? persisted.tickets : []
          if (existing.length === 0) {
            return {
              ...persisted,
              tickets: SEED_TICKETS,
              messages: SEED_MESSAGES,
              activityLog: SEED_ACTIVITY_LOG,
              approvals: SEED_APPROVALS,
              nextTicketNum: Math.max(persisted?.nextTicketNum || 410, 410),
            }
          }
          return {
            ...persisted,
            nextTicketNum: Math.max(persisted?.nextTicketNum || 410, 410),
          }
        }
        return persisted
      },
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
