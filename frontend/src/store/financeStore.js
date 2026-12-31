import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import {
  getSeedCompanyFinance,
  getSeedLeads,
  getSeedPlatformFinance,
} from '@/utils/entities/financeUtils'
import {
  getSeedBusinessHours,
  getSeedHolidays,
  getSeedMacros,
} from '@/utils/entities/settingsUtils'

const SEED_BUSINESS_HOURS = getSeedBusinessHours()
const SEED_COMPANY_FINANCE = getSeedCompanyFinance()
const SEED_HOLIDAYS = getSeedHolidays()
const SEED_LEADS = getSeedLeads()
const SEED_MACROS = getSeedMacros()
const SEED_PLATFORM_FINANCE = getSeedPlatformFinance()
import { getSafeStorage, nextUid, registerCrossTabSync, STORAGE_KEYS } from '@/utils/storage/persistStorage'
import { useToastStore } from '@/store/toastStore'

let txSeq = 300
let leadSeq = 50
let macSeq = 20
const FINANCE_STORAGE_KEY = STORAGE_KEYS.SETTINGS

function buildDefaultTicketSettings() {
  return {
    recentKeys: ['business_hours', 'sla_policies', 'notification_templates'],
    businessHours: SEED_BUSINESS_HOURS,
    holidays: SEED_HOLIDAYS,
    sla: {
      highFirstResponseMins: 30,
      highHours: 4,
      mediumFirstResponseMins: 120,
      mediumHours: 24,
      lowFirstResponseMins: 240,
      lowHours: 48,
      riskThresholdPct: 20,
      businessHourId: 'bh-1',
      escalation50: true,
      escalation80: true,
      breachAction: 'escalate_lead',
    },
    alerts: {
      onTicketCreated: true,
      onAssigned: true,
      onInProgressCustomerMsg: true,
      onSlaAtRisk: true,
      onApprovalRequested: true,
      onResolved: true,
    },
    notificationTemplates: {
      created: {
        label: 'Ticket Created (Acknowledgement)',
        enabled: true,
        body: 'Hi {{customer_name}}, your ticket {{ticket_id}} has been received. Our support team will update you shortly.',
      },
      started: {
        label: 'Ticket Started (In Progress)',
        enabled: true,
        body: 'Your ticket {{ticket_id}} has been started by {{agent_name}}.',
      },
      sentToDev: {
        label: 'Sent to Developer (Optional)',
        enabled: false,
        body: 'Update on {{ticket_id}}: our engineering team is actively working on a fix.',
      },
      review: {
        label: 'Ready for Customer Review',
        enabled: true,
        body: 'Your ticket {{ticket_id}} is fixed. Please verify: {{approve_link}}',
      },
      reminder24h: {
        label: '24h Review Reminder',
        enabled: true,
        body: 'Friendly reminder: please verify the fix for {{ticket_id}} at {{approve_link}}.',
      },
      autoCompleted: {
        label: 'Auto-completed Notice',
        enabled: true,
        body: 'Ticket {{ticket_id}} has been auto-completed after the verification window.',
      },
      feedbackThankYou: {
        label: 'Thank You After Feedback',
        enabled: true,
        body: 'Thank you for rating {{ticket_id}}, {{customer_name}}! Your feedback helps us improve.',
      },
    },
    departments: ['OH', 'OP', 'Bug', 'Query', 'Feature Request', 'Billing'],
    categories: ['Bug', 'Query', 'Feature Request', 'Billing'],
    form: {
      requireDescriptionMin10: true,
      requireTechContext: false,
      technicalFields: { product: true, version: true, environment: true },
      defaultPriority: 'medium',
      maxAttachments: 3,
      allowWebPortal: true,
      allowEmail: true,
      allowPhone: true,
      allowWhatsApp: true,
    },
    assignment: {
      priorityTierMap: { critical: 'L1', high: 'L1', medium: 'L2', low: 'L2' },
      capacityLimit: 10,
      autoAssign: true,
      fallbackAction: 'queue_alert_tl',
      escalation: { autoEscalateOnBreach: true },
    },
    workflow: {
      autoCompleteHours: 48,
      hoursMode: 'calendar',
      approverRole: 'tl',
      pauseSlaOnHold: true,
      pauseSlaWithDev: true,
      pauseSlaInReview: true,
      stickyStatuses: { on_hold: true, closed: true },
      blueprintRequireLogsForDev: true,
      blueprintRequireNoteForReview: false,
    },
    webhook: {
      enabled: false,
      url: 'https://hooks.nexoratech.in/askeva-events',
      secret: 'whsec_askeva_demo_9942',
      events: ['ticket.created', 'ticket.resolved', 'sla.at_risk'],
    },
    videoNote: {
      enabled: true,
      maxDurationSec: 120,
      watermarkBrand: true,
    },
    branding: {
      displayName: 'AskEva Support',
      portalSlug: 'askeva-support',
      accentColor: '#16A34A',
      supportEmail: 'support@askeva.in',
      logoUrl: '',
      footerText: 'Powered by AskEva Ticketing',
    },
    businessProfile: {
      legalBusinessName: '',
      displayName: '',
      businessEmail: '',
      contactPhone: '',
      websiteUrl: '',
      businessAddress: '',
      country: 'India',
      state: '',
      city: '',
      postalCode: '',
      logoUrl: '',
      registrationType: 'Private Limited',
      gstStatus: 'Registered',
      gstin: '',
      panNumber: '',
      billingAddress: '',
      stateCode: '',
      taxContactName: '',
      taxContactEmail: '',
      taxContactPhone: '',
    },
    brandingSettings: {
      logoUrl: '',
      crmDisplayName: 'ASK EVA',
      sidebarTagline: 'Ticketing Cloud',
      presetId: 'emerald',
      primaryColor: '#16A34A',
      sidebarBgColor: '#15803D',
      sidebarTextColor: '#FFFFFF',
      sidebarActiveColor: '#22C55E',
      sidebarHoverColor: 'rgba(255,255,255,0.12)',
    },
    sidebarSettings: {
      style: 'dark',
      width: 248,
      defaultState: 'expanded',
      showLogo: true,
      showBusinessName: true,
      showTagline: true,
      itemSpacing: 'comfortable',
      activeAppearance: 'pill',
      textColor: '#FFFFFF',
      iconColor: '#DCFCE7',
    },
    portalBranding: {
      logoUrl: '',
      displayName: 'AskEva Support Portal',
      tagline: 'Fast, transparent customer support',
      primaryColor: '#16A34A',
      backgroundColor: '#F4F8F3',
      headerColor: '#FFFFFF',
      supportEmail: '',
      supportPhone: '',
      welcomeMessage: 'Raise a ticket, track live SLA status, or chat with our support team.',
      footerText: 'Powered by AskEva Ticketing Cloud',
      showLogo: true,
      showContactDetails: true,
    },
    ticketRaisingPolicies: {
      allowTicketCreation: true,
      requireCustomerLogin: false,
      allowGuestSubmission: true,
      enablePrioritySelection: true,
      enableAttachmentUploads: true,
      fields: {
        subject: 'required',
        description: 'required',
        category: 'required',
        priority: 'optional',
        attachment: 'optional',
        contactInfo: 'optional',
      },
      categories: [
        { id: 'cat-bug', name: 'Bug', active: true },
        { id: 'cat-tech', name: 'Technical Issue', active: true },
        { id: 'cat-query', name: 'General Query', active: true },
        { id: 'cat-feature', name: 'Feature Request', active: true },
        { id: 'cat-account', name: 'Account Issue', active: true },
        { id: 'cat-other', name: 'Other', active: true },
      ],
      maxAttachmentSizeMb: 10,
      allowedFileTypes: '.png,.jpg,.jpeg,.pdf,.txt,.log,.zip',
      preventDuplicateOpenTickets: false,
      creationAvailability: '24_7',
      instructions: 'Please include clear steps to reproduce or screenshots for faster resolution.',
    },
    ticketCancellationPolicies: {
      allowCustomerCancellation: true,
      allowedStatuses: ['new', 'assigned', 'in_progress', 'on_hold'],
      requireApproval: false,
      autoCancelWhenPermitted: true,
      reasonMandatory: true,
      allowCustomerRemarks: true,
      notifySupportOnRequest: true,
    },
    macros: SEED_MACROS,
  }
}

