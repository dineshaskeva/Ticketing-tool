import { getSeedCompanies } from '@/utils/entities/companyUtils'
import {
  getSeedCompanyFinance,
  getSeedLeads,
  getSeedPlatformFinance,
} from '@/utils/entities/financeUtils'
import { getSeedNotifications } from '@/utils/entities/notificationUtils'
import { getSeedCompanyPermissions } from '@/utils/entities/permissionUtils'
import { getSeedKbArticles } from '@/utils/entities/settingsUtils'
import { getSeedAccounts, getSeedUsers } from '@/utils/entities/userUtils'

const SEED_ACCOUNTS = getSeedAccounts()
const SEED_COMPANIES = getSeedCompanies()
const SEED_COMPANY_FINANCE = getSeedCompanyFinance()
const SEED_COMPANY_PERMISSIONS = getSeedCompanyPermissions()
const SEED_KB_ARTICLES = getSeedKbArticles()
const SEED_LEADS = getSeedLeads()
const SEED_NOTIFICATIONS = getSeedNotifications()
const SEED_PLATFORM_FINANCE = getSeedPlatformFinance()
const SEED_USERS = getSeedUsers()
import { normalizeRole } from '@/utils/domain/permissions'
import { storageService, STORAGE_KEYS } from '@/utils/storage/storageService'
import { useFinanceStore } from '@/store/financeStore'
import {
  SEED_INTERNAL_AUDIT,
  SEED_INTERNAL_CUSTOMERS,
  SEED_INTERNAL_FOLLOWUPS,
  SEED_INTERNAL_NOTIFICATIONS,
  SEED_INTERNAL_PRODUCTS,
  useInternalSupportStore,
} from '@/store/internalSupportStore'
import { useNotificationStore } from '@/store/notificationStore'
import { usePermissionStore } from '@/store/permissionStore'
import {
  DEFAULT_INTEGRATIONS,
  DEFAULT_PLATFORM_SETTINGS,
  SEED_DEPARTMENTS,
  SEED_INVOICES,
  SEED_MODULE_USAGE,
  SEED_MRR_SERIES,
  SEED_PAYMENT_VERIFICATIONS,
  SEED_PLANS,
  SEED_PLATFORM_AUDIT,
  SEED_PLATFORM_LEADS,
  SEED_SUBSCRIPTION_REQUESTS,
  SEED_SUPPORT_EMPLOYEES,
  SEED_TENANTS,
  SEED_TRIAL_FEEDBACK,
  usePlatformStore,
} from '@/store/platformStore'
import { useTicketStore } from '@/store/ticketStore'
import { useToastStore } from '@/store/toastStore'
import { useUserStore } from '@/store/userStore'

function mergeById(existing = [], seeds = []) {
  const list = Array.isArray(existing) ? existing : []
  const seen = new Set(list.map((item) => item?.id).filter(Boolean))
  const additions = (seeds || []).filter((item) => item?.id && !seen.has(item.id))
  return [...list, ...additions]
}

function mergeUsers(existing = [], seeds = []) {
  const list = Array.isArray(existing) ? existing : []
  const seenIds = new Set(list.map((u) => u?.id).filter(Boolean))
  const seenEmails = new Set(list.map((u) => (u?.email || '').toLowerCase()).filter(Boolean))
  const additions = (seeds || []).filter(
    (u) => u?.id && !seenIds.has(u.id) && !seenEmails.has((u.email || '').toLowerCase())
  )
  return [...list, ...additions]
}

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

/**
 * Explicit development-only reseed operation that merges missing non-ticket demo records
 * into existing stores using stable IDs.
 * - Preserves all existing user-created records
 * - Never inserts demo tickets, ticket messages, ticket activity logs, or escalations
 * - Never overwrites or clears existing tickets
 */
