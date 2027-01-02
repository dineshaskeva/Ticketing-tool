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

import { normalizeRole } from '@/utils/domain/permissions'
import { storageService, STORAGE_KEYS } from '@/store/storageService'
import {
  getSeedInternalAudit,
  getSeedInternalCustomers,
  getSeedInternalFollowups,
  getSeedInternalNotifications,
  getSeedInternalProducts,
} from '@/utils/entities/internalSupportUtils'
import {
  getDefaultIntegrations,
  getDefaultPlatformSettings,
  getSeedDepartments,
  getSeedInvoices,
  getSeedModuleUsage,
  getSeedMrrSeries,
  getSeedPaymentVerifications,
  getSeedPlans,
  getSeedPlatformAudit,
  getSeedPlatformLeads,
  getSeedSubscriptionRequests,
  getSeedSupportEmployees,
  getSeedTenants,
  getSeedTrialFeedback,
} from '@/utils/entities/platformUtils'
import { patchUsers } from '@/redux/slices/usersSlice'
import { patchPlatform } from '@/redux/slices/platformSlice'
import { patchTickets } from '@/redux/slices/ticketsSlice'
import { notificationsPatched } from '@/redux/slices/notificationsSlice'
import { patchFinance } from '@/redux/slices/financeSlice'
import { patchInternalSupport } from '@/redux/slices/internalSupportSlice'
import { permissionsPatched } from '@/redux/slices/permissionsSlice'
import { addToast } from '@/redux/slices/toastsSlice'

const SEED_ACCOUNTS = getSeedAccounts()
const SEED_COMPANIES = getSeedCompanies()
const SEED_COMPANY_FINANCE = getSeedCompanyFinance()
const SEED_COMPANY_PERMISSIONS = getSeedCompanyPermissions()
const SEED_KB_ARTICLES = getSeedKbArticles()
const SEED_LEADS = getSeedLeads()
const SEED_NOTIFICATIONS = getSeedNotifications()
const SEED_PLATFORM_FINANCE = getSeedPlatformFinance()
const SEED_USERS = getSeedUsers()
const SEED_INTERNAL_AUDIT = getSeedInternalAudit()
const SEED_INTERNAL_CUSTOMERS = getSeedInternalCustomers()
const SEED_INTERNAL_FOLLOWUPS = getSeedInternalFollowups()
const SEED_INTERNAL_NOTIFICATIONS = getSeedInternalNotifications()
const SEED_INTERNAL_PRODUCTS = getSeedInternalProducts()
const DEFAULT_INTEGRATIONS = getDefaultIntegrations()
const DEFAULT_PLATFORM_SETTINGS = getDefaultPlatformSettings()
const SEED_DEPARTMENTS = getSeedDepartments()
const SEED_INVOICES = getSeedInvoices()
const SEED_MODULE_USAGE = getSeedModuleUsage()
const SEED_MRR_SERIES = getSeedMrrSeries()
const SEED_PAYMENT_VERIFICATIONS = getSeedPaymentVerifications()
const SEED_PLANS = getSeedPlans()
const SEED_PLATFORM_AUDIT = getSeedPlatformAudit()
const SEED_PLATFORM_LEADS = getSeedPlatformLeads()
const SEED_SUBSCRIPTION_REQUESTS = getSeedSubscriptionRequests()
const SEED_SUPPORT_EMPLOYEES = getSeedSupportEmployees()
const SEED_TENANTS = getSeedTenants()
const SEED_TRIAL_FEEDBACK = getSeedTrialFeedback()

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
export const cleanDemoBusinessData = () => (dispatch) => {
  // 1. User & Company store: keep only SUPER_ADMIN account(s)
  dispatch(patchUsers((state) => ({
    companies: [],
    users: (state.users || []).filter((u) => normalizeRole(u.role, u.tier) === 'SUPER_ADMIN'),
    accounts: [],
    kbArticles: [],
  })))

  // 2. Platform store: preserve plans, settings, and industry catalog; clear demo business records
  dispatch(patchPlatform({
    planHistory: [],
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
  }))

  // 3. Ticket store: preserve cannedReplies & counters; clear demo tickets, messages, audit & approvals
  dispatch(patchTickets({
    tickets: [],
    messages: [],
    activityLog: [],
    approvals: [],
    activeViewers: {},
  }))

  // 4. Notification store: clear demo notifications
  dispatch(notificationsPatched({
    notifications: [],
  }))

  // 5. Finance & settings store: preserve businessHours, holidays, companyTicketSettings, macros
  dispatch(patchFinance({
    leads: [],
    companyFinance: {},
    platformFinance: {
      mrrHistory: [],
      invoices: [],
      payoutAccounts: [],
    },
  }))

  // 6. Internal Support store: preserve products catalog; clear demo enquiries, customers & follow-ups
  dispatch(patchInternalSupport({
    customers: [],
    tickets: [],
    messages: [],
    escalations: [],
    notifications: [],
    auditEvents: [],
  }))

  dispatch(addToast({
    title: 'Demo business data cleared',
    message:
      'Ready for fresh testing. Super Admin login, subscription plans, and platform settings were preserved.',
    type: 'success',
  }))

  return { ok: true }
}