export const useFinanceStore = create(
  persist(
    (set, get) => ({
      platformFinance: SEED_PLATFORM_FINANCE,
      companyFinance: SEED_COMPANY_FINANCE,
      leads: SEED_LEADS,
      ticketSettings: {},

      getCompanyFinance: (companyId) =>
        get().companyFinance[companyId] || {
          monthly: [],
          transactions: [],
        },

      addCompanyTransaction: (
        companyId,
        { description, type, category, amount, status = 'completed', date }
      ) => {
        const parsedAmount = Number(amount) || 0
        const newTx = {
          id: nextUid('cf', txSeq++),
          date: date || new Date().toISOString(),
          description: description.trim(),
          type,
          category: category || 'General',
          amount: parsedAmount,
          status,
        }
        set((state) => {
          const existing = state.companyFinance[companyId] || {
            monthly: SEED_COMPANY_FINANCE['comp-nexora'].monthly,
            transactions: [],
          }
          const updatedMonthly = existing.monthly.map((m, idx) => {
            if (idx !== existing.monthly.length - 1) return m
            return {
              ...m,
              income: type === 'income' ? m.income + parsedAmount : m.income,
              expense: type === 'expense' ? m.expense + parsedAmount : m.expense,
            }
          })
          return {
            companyFinance: {
              ...state.companyFinance,
              [companyId]: {
                monthly: updatedMonthly,
                transactions: [newTx, ...existing.transactions],
              },
            },
          }
        })
        useToastStore.getState().addToast({
          title: 'Transaction added',
          message: `${description.trim()} recorded.`,
          type: 'success',
        })
        return newTx
      },

      addPlatformExpense: ({ description, category, amount, status = 'completed', date }) => {
        const parsedAmount = Number(amount) || 0
        const newTx = {
          id: nextUid('pf', txSeq++),
          date: date || new Date().toISOString(),
          description: description.trim(),
          type: 'expense',
          category: category || 'Operations',
          amount: parsedAmount,
          status,
        }
        set((state) => {
          const monthly = state.platformFinance.monthly.map((m, idx) =>
            idx === state.platformFinance.monthly.length - 1
              ? { ...m, expenses: m.expenses + parsedAmount }
              : m
          )
          return {
            platformFinance: {
              ...state.platformFinance,
              monthly,
              transactions: [newTx, ...state.platformFinance.transactions],
            },
          }
        })
        useToastStore.getState().addToast({
          title: 'Platform expense added',
          message: `${description.trim()} logged.`,
          type: 'success',
        })
        return newTx
      },

      addLead: ({
        companyName,
        contactName,
        email,
        phone,
        plan = 'Pro',
        value,
        stage = 'Lead',
        notes = '',
      }) => {
        const lead = {
          id: nextUid('lead', leadSeq++),
          companyName: companyName.trim(),
          contactName: contactName.trim(),
          email: email.trim(),
          phone: phone?.trim() || '+91 98000 00000',
          plan,
          value:
            Number(value) ||
            (plan === 'Enterprise' ? 360000 : plan === 'Pro' ? 149000 : 54000),
          stage,
          ownerName: 'Aarav Mehta',
          createdAt: new Date().toISOString(),
          notes,
        }
        set((state) => ({ leads: [lead, ...state.leads] }))
        useToastStore.getState().addToast({
          title: 'Lead added',
          message: `${lead.companyName} added to ${stage}.`,
          type: 'success',
        })
        return lead
      },

      moveLeadStage: (leadId, toStage) => {
        set((state) => ({
          leads: state.leads.map((l) => (l.id === leadId ? { ...l, stage: toStage } : l)),
        }))
        useToastStore.getState().addToast({
          title: 'Lead stage updated',
          message: `Moved to ${toStage}.`,
          type: toStage === 'Won' ? 'success' : 'info',
        })
      },

      getJiraSettings: (companyId) =>
        get().jiraSettings[companyId] || {
          url: 'https://company.atlassian.net',
          email: '',
          apiToken: '',
          projectKey: 'ASK-JRA',
          autoPushApproved: false,
          connected: false,
          statusMapping: [
            { askEvaStatus: 'approval', jiraStatus: 'Ready for Dev' },
            { askEvaStatus: 'jira_dev', jiraStatus: 'In Development' },
            { askEvaStatus: 'resolved', jiraStatus: 'Done' },
          ],
        },

      updateJiraSettings: (companyId, updates) => {
        set((state) => ({
          jiraSettings: {
            ...state.jiraSettings,
            [companyId]: {
              ...get().getJiraSettings(companyId),
              ...updates,
            },
          },
        }))
        useToastStore.getState().addToast({
          title: 'Jira settings saved',
          message: 'Configuration updated for your workspace.',
          type: 'success',
        })
      },

      getTicketSettings: (companyId) => {
        const defaults = buildDefaultTicketSettings()
        const stored = get().ticketSettings[companyId] || {}
        return {
          ...defaults,
          ...stored,
          sla: { ...defaults.sla, ...(stored.sla || {}) },
          alerts: { ...defaults.alerts, ...(stored.alerts || {}) },
          notificationTemplates: {
            ...defaults.notificationTemplates,
            ...(stored.notificationTemplates || {}),
          },
          form: { ...defaults.form, ...(stored.form || {}) },
          assignment: { ...defaults.assignment, ...(stored.assignment || {}) },
          workflow: { ...defaults.workflow, ...(stored.workflow || {}) },
          webhook: { ...defaults.webhook, ...(stored.webhook || {}) },
          videoNote: { ...defaults.videoNote, ...(stored.videoNote || {}) },
          branding: { ...defaults.branding, ...(stored.branding || {}) },
        }
      },

      updateTicketSettings: (companyId, patch, toastTitle = 'Ticket settings saved') => {
        const current = get().getTicketSettings(companyId)
        set((state) => ({
          ticketSettings: {
            ...state.ticketSettings,
            [companyId]: {
              ...current,
              ...patch,
            },
          },
        }))
        if (toastTitle) {
          useToastStore.getState().addToast({
            title: toastTitle,
            type: 'success',
          })
        }
      },

      updateTenantSettingsGroup: (companyId, groupKey, patch, toastTitle) => {
        const current = get().getTicketSettings(companyId)
        const existingGroup = current[groupKey] || {}
        get().updateTicketSettings(
          companyId,
          { [groupKey]: { ...existingGroup, ...patch } },
          toastTitle
        )
      },

      resetTenantSettingsGroup: (companyId, groupKey, toastTitle = 'Settings reset to defaults') => {
        const defaults = buildDefaultTicketSettings()
        if (!defaults[groupKey]) return
        get().updateTicketSettings(
          companyId,
          { [groupKey]: defaults[groupKey] },
          toastTitle
        )
      },

      addMacro: (companyId, { title, replyBody, targetStatus, addTag }) => {
        const current = get().getTicketSettings(companyId)
        const macro = {
          id: nextUid('mac', macSeq++),
          companyId,
          title: title.trim(),
          replyBody: replyBody.trim(),
          targetStatus: targetStatus || '',
          addTag: addTag?.trim() || '',
        }
        get().updateTicketSettings(
          companyId,
          { macros: [macro, ...(current.macros || [])] },
          'Macro created'
        )
        return macro
      },

      addDepartment: (companyId, deptName) => {
        const clean = deptName?.trim()
        if (!clean) return []
        const current = get().getTicketSettings(companyId)
        const existing = current.departments || []
        if (existing.some((d) => d.toLowerCase() === clean.toLowerCase())) {
          return existing
        }
        const next = [...existing, clean]
        get().updateTicketSettings(companyId, { departments: next }, `Department "${clean}" added`)
        return next
      },

      addCategory: (companyId, catName) => {
        const clean = catName?.trim()
        if (!clean) return []
        const current = get().getTicketSettings(companyId)
        const existing = current.categories || ['Bug', 'Query', 'Feature Request', 'Billing']
        if (existing.some((c) => c.toLowerCase() === clean.toLowerCase())) {
          return existing
        }
        const next = [...existing, clean]
        get().updateTicketSettings(companyId, { categories: next }, `Category "${clean}" added`)
        return next
      },
    }),
    {
      name: FINANCE_STORAGE_KEY,
      version: 3,
      storage: getSafeStorage('local'),
      migrate: (persisted, version) => {
        if (version < 3) {
          return {
            platformFinance: SEED_PLATFORM_FINANCE,
            companyFinance: SEED_COMPANY_FINANCE,
            leads: SEED_LEADS,
            ticketSettings: persisted?.ticketSettings || {},
          }
        }
        return persisted
      },
      partialize: (state) => ({
        platformFinance: state.platformFinance,
        companyFinance: state.companyFinance,
        leads: state.leads,
        ticketSettings: state.ticketSettings,
      }),
    }
  )
)

registerCrossTabSync(FINANCE_STORAGE_KEY, useFinanceStore)