export function seedAllDemoData() {
  console.group('[ASKEVA Seed] seedAllDemoData() started')
  try {
    const before = {
      tenants: usePlatformStore.getState().tenants.length,
      users: useUserStore.getState().users.length,
      companies: useUserStore.getState().companies.length,
      tickets: useTicketStore.getState().tickets.length,
      notifications: useNotificationStore.getState().notifications.length,
      internalCustomers: useInternalSupportStore.getState().customers.length,
    }
    console.log('[ASKEVA Seed] Before store counts:', before)

    useUserStore.setState((s) => ({
      companies: mergeById(s.companies, SEED_COMPANIES),
      users: mergeUsers(s.users, SEED_USERS),
      accounts: mergeById(s.accounts, SEED_ACCOUNTS),
      kbArticles: mergeById(s.kbArticles, SEED_KB_ARTICLES),
    }))
    console.log('[ASKEVA Seed] Populated useUserStore:', {
      companies: useUserStore.getState().companies.length,
      users: useUserStore.getState().users.length,
      accounts: useUserStore.getState().accounts.length,
    })

    usePermissionStore.setState((s) => ({
      companyPermissions: {
        ...SEED_COMPANY_PERMISSIONS,
        ...(s.companyPermissions || {}),
      },
    }))
    console.log('[ASKEVA Seed] Populated usePermissionStore:', {
      companyPermissions: Object.keys(usePermissionStore.getState().companyPermissions || {}).length,
    })

    usePlatformStore.setState((s) => ({
      plans: mergeById(
        s.plans,
        SEED_PLANS.map((p) => ({ status: 'active', ...p }))
      ),
      tenants: mergeById(s.tenants, SEED_TENANTS),
      invoices: mergeById(s.invoices, SEED_INVOICES),
      leads: mergeById(s.leads, SEED_PLATFORM_LEADS),
      subscriptionRequests: mergeById(s.subscriptionRequests, SEED_SUBSCRIPTION_REQUESTS),
      paymentVerifications: mergeById(s.paymentVerifications, SEED_PAYMENT_VERIFICATIONS),
      trialFeedbacks: mergeById(s.trialFeedbacks, SEED_TRIAL_FEEDBACK),
      supportEmployees: mergeById(s.supportEmployees, SEED_SUPPORT_EMPLOYEES),
      // Never insert demo platform support tickets
      supportTickets: Array.isArray(s.supportTickets) ? s.supportTickets : [],
      auditLogs: mergeById(s.auditLogs, SEED_PLATFORM_AUDIT),
      mrrSeries:
        Array.isArray(s.mrrSeries) && s.mrrSeries.length > 0 ? s.mrrSeries : SEED_MRR_SERIES,
      industries: Array.from(new Set([...(s.industries || []), ...SEED_DEPARTMENTS])),
      settings: s.settings || DEFAULT_PLATFORM_SETTINGS,
      integrations: mergeById(s.integrations, DEFAULT_INTEGRATIONS),
      moduleUsage: {
        ...SEED_MODULE_USAGE,
        ...(s.moduleUsage || {}),
      },
    }))
    console.log('[ASKEVA Seed] Populated usePlatformStore:', {
      tenants: usePlatformStore.getState().tenants.length,
      plans: usePlatformStore.getState().plans.length,
      invoices: usePlatformStore.getState().invoices.length,
      leads: usePlatformStore.getState().leads.length,
      subscriptionRequests: usePlatformStore.getState().subscriptionRequests.length,
      paymentVerifications: usePlatformStore.getState().paymentVerifications.length,
      supportTickets: usePlatformStore.getState().supportTickets.length,
    })

    useNotificationStore.setState((s) => ({
      notifications: mergeById(s.notifications, SEED_NOTIFICATIONS),
    }))
    console.log('[ASKEVA Seed] Populated useNotificationStore:', {
      notifications: useNotificationStore.getState().notifications.length,
    })

    useFinanceStore.setState((s) => {
      const mergedCompanyFinance = { ...(s.companyFinance || {}) }
      Object.entries(SEED_COMPANY_FINANCE).forEach(([cid, seedData]) => {
        if (!mergedCompanyFinance[cid]) {
          mergedCompanyFinance[cid] = seedData
        }
      })
      return {
        platformFinance:
          s.platformFinance?.mrrHistory?.length > 0
            ? s.platformFinance
            : SEED_PLATFORM_FINANCE,
        companyFinance: mergedCompanyFinance,
        leads: mergeById(s.leads, SEED_LEADS),
      }
    })
    console.log('[ASKEVA Seed] Populated useFinanceStore:', {
      companyFinanceKeys: Object.keys(useFinanceStore.getState().companyFinance || {}).length,
      leads: useFinanceStore.getState().leads.length,
    })

    useInternalSupportStore.setState((s) => ({
      products: mergeById(s.products, SEED_INTERNAL_PRODUCTS),
      customers: mergeById(s.customers, SEED_INTERNAL_CUSTOMERS),
      // Never insert demo internal support tickets/messages/escalations
      tickets: Array.isArray(s.tickets) ? s.tickets : [],
      messages: Array.isArray(s.messages) ? s.messages : [],
      escalations: Array.isArray(s.escalations) ? s.escalations : [],
      notifications: mergeById(s.notifications, SEED_INTERNAL_NOTIFICATIONS),
      auditEvents: mergeById(s.auditEvents, SEED_INTERNAL_AUDIT),
      followUps: mergeById(s.followUps, SEED_INTERNAL_FOLLOWUPS),
    }))
    console.log('[ASKEVA Seed] Populated useInternalSupportStore:', {
      products: useInternalSupportStore.getState().products.length,
      customers: useInternalSupportStore.getState().customers.length,
      followUps: useInternalSupportStore.getState().followUps.length,
      tickets: useInternalSupportStore.getState().tickets.length,
    })

    const persistedVerification = {
      users: storageService.read(STORAGE_KEYS.USERS)?.state?.users?.length ?? 0,
      tenants: storageService.read(STORAGE_KEYS.TENANTS)?.state?.tenants?.length ?? 0,
      tickets: storageService.read(STORAGE_KEYS.TICKETS)?.state?.tickets?.length ?? 0,
      notifications: storageService.read(STORAGE_KEYS.NOTIFICATIONS)?.state?.notifications?.length ?? 0,
      settings: Object.keys(storageService.read(STORAGE_KEYS.SETTINGS)?.state?.companyFinance || {}).length,
      permissions: Object.keys(storageService.read(STORAGE_KEYS.PERMISSIONS)?.state?.companyPermissions || {}).length,
      internalCustomers: storageService.read(STORAGE_KEYS.INTERNAL_SUPPORT)?.state?.customers?.length ?? 0,
    }
    console.log('[ASKEVA Seed] Verified localStorage read-back counts:', persistedVerification)
    console.groupEnd()

    useToastStore.getState().addToast({
      title: 'Non-ticket demo data loaded',
      message: `Verified in localStorage: ${persistedVerification.tenants} tenants, ${persistedVerification.users} users, ${persistedVerification.internalCustomers} internal customers (0 demo tickets).`,
      type: 'success',
    })

    return {
      ok: true,
      before,
      persistedVerification,
      counts: {
        tenants: usePlatformStore.getState().tenants.length,
        users: useUserStore.getState().users.length,
        tickets: useTicketStore.getState().tickets.length,
        notifications: useNotificationStore.getState().notifications.length,
        internalCustomers: useInternalSupportStore.getState().customers.length,
        internalTickets: useInternalSupportStore.getState().tickets.length,
        supportTickets: usePlatformStore.getState().supportTickets.length,
      },
    }
  } catch (err) {
    console.error('[ASKEVA Seed] Failed:', err)
    console.groupEnd()
    useToastStore.getState().addToast({
      title: 'Demo seed failed',
      message: err?.message || 'Unexpected error while populating demo data.',
      type: 'error',
    })
    return { ok: false, error: err?.message || 'Unknown error' }
  }
}