/**
 * Explicit development-only reseed operation that merges missing non-ticket demo records
 * into existing stores using stable IDs.
 * - Preserves all existing user-created records
 * - Never inserts demo tickets, ticket messages, ticket activity logs, or escalations
 * - Never overwrites or clears existing tickets
 */
export const seedAllDemoData = () => (dispatch, getState) => {
  console.group('[ASKEVA Seed] seedAllDemoData() started')
  try {
    const before = {
      tenants: getState().platform.tenants.length,
      users: getState().users.users.length,
      companies: getState().users.companies.length,
      tickets: getState().tickets.tickets.length,
      notifications: getState().notifications.notifications.length,
      internalCustomers: getState().internalSupport.customers.length,
    }
    console.log('[ASKEVA Seed] Before store counts:', before)

    dispatch(patchUsers((s) => ({
      companies: mergeById(s.companies, SEED_COMPANIES),
      users: mergeUsers(s.users, SEED_USERS),
      accounts: mergeById(s.accounts, SEED_ACCOUNTS),
      kbArticles: mergeById(s.kbArticles, SEED_KB_ARTICLES),
    })))
    console.log('[ASKEVA Seed] Populated users:', {
      companies: getState().users.companies.length,
      users: getState().users.users.length,
      accounts: getState().users.accounts.length,
    })

    dispatch(permissionsPatched({
      companyPermissions: {
        ...SEED_COMPANY_PERMISSIONS,
        ...(getState().permissions.companyPermissions || {}),
      },
    }))
    console.log('[ASKEVA Seed] Populated permissions:', {
      companyPermissions: Object.keys(getState().permissions.companyPermissions || {}).length,
    })

    dispatch(patchPlatform((s) => ({
      // Demo businesses are not new, so they are not logged
      planHistory: s.planHistory || [],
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
    })))
    console.log('[ASKEVA Seed] Populated platform:', {
      tenants: getState().platform.tenants.length,
      plans: getState().platform.plans.length,
      invoices: getState().platform.invoices.length,
      leads: getState().platform.leads.length,
      subscriptionRequests: getState().platform.subscriptionRequests.length,
      paymentVerifications: getState().platform.paymentVerifications.length,
      supportTickets: getState().platform.supportTickets.length,
    })

    dispatch(notificationsPatched({
      notifications: mergeById(getState().notifications.notifications, SEED_NOTIFICATIONS),
    }))
    console.log('[ASKEVA Seed] Populated notifications:', {
      notifications: getState().notifications.notifications.length,
    })

    dispatch(patchFinance((s) => {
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
    }))
    console.log('[ASKEVA Seed] Populated finance:', {
      companyFinanceKeys: Object.keys(getState().finance.companyFinance || {}).length,
      leads: getState().finance.leads.length,
    })

    dispatch(patchInternalSupport((s) => ({
      products: mergeById(s.products, SEED_INTERNAL_PRODUCTS),
      customers: mergeById(s.customers, SEED_INTERNAL_CUSTOMERS),
      // Never insert demo internal support tickets/messages/escalations
      tickets: Array.isArray(s.tickets) ? s.tickets : [],
      messages: Array.isArray(s.messages) ? s.messages : [],
      escalations: Array.isArray(s.escalations) ? s.escalations : [],
      notifications: mergeById(s.notifications, SEED_INTERNAL_NOTIFICATIONS),
      auditEvents: mergeById(s.auditEvents, SEED_INTERNAL_AUDIT),
      followUps: mergeById(s.followUps, SEED_INTERNAL_FOLLOWUPS),
    })))
    console.log('[ASKEVA Seed] Populated internalSupport:', {
      products: getState().internalSupport.products.length,
      customers: getState().internalSupport.customers.length,
      followUps: getState().internalSupport.followUps.length,
      tickets: getState().internalSupport.tickets.length,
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

    dispatch(addToast({
      title: 'Non-ticket demo data loaded',
      message: `Verified in localStorage: ${persistedVerification.tenants} tenants, ${persistedVerification.users} users, ${persistedVerification.internalCustomers} internal customers (0 demo tickets).`,
      type: 'success',
    }))

    return {
      ok: true,
      before,
      persistedVerification,
      counts: {
        tenants: getState().platform.tenants.length,
        users: getState().users.users.length,
        tickets: getState().tickets.tickets.length,
        notifications: getState().notifications.notifications.length,
        internalCustomers: getState().internalSupport.customers.length,
        internalTickets: getState().internalSupport.tickets.length,
        supportTickets: getState().platform.supportTickets.length,
      },
    }
  } catch (err) {
    console.error('[ASKEVA Seed] Failed:', err)
    console.groupEnd()
    dispatch(addToast({
      title: 'Demo seed failed',
      message: err?.message || 'Unexpected error while populating demo data.',
      type: 'error',
    }))
    return { ok: false, error: err?.message || 'Unknown error' }
  }
}
