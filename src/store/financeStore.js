import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import {
  SEED_COMPANY_FINANCE,
  SEED_JIRA_SETTINGS,
  SEED_LEADS,
  SEED_PLATFORM_FINANCE,
} from '@/data/mockData'
import { getSafeStorage, nextUid, registerCrossTabSync } from '@/store/persistStorage'
import { useToastStore } from '@/store/toastStore'

let txSeq = 300
let leadSeq = 50
const FINANCE_STORAGE_KEY = 'askeva-finance'

export const useFinanceStore = create(
  persist(
    (set, get) => ({
      platformFinance: SEED_PLATFORM_FINANCE,
      companyFinance: SEED_COMPANY_FINANCE,
      leads: SEED_LEADS,
      jiraSettings: SEED_JIRA_SETTINGS,
      ticketSettings: {},

      getCompanyFinance: (companyId) =>
        get().companyFinance[companyId] || {
          monthly: SEED_COMPANY_FINANCE['comp-nexora'].monthly.map((m) => ({
            month: m.month,
            income: Math.round(m.income * 0.4),
            expense: Math.round(m.expense * 0.4),
          })),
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

      getTicketSettings: (companyId) =>
        get().ticketSettings[companyId] || {
          recentKeys: ['business_hours', 'sla_policies', 'alerts'],
          sla: { highHours: 4, mediumHours: 24, lowHours: 48, riskThresholdPct: 20 },
          alerts: {
            onTicketCreated: true,
            onAssigned: true,
            onInProgressCustomerMsg: true,
            onSlaAtRisk: true,
            onApprovalRequested: true,
            onResolved: true,
          },
          departments: ['Bug', 'Query', 'Feature Request', 'Billing'],
          form: {
            requireDescriptionMin10: true,
            defaultPriority: 'medium',
            maxAttachments: 3,
            allowWebPortal: true,
            allowWhatsApp: true,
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
        },

      updateTicketSettings: (companyId, patch, toastTitle = 'Ticket settings saved') => {
        set((state) => ({
          ticketSettings: {
            ...state.ticketSettings,
            [companyId]: {
              ...get().getTicketSettings(companyId),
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
    }),
    {
      name: FINANCE_STORAGE_KEY,
      storage: getSafeStorage('local'),
      partialize: (state) => ({
        platformFinance: state.platformFinance,
        companyFinance: state.companyFinance,
        leads: state.leads,
        jiraSettings: state.jiraSettings,
        ticketSettings: state.ticketSettings,
      }),
    }
  )
)

registerCrossTabSync(FINANCE_STORAGE_KEY, useFinanceStore)
