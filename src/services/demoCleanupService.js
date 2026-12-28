import { normalizeRole } from '@/services/permissions'
import { useFinanceStore } from '@/store/financeStore'
import { useInternalSupportStore } from '@/store/internalSupportStore'
import { useNotificationStore } from '@/store/notificationStore'
import { usePlatformStore } from '@/store/platformStore'
import { useTicketStore } from '@/store/ticketStore'
import { useToastStore } from '@/store/toastStore'
import { useUserStore } from '@/store/userStore'

/**
 * Safely clears seeded/demo business data across centralized stores for fresh end-to-end testing.
 * Preserves Super Admin login access, subscription plans & entitlements, platform settings,
 * permissions, and application defaults.
 */
export function cleanDemoBusinessData() {
  // 1. User & Company store: keep only SUPER_ADMIN account(s)
  useUserStore.setState((state) => ({
    companies: [],
    users: (state.users || []).filter((u) => normalizeRole(u.role, u.tier) === 'SUPER_ADMIN'),
    accounts: [],
    kbArticles: [],
  }))

  // 2. Platform store: preserve plans, settings, and industry catalog; clear demo business records
  usePlatformStore.setState({
    tenants: [],
    invoices: [],
    leads: [],
    subscriptionRequests: [],
    paymentVerifications: [],
    trialFeedbacks: [],
    supportEmployees: [],
    supportTickets: [],
    auditLogs: [],
    moduleUsage: {},
    mrrSeries: [],
  })

  // 3. Ticket store: preserve cannedReplies & counters; clear demo tickets, messages, audit & approvals
  useTicketStore.setState({
    tickets: [],
    messages: [],
    activityLog: [],
    approvals: [],
    activeViewers: {},
  })

  // 4. Notification store: clear demo notifications
  useNotificationStore.setState({
    notifications: [],
  })

  // 5. Finance & settings store: preserve businessHours, holidays, companyTicketSettings, macros
  useFinanceStore.setState({
    leads: [],
    companyFinance: {},
    platformFinance: {
      mrrHistory: [],
      invoices: [],
      payoutAccounts: [],
    },
  })

  // 6. Internal Support store: preserve products catalog; clear demo enquiries, customers & follow-ups
  useInternalSupportStore.setState({
    customers: [],
    tickets: [],
    messages: [],
    escalations: [],
    notifications: [],
    auditEvents: [],
  })

  useToastStore.getState().addToast({
    title: 'Demo business data cleared',
    message:
      'Ready for fresh testing. Super Admin login, subscription plans, and platform settings were preserved.',
    type: 'success',
  })

  return { ok: true }
}
