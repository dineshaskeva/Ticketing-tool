import dayjs from 'dayjs'
import { getCycleDays, getRenewedUntil } from '@/services/tenantService'
import { FREE_TRIAL_OPTION } from '@/data/leads'
import { createSlice } from '@reduxjs/toolkit'
import {
  getDefaultIntegrations,
  getDefaultPlatformSettings,
  getDefaultTicketingModules,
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
  getSeedSupportTickets,
  getSeedTenants,
  getSeedTrialFeedback,
} from '@/utils/entities/platformUtils'
import { getTenantEntitlements } from '@/services/entitlementService'
import { BUSINESS_CATEGORY, isIntegrationIncluded, isSameIntegration } from '@/utils/entities/integrationUtils'
import { normalizeRole } from '@/utils/domain/permissions'
import { getPlanChanges } from '@/utils/entities/planChanges'
import { createHistoryEntry, createPlanEditEntry, getHistoryEntries } from '@/utils/entities/planHistory'
import { upgradeSavedPlan } from '@/utils/entities/planUtils'
import { createUser, patchUsers, updateUser } from '@/redux/slices/usersSlice'
import { initCompanyPermissions } from '@/redux/slices/permissionsSlice'
import { addNotification } from '@/redux/slices/notificationsSlice'
import { addToast } from '@/redux/slices/toastsSlice'
import { formatDate } from '@/utils/helpers/formatters'
import { nextUid, STORAGE_KEYS } from '@/store/storageService'

const DEFAULT_INTEGRATIONS = getDefaultIntegrations()
const DEFAULT_PLATFORM_SETTINGS = getDefaultPlatformSettings()
const DEFAULT_TICKETING_MODULES = getDefaultTicketingModules()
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
const SEED_SUPPORT_TICKETS = getSeedSupportTickets()
const SEED_TENANTS = getSeedTenants()
const SEED_TRIAL_FEEDBACK = getSeedTrialFeedback()

let planSeq = 10
let ticketSeq = 10
let auditSeq = 20
let leadSeq = 20
let historySeq = 1
let invSeq = 100

const nowTimestamp = () =>
  new Date().toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  })

const platformSlice = createSlice({
  name: 'platform',
  initialState: {
    plans: SEED_PLANS.map((p) => ({ status: 'active', ...p })),
    tenants: SEED_TENANTS,
    invoices: SEED_INVOICES,
    leads: SEED_PLATFORM_LEADS,
    subscriptionRequests: SEED_SUBSCRIPTION_REQUESTS,
    paymentVerifications: SEED_PAYMENT_VERIFICATIONS,
    integrationRequests: [],
    planHistory: [],
    trialFeedbacks: SEED_TRIAL_FEEDBACK,
    supportEmployees: SEED_SUPPORT_EMPLOYEES,
    supportTickets: SEED_SUPPORT_TICKETS,
    auditLogs: SEED_PLATFORM_AUDIT,
    mrrSeries: SEED_MRR_SERIES,
    industries: SEED_DEPARTMENTS,
    settings: DEFAULT_PLATFORM_SETTINGS,
    integrations: DEFAULT_INTEGRATIONS,
    moduleUsage: SEED_MODULE_USAGE,
  },
  reducers: {
    platformPatched: (state, action) => {
      Object.assign(state, action.payload)
    },
  },
})

export const { platformPatched } = platformSlice.actions

const stampHistory = (entries, by) =>
  entries.map((entry) => ({ ...entry, id: nextUid('hist', historySeq++), at: new Date().toISOString(), by }))

/**
 * Merge changes into this slice. Accepts an object, or a function of the current slice state.
 * Plan changes of businesses are added to `planHistory` here, so no action can forget to.
 * A patch with its own `planHistory` is left alone. `by` is who made the change, by default the signed-in user.
 */
export const patchPlatform = (update, { by } = {}) => (dispatch, getState) => {
  const { platform, auth } = getState()
  let patch = typeof update === 'function' ? update(platform) : update
  if (patch.tenants && patch.tenants !== platform.tenants && !patch.planHistory) {
    const entries = getHistoryEntries(platform.tenants, patch.tenants, platform.plans)
    if (entries.length) {
      const author = by || auth.currentUser?.name || 'System'
      patch = { ...patch, planHistory: [...stampHistory(entries, author), ...(platform.planHistory || [])] }
    }
  }
  dispatch(platformPatched(patch))
}

const syncTenantToUsers = (tenant) => (dispatch, getState) => {
  const userState = getState().users
  const exists = userState.companies.some((c) => c.id === tenant.id)
  if (exists) {
    dispatch(patchUsers({
      companies: userState.companies.map((c) => (c.id === tenant.id ? { ...c, ...tenant } : c)),
    }))
  } else {
    dispatch(patchUsers({
      companies: [tenant, ...userState.companies],
    }))
  }
}

export const logAudit =
  (actor, role, action, context = 'Platform') =>
  (dispatch) => {
    const entry = {
      id: nextUid('aud', auditSeq++),
      timestamp: nowTimestamp(),
      actor,
      role,
      action,
      context,
    }
    dispatch(patchPlatform((s) => ({ auditLogs: [entry, ...s.auditLogs] })))
  }

export const addAuditLog =
  ({ actor, role, action, detail }) =>
  (dispatch) => {
    dispatch(logAudit(actor, role, action, detail || 'Platform'))
  }

export const recordModuleAccess =
  (tenantId, moduleName) =>
  (dispatch) => {
    if (!tenantId || tenantId === 'platform' || !moduleName) return
    dispatch(patchPlatform((s) => {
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
    }))
  }

export const addTenant =
  ({
    name,
    industry,
    contactPerson,
    contactEmail,
    ownerName,
    ownerEmail,
    password = '',
    phone,
    ownerPhone,
    gstin,
    website,
    location,
    address = '',
    city = '',
    state = '',
    country = '', // empty when only `location` is known
    pincode = '',
    planId,
    status = 'trial', // 'trial', 'active' or 'pending' (waiting for payment)
    startDate, // 'YYYY-MM-DD'; today when left out
    expiryDate, // 'YYYY-MM-DD'; 14 days for a trial, else 30 days, when left out
    durationMonths = 1,
    cycle = 'Monthly',
    silent = false, // true when the caller shows its own success message
  }) =>
  (dispatch, getState) => {
    const cleanName = name?.trim()
    const cleanEmail = ownerEmail?.trim().toLowerCase()
    if (!cleanName || !ownerName?.trim() || !cleanEmail) {
      return { ok: false, error: 'Organization name, Business Owner name, and email are required.' }
    }
  
    const dupTenant = getState().platform.tenants.find(
      (t) => t.name.toLowerCase() === cleanName.toLowerCase()
    )
    if (dupTenant) {
      return { ok: false, error: `An organization named "${cleanName}" already exists.` }
    }
  
    const dupUser = getState().users.users.find((u) => u.email.toLowerCase() === cleanEmail)
    if (dupUser) {
      return { ok: false, error: `A user with email "${cleanEmail}" already exists.` }
    }
  
    const plan = getState().platform.plans.find((p) => p.id === planId) || getState().platform.plans[1] || getState().platform.plans[0]
    const slug = `/${cleanName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}`
    const nowIso = new Date().toISOString()
    const isTrial = status === 'trial'
    const isPending = status === 'pending'
    const startIso = startDate ? new Date(`${startDate}T00:00:00`).toISOString() : nowIso
    const endIso = expiryDate
      ? new Date(`${expiryDate}T00:00:00`).toISOString()
      : new Date(Date.now() + (isTrial ? 14 : 30) * 86400000).toISOString()
    const planLabel = isTrial ? '14-day trial' : `${plan?.name || 'Growth'}${isPending ? ', pending' : ''}`
  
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
      address: address.trim(),
      city: city.trim(),
      state: state.trim(),
      country,
      pincode: pincode.trim(),
      timezone: 'Asia/Kolkata',
      currency: 'INR',
      gstin: gstin?.trim() || 'PENDING',
      website: website?.trim() || '',
      planId: plan?.id || 'plan-growth',
      plan: plan?.name || 'Growth',
      status,
      trialStartedAt: isTrial ? startIso : null,
      trialEndsAt: isTrial ? endIso : null,
      billingCycle: durationMonths === 12 ? 'Annual' : 'Monthly',
      durationMonths: isTrial ? undefined : durationMonths,
      subscriptionStartedAt: isTrial ? null : startIso,
      renewalDate: expiryDate || endIso.slice(0, 10),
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
  
    // Create Business Owner login in the users slice (password hashed, never plaintext)
    const ownerRes = dispatch(createUser(
      {
        name: ownerName.trim(),
        email: cleanEmail,
        phone: ownerPhone?.trim() || phone?.trim() || '+91 98000 00000',
        password,
        role: 'BUSINESS_OWNER',
        companyId: tenant.id,
      },
      { role: 'SUPER_ADMIN' },
      { silent }
    ))
    if (!ownerRes.ok) {
      return ownerRes
    }
  
    dispatch(patchPlatform((s) => ({
      tenants: [tenant, ...s.tenants],
      // Only a paid, active plan has an invoice
      invoices: isTrial || isPending
        ? s.invoices
        : [
            {
              id: nextUid('EVA-SAAS', invSeq++),
              tenantId: tenant.id,
              business: tenant.name,
              plan: tenant.plan,
              cycle: durationMonths === 12 ? 'Annual' : cycle,
              amount: (durationMonths === 12 && plan?.annualPrice) || (plan?.monthlyPrice || 0) * durationMonths,
              date: nowIso.slice(0, 10),
              status: 'Paid',
            },
            ...s.invoices,
          ],
    })))
  
    dispatch(syncTenantToUsers(tenant))
    dispatch(initCompanyPermissions(tenant.id))
  
    dispatch(logAudit(
      'Platform Super Admin',
      'SUPER_ADMIN',
      `Onboarded organization ${tenant.name} & Business Owner ${cleanEmail} (${planLabel})`,
      tenant.name
    ))
  
    dispatch(addNotification({
      companyId: 'platform',
      roleTarget: ['SUPER_ADMIN'],
      title: 'New Business Created',
      message: `${tenant.name} onboarded (${planLabel}) with Business Owner ${ownerName.trim()}.`,
    }))
    dispatch(addNotification({
      companyId: tenant.id,
      roleTarget: ['BUSINESS_OWNER'],
      title: 'Business Owner Account Created',
      message: `Welcome to ${tenant.name}! Your ${isTrial ? '14-day free trial' : `${tenant.plan} plan`} ${isPending ? 'will start once payment is confirmed' : 'is now active'}.`,
    }))
  
    if (!silent) dispatch(addToast({
      title: 'Organization onboarded',
      message: `${tenant.name} created with Business Owner login (${cleanEmail}).`,
      type: 'success',
    }))
  
    return { ok: true, tenant, owner: ownerRes.user }
  }

/** The Business Owner login of a business. */
export const selectBusinessOwner = (state, tenant) => {
  const owners = state.users.users.filter(
    (u) => u.companyId === tenant.id && normalizeRole(u.role, u.tier) === 'BUSINESS_OWNER'
  )
  return owners.find((u) => u.email.toLowerCase() === tenant.ownerEmail?.toLowerCase()) || owners[0]
}

/** Save changes to a business. `ownerPatch` also updates the login of its owner. */
export const updateTenant =
  (tenantId, patch, ownerPatch) =>
  (dispatch, getState) => {
    const current = getState().platform.tenants.find((x) => x.id === tenantId)
    if (!current) return { ok: false, error: 'Organization not found.' }
  
    if (patch.name && patch.name.trim().toLowerCase() !== current.name.toLowerCase()) {
      const dup = getState().platform.tenants.find(
        (x) => x.id !== tenantId && x.name.toLowerCase() === patch.name.trim().toLowerCase()
      )
      if (dup) return { ok: false, error: `Organization "${patch.name.trim()}" already exists.` }
    }

    const owner = ownerPatch && selectBusinessOwner(getState(), current)
    if (ownerPatch?.email) {
      const isTaken = getState().users.users.some(
        (u) => u.id !== owner?.id && u.email.toLowerCase() === ownerPatch.email
      )
      if (isTaken) return { ok: false, error: `A user with email "${ownerPatch.email}" already exists.` }
    }
  
    const plan = patch.planId
      ? getState().platform.plans.find((p) => p.id === patch.planId)
      : getState().platform.plans.find((p) => p.id === current.planId)
  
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
  
    dispatch(patchPlatform((s) => ({
      tenants: s.tenants.map((x) => (x.id === tenantId ? updated : x)),
    })))
    dispatch(syncTenantToUsers(updated))
    if (owner) dispatch(updateUser(owner.id, ownerPatch))
  
    dispatch(logAudit(
      'Platform Super Admin',
      'SUPER_ADMIN',
      `Updated organization details for ${updated.name}`,
      updated.name
    ))
    dispatch(addToast({
      title: 'Organization updated',
      message: `${updated.name} details saved.`,
      type: 'success',
    }))
    return { ok: true, tenant: updated }
  }

/** Suspend a tenant, or reactivate a suspended one. `reason` is needed to suspend. */
export const toggleTenantStatus =
  (tenantId, reason = '') =>
  (dispatch, getState) => {
    const t = getState().platform.tenants.find((x) => x.id === tenantId)
    if (!t) return
    const isSuspending = t.status !== 'suspended'
    const suspendReason = reason.trim()
    if (isSuspending && !suspendReason) return
    const nextStatus = isSuspending ? 'suspended' : t.statusBeforeSuspend || 'active'
    const updated = {
      ...t,
      status: nextStatus,
      statusBeforeSuspend: isSuspending ? t.status : undefined,
      suspendReason: isSuspending ? suspendReason : undefined,
      suspendedAt: isSuspending ? new Date().toISOString() : undefined,
    }
    dispatch(patchPlatform((s) => ({
      tenants: s.tenants.map((x) => (x.id === tenantId ? updated : x)),
    })))
    dispatch(syncTenantToUsers(updated))
  
    dispatch(logAudit(
      'Platform Super Admin',
      'SUPER_ADMIN',
      isSuspending ? `Suspended tenant ${t.name}. Reason: ${suspendReason}` : `Reactivated tenant ${t.name}`,
      t.name
    ))
    dispatch(addNotification({
      companyId: 'platform',
      roleTarget: ['SUPER_ADMIN'],
      title: `Tenant ${nextStatus === 'suspended' ? 'Suspended' : 'Reactivated'}`,
      message: `${t.name} status changed to ${nextStatus}.`,
    }))
    dispatch(addToast({
      title: nextStatus === 'suspended' ? 'Tenant suspended' : 'Tenant reactivated',
      message: `${t.name} is now ${nextStatus}.`,
      type: nextStatus === 'suspended' ? 'warning' : 'success',
    }))
  }

const getToday = () => dayjs().format('YYYY-MM-DD')

/** The tenant after it moves to a plan. Also clears any scheduled change. */
const withPlan = (tenant, plan, { billingCycle, renewalDate, startedAt }) => ({
  ...tenant,
  planId: plan.id,
  plan: plan.name,
  billingCycle,
  scheduledPlanId: null,
  scheduledPlanName: null,
  scheduledDate: null,
  scheduledBillingCycle: null,
  maxDepartments: plan.maxDepartments,
  maxAgents: plan.maxAgents,
  maxQueues: plan.maxQueues,
  maxTickets: plan.maxTicketsPerMonth,
  maxTicketsPerMonth: plan.maxTicketsPerMonth,
  maxMessagesPerMonth: plan.maxMessagesPerMonth,
  status: tenant.status === 'trial' ? 'active' : tenant.status,
  subscriptionStartedAt: tenant.subscriptionStartedAt || startedAt,
  renewalDate,
})

/**
 * Move every business whose scheduled date has come to its new plan.
 * A suspended business waits until it is reactivated.
 */
export const applyScheduledPlans = () => (dispatch, getState) => {
  const { tenants, plans } = getState().platform
  const today = getToday()

  tenants.forEach((t) => {
    if (!t.scheduledPlanId || !t.scheduledDate || t.status === 'suspended') return
    const plan = plans.find((p) => p.id === t.scheduledPlanId)
    if (!plan || t.scheduledDate.slice(0, 10) > today) return

    const billingCycle = t.scheduledBillingCycle || t.billingCycle || 'Monthly'
    // Count from the scheduled date, even if nobody opened the app that day
    let renewal = dayjs(t.scheduledDate.slice(0, 10))
    do renewal = renewal.add(getCycleDays(billingCycle), 'day')
    while (renewal.format('YYYY-MM-DD') <= today)

    const updated = withPlan(t, plan, {
      billingCycle,
      renewalDate: renewal.format('YYYY-MM-DD'),
      startedAt: new Date(t.scheduledDate).toISOString(),
    })
    dispatch(patchPlatform((s) => ({
      tenants: s.tenants.map((x) => (x.id === t.id ? updated : x)),
    }), { by: 'System (scheduled)' }))
    dispatch(syncTenantToUsers(updated))
    dispatch(logAudit('System', 'SYSTEM', `Scheduled plan change applied: ${t.name} moved to ${plan.name}`, t.name))
    dispatch(addNotification({
      companyId: 'platform',
      roleTarget: ['SUPER_ADMIN'],
      title: 'Scheduled plan applied',
      message: `${t.name} moved to ${plan.name}. Next renewal is ${formatDate(updated.renewalDate)}.`,
    }))
    dispatch(addNotification({
      companyId: t.id,
      roleTarget: ['BUSINESS_OWNER'],
      title: 'Your plan has changed',
      message: `You are now on the ${plan.name} plan. Next renewal is ${formatDate(updated.renewalDate)}.`,
    }))
  })
}

export const assignTenantPlan =
  (tenantId, planId, options = {}) =>
  (dispatch, getState) => {
    const t = getState().platform.tenants.find((x) => x.id === tenantId)
    const p = getState().platform.plans.find((x) => x.id === planId)
    if (!t || !p) return
    const billingCycle = options.billingCycle || t.billingCycle || 'Monthly'
    if (options.scheduleAtRenewal) {
      const renewalDate = (t.renewalDate || dayjs().add(30, 'day').format('YYYY-MM-DD')).slice(0, 10)
      // An expired trial has an old date, so its plan starts today
      const scheduledDate = renewalDate < getToday() ? getToday() : renewalDate
      const updated = {
        ...t,
        scheduledPlanId: planId,
        scheduledPlanName: p.name,
        scheduledDate,
        scheduledBillingCycle: billingCycle,
      }
      dispatch(patchPlatform((s) => ({
        tenants: s.tenants.map((x) => (x.id === tenantId ? updated : x)),
      })))
      dispatch(syncTenantToUsers(updated))
      dispatch(logAudit(
        'Platform Super Admin',
        'SUPER_ADMIN',
        `Scheduled plan change to ${p.name} for ${t.name} on ${formatDate(scheduledDate)}`,
        t.name
      ))
      dispatch(addToast({
        title: 'Plan change scheduled',
        message: `${t.name} will switch to ${p.name} on ${formatDate(scheduledDate)}.`,
        type: 'info',
      }))
      return
    }
    const updated = withPlan(t, p, {
      billingCycle,
      renewalDate: options.isRenewal && t.planId === planId
        ? getRenewedUntil(t.renewalDate, billingCycle)
        : dayjs().add(getCycleDays(billingCycle), 'day').format('YYYY-MM-DD'),
      startedAt: new Date().toISOString(),
    })
    dispatch(patchPlatform((s) => ({
      tenants: s.tenants.map((x) => (x.id === tenantId ? updated : x)),
      subscriptionRequests: s.subscriptionRequests.map((r) =>
        r.tenantId === tenantId && r.requestedPlanId === planId && r.status === 'pending'
          ? { ...r, status: 'approved', reviewedAt: new Date().toISOString() }
          : r
      ),
    })))
    dispatch(syncTenantToUsers(updated))
    dispatch(logAudit(
      'Platform Super Admin',
      'SUPER_ADMIN',
      `Assigned plan ${p.name} (₹${p.monthlyPrice.toLocaleString('en-IN')}/mo) to ${t.name}`,
      t.name
    ))
    dispatch(addToast({
      title: 'Plan updated',
      message: `${t.name} assigned to ${p.name}.`,
      type: 'success',
    }))
  }

export const addLead =
  (leadData) =>
  (dispatch) => {
    if (!leadData.businessName?.trim() || !leadData.contactPerson?.trim() || !leadData.email?.trim() || !leadData.phone?.trim()) {
      return { ok: false, error: 'Business name, contact person, email, and phone number are required.' }
    }
    const lead = {
      id: nextUid('lead', leadSeq++),
      businessName: leadData.businessName.trim(),
      industry: leadData.industry || '',
      website: leadData.website?.trim() || '',
      contactPerson: leadData.contactPerson.trim(),
      designation: leadData.designation?.trim() || '',
      email: leadData.email.trim().toLowerCase(),
      phone: leadData.phone.trim(),
      leadSource: leadData.leadSource || 'Website',
      status: leadData.status || 'New',
      priority: leadData.priority || 'Medium',
      assignedToId: leadData.assignedToId || '',
      followUpDate: leadData.followUpDate || '',
      expectedUsers: Number(leadData.expectedUsers) || '',
      requiredChannels: leadData.requiredChannels || [],
      remarks: leadData.remarks?.trim() || '',
      convertedTenantId: null,
      createdAt: new Date().toISOString(),
    }
    dispatch(patchPlatform((s) => ({ leads: [lead, ...s.leads] })))
    dispatch(logAudit('Platform Super Admin', 'SUPER_ADMIN', `Added SaaS lead ${lead.businessName}`, 'Leads Pipeline'))
    dispatch(addToast({ title: 'Lead added', message: lead.businessName, type: 'success' }))
    return { ok: true, lead }
  }

export const updateLead =
  (leadId, patch) =>
  (dispatch) => {
    dispatch(patchPlatform((s) => ({
      leads: s.leads.map((l) => (l.id === leadId ? { ...l, ...patch } : l)),
    })))
    dispatch(logAudit('Platform Super Admin', 'SUPER_ADMIN', `Updated lead ${patch.businessName || leadId}`, 'Leads Pipeline'))
    dispatch(addToast({ title: 'Lead updated', message: 'Changes saved.', type: 'success' }))
  }

export const deleteLead =
  (leadId) =>
  (dispatch, getState) => {
    const target = getState().platform.leads.find((l) => l.id === leadId)
    dispatch(patchPlatform((s) => ({ leads: s.leads.filter((l) => l.id !== leadId) })))
    if (target) {
      dispatch(logAudit('Platform Super Admin', 'SUPER_ADMIN', `Deleted lead ${target.businessName}`, 'Leads Pipeline'))
    }
    dispatch(addToast({ title: 'Lead removed', message: target?.businessName || 'Lead deleted', type: 'info' }))
  }

/** `planId` is a plan, or 'trial' for the 14-day free trial (which runs on Growth). */
export const convertLeadToTenant =
  (leadId, { planId, industry, password = '' } = {}) =>
  (dispatch, getState) => {
    const lead = getState().platform.leads.find((l) => l.id === leadId)
    if (!lead) return { ok: false, error: 'Lead not found.' }
    if (lead.convertedTenantId) {
      return { ok: false, error: 'This lead has already been converted to a tenant.' }
    }
    // Without a password the owner's login would accept anything
    if (password.length < 6) return { ok: false, error: 'Password must be at least 6 characters.' }
    const isTrial = !planId || planId === FREE_TRIAL_OPTION.value
    const plans = getState().platform.plans
    const res = dispatch(addTenant({
      name: lead.businessName,
      industry: industry || lead.industry || 'SaaS & Cloud Solutions',
      ownerName: lead.contactPerson,
      ownerEmail: lead.email,
      password,
      phone: lead.phone,
      planId: isTrial ? (plans[1] || plans[0])?.id : planId,
      status: isTrial ? 'trial' : 'active',
      silent: true,
    }))
    if (!res.ok) return res
  
    dispatch(patchPlatform((s) => ({
      leads: s.leads.map((l) =>
        l.id === leadId
          ? { ...l, status: 'Converted', convertedTenantId: res.tenant.id }
          : l
      ),
    })))
    dispatch(logAudit(
      'Platform Super Admin',
      'SUPER_ADMIN',
      `Converted lead ${lead.businessName} to Business Owner (${isTrial ? '14-day trial' : res.tenant.plan})`,
      res.tenant.name
    ))
    return { ok: true, tenant: res.tenant, owner: res.owner }
  }

export const addPlan =
  (planData) =>
  (dispatch) => {
    const newPlan = {
      id: nextUid('plan', planSeq++),
      name: planData.name.trim(),
      tagline: planData.tagline?.trim() || '',
      monthlyPrice: Number(planData.monthlyPrice) || 0,
      annualPrice: Number(planData.annualPrice) || 0,
      annualBillingRule: planData.annualBillingRule || 'custom',
      annualFreeMonths: planData.annualFreeMonths ?? null,
      annualDiscountPercent: planData.annualDiscountPercent ?? null,
      status: planData.status === 'inactive' ? 'inactive' : 'active',
      maxDepartments: Number(planData.maxDepartments) || 3,
      maxAgents: Number(planData.maxAgents) || 10,
      maxQueues: Number(planData.maxQueues) || 3,
      maxTicketsPerMonth: Number(planData.maxTicketsPerMonth) || 500,
      maxMessagesPerMonth: Number(planData.maxMessagesPerMonth) || 2000,
      mostPopular: false,
      enabledModules: planData.enabledModules || [...DEFAULT_TICKETING_MODULES.slice(0, 6)],
      enabledIntegrations: planData.enabledIntegrations || [],
    }
    dispatch(patchPlatform((s) => ({ plans: [...s.plans, newPlan] })))
    dispatch(logAudit('Platform Super Admin', 'SUPER_ADMIN', `Created plan tier ${newPlan.name}`, 'Subscription Plans'))
    dispatch(addToast({ title: 'Plan tier created', message: newPlan.name, type: 'success' }))
  }

/** A business owner asks for an integration. `name` is for one that is not in the list yet. */
export const submitIntegrationRequest =
  ({ tenantId, integrationId, name, notes = '' }) =>
  (dispatch, getState) => {
    const { tenants, integrations, integrationRequests } = getState().platform
    const tenant = tenants.find((t) => t.id === tenantId)
    if (!tenant) return { ok: false, error: 'Business not found.' }

    const offered = integrations.filter((i) => i.category === BUSINESS_CATEGORY)
    const integration = offered.find((i) => (integrationId ? i.id === integrationId : isSameIntegration(i.name, name)))
    const integrationName = integration?.name || String(name || '').trim()
    if (!integrationName) return { ok: false, error: 'Choose an integration or enter its name.' }
    if (integration && isIntegrationIncluded(integration, getTenantEntitlements(getState().platform, tenantId), tenant)) {
      return { ok: false, error: `You can already use ${integrationName}. Connect it in My Integrations.` }
    }
    const isOpen = (integrationRequests || []).some(
      (r) => r.tenantId === tenantId && r.status === 'pending' && isSameIntegration(r.integrationName, integrationName)
    )
    if (isOpen) return { ok: false, error: `You already have a pending request for ${integrationName}.` }

    const request = {
      id: `intreq-${Date.now().toString(36)}`,
      tenantId,
      businessName: tenant.name,
      ownerName: tenant.ownerName,
      ownerEmail: tenant.ownerEmail,
      integrationId: integration?.id || null,
      integrationName,
      isCustom: !integration,
      notes: notes.trim(),
      status: 'pending',
      createdAt: new Date().toISOString(),
    }
    dispatch(patchPlatform((s) => ({ integrationRequests: [request, ...(s.integrationRequests || [])] })))
    dispatch(logAudit(tenant.ownerName, 'BUSINESS_OWNER', `Requested ${integrationName} integration`, tenant.name))
    dispatch(addNotification({
      companyId: 'platform',
      roleTarget: ['SUPER_ADMIN'],
      title: 'Integration Request Submitted',
      message: `${tenant.name} requested ${integrationName}.`,
    }))
    dispatch(addToast({ title: 'Integration request submitted', message: 'Waiting for ASKEVA to approve it.', type: 'success' }))
    return { ok: true }
  }

export const resolveIntegrationRequest =
  (requestId, decision = 'approved', remarks = '') =>
  (dispatch, getState) => {
    const list = getState().platform.integrationRequests || []
    const req = list.find((r) => r.id === requestId)
    if (!req || req.status !== 'pending') return { ok: false, error: 'This request was already reviewed.' }
    const reason = remarks.trim()
    if (decision === 'rejected' && !reason) return { ok: false, error: 'Enter a reason.' }
    dispatch(patchPlatform((s) => ({
      integrationRequests: (s.integrationRequests || []).map((r) =>
        r.id === requestId ? { ...r, status: decision, remarks: reason, reviewedAt: new Date().toISOString() } : r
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
    })))
    dispatch(logAudit(
      'Platform Super Admin',
      'SUPER_ADMIN',
      `${decision === 'approved' ? 'Approved' : 'Rejected'} ${req.integrationName} add-on for ${req.businessName}`,
      req.id
    ))
    dispatch(addNotification({
      companyId: req.tenantId,
      roleTarget: ['BUSINESS_OWNER'],
      title: `Integration Request ${decision === 'approved' ? 'Approved' : 'Rejected'}`,
      message:
        decision !== 'approved'
          ? `${req.integrationName} was rejected: ${reason}`
          : req.isCustom
          ? `${req.integrationName} was approved. ASKEVA will set it up for you.`
          : `${req.integrationName} was approved. You can connect it now.`,
    }))
    dispatch(addToast({
      title: `Integration ${decision}`,
      message: `${req.integrationName} (${req.businessName})`,
      type: decision === 'approved' ? 'success' : 'info',
    }))
    return { ok: true }
  }

/** Log that a plan was closed or opened again, and tell the owners on it. They keep it until their end date. */
const announcePlanStatus = (plan, isClosed) => (dispatch, getState) => {
  const affected = getState().platform.tenants.filter((t) => t.planId === plan.id && t.status === 'active')
  if (!affected.length) return
  const getNote = (t) =>
    !isClosed ? 'Can be renewed again' : t.renewalDate ? `Works until ${formatDate(t.renewalDate)}` : 'Keeps working'
  const entries = affected.map((t) =>
    createHistoryEntry(t, isClosed ? 'closed' : 'reopened', { to: plan.name, note: getNote(t), isPlan: true })
  )
  const by = getState().auth.currentUser?.name || 'System'
  dispatch(patchPlatform((s) => ({ planHistory: [...stampHistory(entries, by), ...(s.planHistory || [])] })))
  affected.forEach((t) =>
    dispatch(addNotification({
      companyId: t.id,
      roleTarget: ['BUSINESS_OWNER'],
      title: isClosed ? `${plan.name} plan is no longer offered` : `${plan.name} plan is available again`,
      message: isClosed
        ? `Nothing changes for now. You can use it until ${formatDate(t.renewalDate)}, then please choose another plan.`
        : 'You can keep and renew your plan as usual.',
    }))
  )
}

export const updatePlan =
  (planId, patch) =>
  (dispatch, getState) => {
    const before = getState().platform.plans.find((p) => p.id === planId)
    dispatch(patchPlatform((s) => ({
      plans: s.plans.map((p) => (p.id === planId ? { ...p, ...patch } : p)),
    })))
    const changes = before ? getPlanChanges(before, { ...before, ...patch }) : []
    if (changes.length) {
      const { platform, auth } = getState()
      const businessCount = platform.tenants.filter((t) => t.planId === planId).length
      const entry = createPlanEditEntry({ ...before, ...patch }, changes, businessCount)
      dispatch(patchPlatform({
        planHistory: [...stampHistory([entry], auth.currentUser?.name || 'System'), ...(platform.planHistory || [])],
      }))
    }
    const isClosed = patch.status === 'inactive'
    if (before && patch.status && isClosed !== (before.status === 'inactive')) {
      dispatch(announcePlanStatus({ ...before, ...patch }, isClosed))
    }
    dispatch(logAudit('Platform Super Admin', 'SUPER_ADMIN', 'Updated plan configuration & module access', planId))
    dispatch(addToast({ title: 'Plan saved', message: 'Access & limits updated.', type: 'success' }))
  }

export const togglePlanStatus =
  (planId) =>
  (dispatch, getState) => {
    const plan = getState().platform.plans.find((p) => p.id === planId)
    if (!plan) return
    const nextStatus = plan.status === 'inactive' ? 'active' : 'inactive'
    dispatch(patchPlatform((s) => ({
      plans: s.plans.map((p) => (p.id === planId ? { ...p, status: nextStatus } : p)),
    })))
    dispatch(announcePlanStatus(plan, nextStatus === 'inactive'))
    dispatch(logAudit('Platform Super Admin', 'SUPER_ADMIN', `${nextStatus === 'active' ? 'Activated' : 'Deactivated'} plan ${plan.name}`, 'Subscription Plans'))
    dispatch(addToast({
      title: `Plan ${nextStatus}`,
      message: `${plan.name} is now ${nextStatus}.`,
      type: 'info',
    }))
  }

export const deletePlan =
  (planId) =>
  (dispatch, getState) => {
    const plan = getState().platform.plans.find((p) => p.id === planId)
    if (!plan) return { ok: false, error: 'Plan not found.' }
    const inUse = getState().platform.tenants.some((t) => t.planId === planId || t.scheduledPlanId === planId)
    if (inUse) {
      dispatch(addToast({
        title: 'Cannot delete plan',
        message: `${plan.name} is assigned to, or scheduled for, one or more businesses.`,
        type: 'error',
      }))
      return { ok: false, error: 'Plan in use.' }
    }
    dispatch(patchPlatform((s) => ({ plans: s.plans.filter((p) => p.id !== planId) })))
    dispatch(logAudit('Platform Super Admin', 'SUPER_ADMIN', `Deleted inactive plan ${plan.name}`, 'Subscription Plans'))
    dispatch(addToast({
      title: 'Plan deleted',
      message: `${plan.name} has been removed.`,
      type: 'info',
    }))
    return { ok: true }
  }

/*
 * Status of a plan request:
 * pending → accepted → invoice_ready → invoice_sent → proof_submitted → approved (paid, plan active)
 * pending → rejected
 * A renewal needs no approval, so it starts at invoice_ready.
 */
const setRequest = (reqId, changes) =>
  patchPlatform((s) => ({
    subscriptionRequests: s.subscriptionRequests.map((r) => (r.id === reqId ? { ...r, ...changes } : r)),
  }))

/** Approves a plan request. The plan starts later, once its invoice is paid. */
export const approveSubscriptionRequest =
  (reqId) =>
  (dispatch, getState) => {
    const { subscriptionRequests, tenants } = getState().platform
    const req = subscriptionRequests.find((r) => r.id === reqId)
    if (req?.status !== 'pending') return { ok: false, error: 'Request not found or already processed.' }
    const business = tenants.find((t) => t.id === req.tenantId)?.name || req.tenantId
    dispatch(setRequest(reqId, {
      status: 'accepted',
      paymentStatus: 'Not Invoiced',
      approvedAt: new Date().toISOString(),
    }))
    dispatch(logAudit('Platform Super Admin', 'SUPER_ADMIN', `Approved ${req.requestedPlanName} (${req.cycle}) request`, business))
    dispatch(addNotification({
      companyId: req.tenantId,
      roleTarget: ['BUSINESS_OWNER'],
      category: 'Subscription',
      title: 'Plan Request Approved',
      message: `Your ${req.requestedPlanName} (${req.cycle}) request is approved. The invoice will follow.`,
    }))
    dispatch(addToast({
      title: 'Request approved',
      message: `${business} has been notified. Move it to invoice next.`,
      type: 'success',
    }))
    return { ok: true }
  }

/** Puts an approved request in the "Ready to Invoice" list of Invoices & Payments. */
export const moveRequestToInvoice =
  (reqId) =>
  (dispatch, getState) => {
    const req = getState().platform.subscriptionRequests.find((r) => r.id === reqId)
    if (req?.status !== 'accepted') return { ok: false, error: 'Only an approved request can be invoiced.' }
    dispatch(setRequest(reqId, { status: 'invoice_ready' }))
    dispatch(addToast({
      title: 'Moved to Invoices & Payments',
      message: `Generate the invoice for ${req.requestedPlanName} (${req.cycle}).`,
      type: 'success',
    }))
    return { ok: true }
  }

export const generateAndSendPlanInvoice =
  (reqId, proformaData = {}) =>
  (dispatch, getState) => {
    const req = getState().platform.subscriptionRequests.find((r) => r.id === reqId)
    if (req?.status !== 'invoice_ready') {
      return { ok: false, error: 'Request not found or invoice already sent.' }
    }
    const number = proformaData.invoiceNumber?.trim()
    if (number && (getState().platform.invoices || []).some((inv) => inv.id === number)) {
      return { ok: false, error: `Invoice number ${number} is already used.` }
    }
    const tenant = getState().platform.tenants.find((t) => t.id === req.tenantId)
    const nowIso = new Date().toISOString()
    const subtotal = Number(proformaData.amount ?? req.amount ?? 0)
    const taxRate = Number(proformaData.taxRate ?? 18)
    const taxAmount = Math.round((subtotal * taxRate) / 100)
    const total = subtotal + taxAmount
    const invoice = {
      id: number || nextUid('EVA-SAAS', invSeq++),
      invoiceNumber: number || nextUid('INV', invSeq),
      requestId: req.id,
      tenantId: req.tenantId,
      business: tenant?.name || req.tenantId,
      planId: req.requestedPlanId,
      plan: req.requestedPlanName,
      planName: req.requestedPlanName,
      requestType: req.requestType || 'Plan Change',
      cycle: req.cycle,
      subtotal,
      taxRate,
      taxAmount,
      amount: total,
      total,
      notes: proformaData.notes?.trim() || req.notes || '',
      date: nowIso.slice(0, 10),
      issuedAt: nowIso,
      dueDate: proformaData.dueDate || new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10),
      status: 'Awaiting Payment',
      // What was printed on the invoice, so both sides can open the same page later
      document: proformaData.document || null,
    }
    dispatch(patchPlatform((s) => ({
      invoices: [invoice, ...(s.invoices || [])],
      subscriptionRequests: s.subscriptionRequests.map((r) =>
        r.id === reqId
          ? {
              ...r,
              amount: total,
              status: 'invoice_sent',
              invoiceId: invoice.id,
              paymentStatus: 'Awaiting Payment',
              invoiceSentAt: nowIso,
            }
          : r
      ),
    })))
    dispatch(logAudit(
      'Platform Super Admin',
      'SUPER_ADMIN',
      `Generated & sent invoice ${invoice.id} for ${req.requestedPlanName} (${req.cycle})`,
      tenant?.name || req.tenantId
    ))
    dispatch(addNotification({
      companyId: req.tenantId,
      roleTarget: ['BUSINESS_OWNER'],
      title: `Invoice ${invoice.id} Received`,
      message: `ASKEVA sent the invoice for ${req.requestedPlanName} (${req.cycle}). Pay it and upload the payment proof.`,
    }))
    dispatch(addToast({
      title: 'Invoice generated & sent',
      message: `${invoice.id} sent to ${tenant?.name || 'Business Owner'}.`,
      type: 'success',
    }))
    return { ok: true, invoice }
  }

export const submitInvoicePaymentProof =
  ({
    requestId,
    invoiceId,
    tenantId,
    transactionRef,
    proofName = 'payment-proof.png',
    proofImageUrl = '',
    submittedBy = '',
  }) =>
  (dispatch, getState) => {
    const cleanRef = transactionRef?.trim()
    if (!cleanRef) return { ok: false, error: 'Transaction / UTR reference is required.' }
    const req = getState().platform.subscriptionRequests.find(
      (r) => r.id === requestId || (invoiceId && r.invoiceId === invoiceId)
    )
    const tenant = getState().platform.tenants.find((t) => t.id === (tenantId || req?.tenantId))
    if (!req && !invoiceId) return { ok: false, error: 'Subscription request or invoice not found.' }
    const nowIso = new Date().toISOString()
  
    const payVer = {
      id: `payver-${Date.now().toString(36)}`,
      requestId: req?.id || null,
      invoiceId: invoiceId || req?.invoiceId || null,
      tenantId: tenant?.id || tenantId || req?.tenantId,
      businessName: tenant?.name || 'Organization',
      ownerName: submittedBy || tenant?.ownerName || 'Business Owner',
      planId: req?.requestedPlanId || tenant?.planId,
      planName: req?.requestedPlanName || tenant?.plan,
      cycle: req?.cycle || 'Monthly',
      amount: req?.amount || 0,
      transactionRef: cleanRef,
      proofName: proofName?.trim() || 'payment-proof.png',
      proofImageUrl: proofImageUrl || '',
      submittedAt: nowIso,
      status: 'pending',
      rejectionReason: '',
      reviewedAt: null,
    }
  
    dispatch(patchPlatform((s) => ({
      paymentVerifications: [payVer, ...(s.paymentVerifications || [])],
      invoices: (s.invoices || []).map((inv) =>
        inv.id === (invoiceId || req?.invoiceId) || (req && inv.requestId === req.id)
          ? {
              ...inv,
              status: 'Proof Submitted',
              transactionRef: cleanRef,
              proofName: payVer.proofName,
              proofImageUrl: payVer.proofImageUrl,
              paidAt: nowIso,
            }
          : inv
      ),
      subscriptionRequests: (s.subscriptionRequests || []).map((r) =>
        r.id === req?.id
          ? {
              ...r,
              status: 'proof_submitted',
              paymentStatus: 'Proof Submitted',
              transactionRef: cleanRef,
              proofName: payVer.proofName,
              proofImageUrl: payVer.proofImageUrl,
              paidAt: nowIso,
            }
          : r
      ),
    })))
  
    dispatch(logAudit(
      submittedBy || tenant?.ownerName || 'Business Owner',
      'BUSINESS_OWNER',
      `Approved invoice & uploaded payment proof (${cleanRef}) for ${req?.requestedPlanName || 'plan'}`,
      tenant?.name || ''
    ))
    dispatch(addNotification({
      companyId: 'platform',
      roleTarget: ['SUPER_ADMIN'],
      title: 'Payment Proof Uploaded',
      message: `${tenant?.name || 'Business Owner'} paid & uploaded proof (${cleanRef}) for ${
        req?.requestedPlanName || 'subscription'
      }.`,
    }))
    dispatch(addToast({
      title: 'Payment proof sent to Super Admin',
      message: 'Super Admin will verify and activate your subscription plan.',
      type: 'success',
    }))
    return { ok: true, payVer }
  }

/** Marks the invoice of a request as paid and starts its plan. */
const activateSubscriptionRequest =
  (reqId) =>
  (dispatch, getState) => {
    const req = getState().platform.subscriptionRequests.find((r) => r.id === reqId)
    if (!req || !['invoice_sent', 'proof_submitted'].includes(req.status)) {
      return { ok: false, error: 'Request not found or already processed.' }
    }
    const nowIso = new Date().toISOString()
    const isAddon = req.requestType === 'Integration Add-on' || Boolean(req.requestedIntegrationName)
    const isRenewal = req.requestType === 'Renewal'
    if (!isAddon && req.requestedPlanId) {
      dispatch(assignTenantPlan(req.tenantId, req.requestedPlanId, { billingCycle: req.cycle, isRenewal }))
    }
    dispatch(patchPlatform((s) => ({
      tenants: isAddon
        ? s.tenants.map((t) =>
            t.id === req.tenantId
              ? {
                  ...t,
                  approvedIntegrations: Array.from(
                    new Set([...(t.approvedIntegrations || []), req.requestedIntegrationName || req.requestedPlanName])
                  ),
                }
              : t
          )
        : s.tenants,
      integrationRequests: isAddon
        ? (s.integrationRequests || []).map((ir) =>
            ir.id === req.integrationRequestId ? { ...ir, status: 'approved' } : ir
          )
        : s.integrationRequests,
      subscriptionRequests: s.subscriptionRequests.map((r) =>
        r.id === reqId
          ? { ...r, status: 'approved', paymentStatus: 'Verified', reviewedAt: nowIso, celebrate: !isAddon }
          : r
      ),
      invoices: (s.invoices || []).map((inv) =>
        inv.id === req.invoiceId || inv.requestId === req.id
          ? { ...inv, status: 'Paid', paidAt: inv.paidAt || nowIso }
          : inv
      ),
      paymentVerifications: (s.paymentVerifications || []).map((p) =>
        p.status === 'pending' && (p.requestId === req.id || (req.invoiceId && p.invoiceId === req.invoiceId))
          ? { ...p, status: 'approved', reviewedAt: nowIso }
          : p
      ),
    })))
    dispatch(addNotification({
      companyId: req.tenantId,
      roleTarget: ['BUSINESS_OWNER'],
      title: isAddon ? 'Integration Add-on Activated' : isRenewal ? 'Subscription Plan Renewed' : 'Subscription Plan Activated',
      message: isAddon
        ? `${req.requestedIntegrationName || req.requestedPlanName} integration is now unlocked.`
        : `Your ${req.requestedPlanName} (${req.cycle}) plan and integrations are now active.`,
    }))
    dispatch(addToast({
      title: isAddon ? 'Payment verified, integration activated' : 'Payment verified, plan activated',
      message: `${req.requestedPlanName} is now active.`,
      type: 'success',
    }))
    return { ok: true }
  }

/** The business owner has seen the "plan activated" popup, so it does not open again. */
export const dismissPlanCelebration = (tenantId) =>
  patchPlatform((s) => ({
    subscriptionRequests: s.subscriptionRequests.map((r) =>
      r.tenantId === tenantId && r.celebrate ? { ...r, celebrate: false } : r
    ),
  }))

export const rejectSubscriptionRequest =
  (reqId, reason) =>
  (dispatch, getState) => {
    if (!reason?.trim()) return { ok: false, error: 'Rejection reason is required.' }
    const req = getState().platform.subscriptionRequests.find((r) => r.id === reqId)
    if (req?.status !== 'pending') return { ok: false, error: 'Request not found or already processed.' }
    dispatch(setRequest(reqId, {
      status: 'rejected',
      rejectionReason: reason.trim(),
      reviewedAt: new Date().toISOString(),
    }))
    dispatch(logAudit('Platform Super Admin', 'SUPER_ADMIN', `Rejected subscription request ${reqId}: ${reason.trim()}`, 'Subscription Approvals'))
    dispatch(addNotification({
      companyId: req.tenantId,
      roleTarget: ['BUSINESS_OWNER'],
      category: 'Subscription',
      title: 'Plan Request Rejected',
      message: `Reason: ${reason.trim()}`,
    }))
    dispatch(addToast({ title: 'Request rejected', message: 'Business Owner notified.', type: 'warning' }))
    return { ok: true }
  }

export const approvePaymentVerification =
  (paymentId) =>
  (dispatch, getState) => {
    const pv = getState().platform.paymentVerifications.find((p) => p.id === paymentId)
    if (!pv || pv.status !== 'pending') return { ok: false, error: 'Payment record not found or already reviewed.' }
    if (pv.requestId) {
      const res = dispatch(activateSubscriptionRequest(pv.requestId))
      if (res.ok) dispatch(logAudit('Platform Super Admin', 'SUPER_ADMIN', `Verified payment ${pv.transactionRef}`, pv.businessName))
      return res
    }
    // A payment sent without an invoice gets its invoice now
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
    dispatch(assignTenantPlan(pv.tenantId, pv.planId, { billingCycle: pv.cycle }))
    dispatch(patchPlatform((s) => ({
      paymentVerifications: s.paymentVerifications.map((p) =>
        p.id === paymentId ? { ...p, invoiceId: invoice.id, status: 'approved', reviewedAt: nowIso } : p
      ),
      subscriptionRequests: s.subscriptionRequests.map((r) =>
        r.tenantId === pv.tenantId && r.requestedPlanId === pv.planId && r.cycle === pv.cycle && r.status === 'pending'
          ? { ...r, paymentStatus: 'Verified', status: 'approved', reviewedAt: nowIso, celebrate: true }
          : r
      ),
      invoices: [invoice, ...s.invoices],
    })))
    dispatch(logAudit('Platform Super Admin', 'SUPER_ADMIN', `Verified payment ${pv.transactionRef} & generated invoice ${invoice.id}`, pv.businessName))
    dispatch(addNotification({
      companyId: pv.tenantId,
      roleTarget: ['BUSINESS_OWNER'],
      title: 'Payment Verified & Subscription Activated',
      message: `Payment ${pv.transactionRef} verified. Invoice ${invoice.id} issued.`,
    }))
    dispatch(addToast({ title: 'Payment verified', message: `Invoice ${invoice.id} generated.`, type: 'success' }))
    return { ok: true, invoice }
  }

/** Records a payment ASKEVA received itself, e.g. by bank transfer or cash, then starts the plan. */
export const recordInvoicePayment =
  (invoiceId, { method, transactionRef, date }) =>
  (dispatch, getState) => {
    const { invoices, subscriptionRequests, tenants } = getState().platform
    const invoice = invoices.find((inv) => inv.id === invoiceId)
    const req = subscriptionRequests.find((r) => r.id === invoice?.requestId)
    if (!['invoice_sent', 'proof_submitted'].includes(req?.status)) {
      return { ok: false, error: 'This invoice is not waiting for a payment.' }
    }
    const reference = transactionRef?.trim()
    if (!reference) return { ok: false, error: 'Transaction reference or receipt number is required.' }
    // Today's payment keeps its time, so it is listed after earlier ones of the same day
    const paidAt = (dayjs(date).isSame(dayjs(), 'day') ? dayjs() : dayjs(date)).toISOString()
    const payment = {
      id: `payver-${Date.now().toString(36)}`,
      requestId: req.id,
      invoiceId,
      tenantId: invoice.tenantId,
      businessName: invoice.business,
      ownerName: tenants.find((t) => t.id === invoice.tenantId)?.ownerName || '',
      planId: invoice.planId,
      planName: invoice.plan,
      cycle: invoice.cycle,
      amount: invoice.total || invoice.amount,
      method,
      transactionRef: reference,
      submittedAt: paidAt,
      status: 'approved',
      rejectionReason: '',
      reviewedAt: new Date().toISOString(),
    }
    dispatch(patchPlatform((s) => ({
      paymentVerifications: [payment, ...(s.paymentVerifications || [])],
      invoices: s.invoices.map((inv) =>
        inv.id === invoiceId ? { ...inv, transactionRef: reference, paidAt } : inv
      ),
    })))
    dispatch(logAudit('Platform Super Admin', 'SUPER_ADMIN', `Recorded ${method} payment ${reference} for invoice ${invoiceId}`, invoice.business))
    return dispatch(activateSubscriptionRequest(req.id))
  }

export const rejectPaymentVerification =
  (paymentId, reason) =>
  (dispatch, getState) => {
    if (!reason?.trim()) return { ok: false, error: 'Rejection reason is required.' }
    const pv = getState().platform.paymentVerifications.find((p) => p.id === paymentId)
    if (!pv) return { ok: false, error: 'Payment record not found.' }
    dispatch(patchPlatform((s) => ({
      paymentVerifications: s.paymentVerifications.map((p) =>
        p.id === paymentId
          ? { ...p, status: 'rejected', rejectionReason: reason.trim(), reviewedAt: new Date().toISOString() }
          : p
      ),
    })))
    dispatch(logAudit('Platform Super Admin', 'SUPER_ADMIN', `Rejected payment ${pv.transactionRef}: ${reason.trim()}`, pv.businessName))
    dispatch(addNotification({
      companyId: pv.tenantId,
      roleTarget: ['BUSINESS_OWNER'],
      title: 'Payment Verification Rejected',
      message: `Payment ${pv.transactionRef} was rejected: ${reason.trim()}`,
    }))
    dispatch(addToast({ title: 'Payment rejected', message: 'History preserved and Business Owner notified.', type: 'warning' }))
    return { ok: true }
  }

export const addSupportEmployee =
  ({ name, email, phone, roleTitle, password = '', status = 'active' }) =>
  (dispatch, getState) => {
    if (!name?.trim() || !email?.trim()) return { ok: false, error: 'Name and email are required.' }
    const cleanEmail = email.trim().toLowerCase()
    const dup = getState().platform.supportEmployees.find((e) => e.email.toLowerCase() === cleanEmail)
    if (dup) return { ok: false, error: 'An internal support employee with this email already exists.' }
    const userDup = getState().users.users.find((u) => u.email.toLowerCase() === cleanEmail)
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
    dispatch(createUser(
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
    ))
    dispatch(patchPlatform((s) => ({ supportEmployees: [emp, ...s.supportEmployees] })))
    dispatch(logAudit('Platform Super Admin', 'SUPER_ADMIN', `Added ASKEVA platform support employee ${emp.name}`, 'Internal Support Team'))
    dispatch(addToast({ title: 'Employee added', message: `${emp.name} can now log in as Platform Support.`, type: 'success' }))
    return { ok: true, employee: emp }
  }

export const updateSupportEmployee =
  (empId, patch) =>
  (dispatch, getState) => {
    const target = getState().platform.supportEmployees.find((e) => e.id === empId)
    dispatch(patchPlatform((s) => ({
      supportEmployees: s.supportEmployees.map((e) => (e.id === empId ? { ...e, ...patch } : e)),
    })))
    if (target) {
      const userMatch = getState().users.users.find((u) => u.email.toLowerCase() === target.email.toLowerCase())
      if (userMatch) {
        dispatch(updateUser(userMatch.id, {
          ...(patch.name ? { name: patch.name } : {}),
          ...(patch.phone !== undefined ? { phone: patch.phone } : {}),
        }))
      }
    }
    dispatch(logAudit('Platform Super Admin', 'SUPER_ADMIN', `Updated internal support employee ${patch.name || empId}`, 'Internal Support Team'))
    dispatch(addToast({ title: 'Employee updated', message: 'Changes saved.', type: 'success' }))
  }

export const toggleSupportEmployeeStatus =
  (empId) =>
  (dispatch, getState) => {
    const emp = getState().platform.supportEmployees.find((e) => e.id === empId)
    if (!emp) return
    const nextStatus = emp.status === 'active' ? 'inactive' : 'active'
    dispatch(patchPlatform((s) => ({
      supportEmployees: s.supportEmployees.map((e) => (e.id === empId ? { ...e, status: nextStatus } : e)),
    })))
    const userMatch = getState().users.users.find((u) => u.email.toLowerCase() === emp.email.toLowerCase())
    if (userMatch) {
      dispatch(updateUser(userMatch.id, { status: nextStatus }))
    }
    dispatch(logAudit('Platform Super Admin', 'SUPER_ADMIN', `${nextStatus === 'active' ? 'Activated' : 'Deactivated'} internal support employee ${emp.name}`, 'Internal Support Team'))
    dispatch(addToast({ title: `Employee ${nextStatus}`, message: emp.name, type: 'info' }))
  }

export const assignSupportEmployee =
  (ticketId, employeeId) =>
  (dispatch, getState) => {
    const emp = getState().platform.supportEmployees.find((e) => e.id === employeeId)
    const tk = getState().platform.supportTickets.find((x) => x.id === ticketId)
    if (!emp || !tk) return
    dispatch(patchPlatform((s) => ({
      supportTickets: s.supportTickets.map((x) =>
        x.id === ticketId
          ? { ...x, assignedEmployeeId: emp.id, assignedEmployee: emp.name, status: x.status === 'Open' ? 'In Progress' : x.status }
          : x
      ),
    })))
    dispatch(logAudit('Platform Super Admin', 'SUPER_ADMIN', `Assigned platform support ticket ${ticketId} to ${emp.name}`, tk.business))
    dispatch(addToast({ title: 'Ticket assigned', message: `${ticketId} -> ${emp.name}`, type: 'success' }))
  }

export const updateSupportTicketStatus =
  (ticketId, status) =>
  (dispatch, getState) => {
    const tk = getState().platform.supportTickets.find((x) => x.id === ticketId)
    if (!tk) return
    dispatch(patchPlatform((s) => ({
      supportTickets: s.supportTickets.map((x) => (x.id === ticketId ? { ...x, status } : x)),
    })))
    dispatch(logAudit('Platform Super Admin', 'SUPER_ADMIN', `Updated platform support ticket ${ticketId} to ${status}`, tk.business))
    dispatch(addNotification({
      companyId: tk.tenantId,
      roleTarget: ['BUSINESS_OWNER'],
      title: `ASKEVA Support ${ticketId} Updated`,
      message: `Status changed to ${status}.`,
    }))
  }

export const addSupportTicketReply =
  (ticketId, body, sender = 'Aarav Mehta (ASKEVA Support)', isInternal = false) =>
  (dispatch, getState) => {
    if (!body?.trim()) return
    const tk = getState().platform.supportTickets.find((x) => x.id === ticketId)
    if (!tk) return
    const msg = {
      id: `supmsg-${Date.now().toString(36)}`,
      sender,
      body: body.trim(),
      isInternal,
      createdAt: nowTimestamp(),
    }
    dispatch(patchPlatform((s) => ({
      supportTickets: s.supportTickets.map((x) =>
        x.id === ticketId ? { ...x, messages: [...(x.messages || []), msg] } : x
      ),
    })))
    if (!isInternal) {
      dispatch(addNotification({
        companyId: tk.tenantId,
        roleTarget: ['BUSINESS_OWNER'],
        title: `Reply on ASKEVA Support ${ticketId}`,
        message: body.trim().slice(0, 100),
      }))
    }
  }

export const updateSupportTicketPriority =
  (ticketId, priority) =>
  (dispatch, getState) => {
    const tk = getState().platform.supportTickets.find((x) => x.id === ticketId)
    if (!tk) return
    dispatch(patchPlatform((s) => ({
      supportTickets: s.supportTickets.map((x) => (x.id === ticketId ? { ...x, priority } : x)),
    })))
    dispatch(logAudit('Platform Support', 'PLATFORM_SUPPORT', `Updated ${ticketId} priority to ${priority}`, tk.business))
  }

export const toggleSupportAccess =
  (ticketId) =>
  (dispatch, getState) => {
    const tk = getState().platform.supportTickets.find((x) => x.id === ticketId)
    if (!tk) return
    const nextAccess = tk.supportAccess === 'approved' ? 'none' : 'approved'
    dispatch(patchPlatform((s) => ({
      supportTickets: s.supportTickets.map((x) =>
        x.id === ticketId ? { ...x, supportAccess: nextAccess } : x
      ),
    })))
    dispatch(logAudit(
      'Platform Super Admin',
      'SUPER_ADMIN',
      `${nextAccess === 'approved' ? 'Approved' : 'Revoked'} audited support access for ${tk.business}`,
      tk.subject
    ))
    dispatch(addToast({
      title: nextAccess === 'approved' ? 'Access approved' : 'Access revoked',
      message: tk.business,
      type: 'info',
    }))
  }

export const resolveSupportTicket =
  (ticketId) =>
  (dispatch, getState) => {
    const tk = getState().platform.supportTickets.find((x) => x.id === ticketId)
    if (!tk) return
    dispatch(patchPlatform((s) => ({
      supportTickets: s.supportTickets.map((x) =>
        x.id === ticketId ? { ...x, status: 'Resolved' } : x
      ),
    })))
    dispatch(logAudit('Platform Super Admin', 'SUPER_ADMIN', `Resolved support ticket ${ticketId}`, tk.business))
    dispatch(addToast({
      title: 'Ticket resolved',
      message: tk.subject,
      type: 'success',
    }))
  }

export const submitTrialFeedback =
  ({ tenantId, submittedBy, rating, feedback }) =>
  (dispatch) => {
    if (!feedback?.trim()) return { ok: false, error: 'Feedback text is required.' }
    const entry = {
      id: `tfb-${Date.now().toString(36)}`,
      tenantId,
      submittedBy,
      rating: Number(rating) || 5,
      feedback: feedback.trim(),
      createdAt: new Date().toISOString(),
    }
    dispatch(patchPlatform((s) => ({ trialFeedbacks: [entry, ...(s.trialFeedbacks || [])] })))
    dispatch(logAudit(submittedBy, 'BUSINESS_OWNER', 'Submitted 14-day trial feedback', tenantId))
    dispatch(addToast({ title: 'Trial feedback submitted', message: 'Thank you for your feedback.', type: 'success' }))
    return { ok: true, entry }
  }

export const submitPlanChangeRequest =
  ({ tenantId, requestedPlanId, cycle = 'Monthly', transactionRef = '', proofName = '', notes = '', submittedBy }) =>
  (dispatch, getState) => {
    const tenant = getState().platform.tenants.find((t) => t.id === tenantId)
    const plan = getState().platform.plans.find((p) => p.id === requestedPlanId)
    if (!tenant || !plan) return { ok: false, error: 'Tenant or plan not found.' }
    if (plan.status === 'inactive') return { ok: false, error: `The ${plan.name} plan is no longer offered.` }
  
    const amount = cycle === 'Annual' ? plan.annualPrice : plan.monthlyPrice
    const nowIso = new Date().toISOString()
    const trimmedRef = transactionRef?.trim() || ''
  
    const subReq = {
      id: `subreq-${Date.now().toString(36)}`,
      tenantId,
      requestType: tenant.status === 'trial' ? 'Trial Conversion' : 'Plan Upgrade / Change',
      currentPlanName: tenant.status === 'trial' ? `${tenant.plan} (14-Day Trial)` : tenant.plan,
      requestedPlanId: plan.id,
      requestedPlanName: plan.name,
      cycle,
      amount,
      paymentStatus: trimmedRef ? 'Pending Verification' : 'Pending Approval',
      status: 'pending',
      rejectionReason: '',
      submittedAt: nowIso,
      notes: notes.trim(),
    }
  
    const payVer = trimmedRef
      ? {
          id: `payver-${Date.now().toString(36)}`,
          tenantId,
          businessName: tenant.name,
          ownerName: submittedBy || tenant.ownerName,
          planId: plan.id,
          planName: plan.name,
          cycle,
          amount,
          transactionRef: trimmedRef,
          proofName: proofName?.trim() || 'payment-proof.png',
          submittedAt: nowIso,
          status: 'pending',
          rejectionReason: '',
          reviewedAt: null,
        }
      : null
  
    dispatch(patchPlatform((s) => ({
      subscriptionRequests: [subReq, ...(s.subscriptionRequests || [])],
      paymentVerifications: payVer
        ? [payVer, ...(s.paymentVerifications || [])]
        : s.paymentVerifications || [],
    })))
  
    dispatch(logAudit(
      submittedBy || tenant.ownerName,
      'BUSINESS_OWNER',
      trimmedRef
        ? `Requested ${plan.name} (${cycle}) with payment ref ${trimmedRef}`
        : `Requested ${plan.name} (${cycle})`,
      tenant.name
    ))
    dispatch(addNotification({
      companyId: 'platform',
      roleTarget: ['SUPER_ADMIN'],
      title: trimmedRef ? 'Plan Change & Payment Proof Submitted' : 'Plan Change Request Submitted',
      message: trimmedRef
        ? `${tenant.name} requested ${plan.name} (${cycle}) — Ref: ${trimmedRef}.`
        : `${tenant.name} requested ${plan.name} (${cycle}).`,
    }))
    dispatch(addToast({
      title: 'Plan change request submitted',
      message: 'Awaiting Super Admin approval.',
      type: 'success',
    }))
    return { ok: true, subReq, payVer }
  }

/** Asks for the invoice to renew the current plan. It goes straight to "Ready to Invoice". */
export const requestPlanRenewal =
  (tenantId) =>
  (dispatch, getState) => {
    const { tenants, plans, subscriptionRequests } = getState().platform
    const tenant = tenants.find((t) => t.id === tenantId)
    const plan = plans.find((p) => p.id === tenant?.planId)
    if (!plan || tenant.status !== 'active') return { ok: false, error: 'Only an active plan can be renewed.' }
    if (plan.status === 'inactive') return { ok: false, error: `The ${plan.name} plan is no longer offered.` }
    if (tenant.scheduledPlanId) return { ok: false, error: `A change to ${tenant.scheduledPlanName} is already scheduled.` }
    const isOpen = (r) => r.tenantId === tenantId && r.requestType === 'Renewal' && !['approved', 'rejected'].includes(r.status)
    if (subscriptionRequests.some(isOpen)) return { ok: false, error: 'A renewal is already in progress.' }

    const cycle = tenant.billingCycle || 'Monthly'
    const nowIso = new Date().toISOString()
    dispatch(patchPlatform((s) => ({
      subscriptionRequests: [
        {
          id: `subreq-${Date.now().toString(36)}`,
          tenantId,
          requestType: 'Renewal',
          currentPlanName: plan.name,
          requestedPlanId: plan.id,
          requestedPlanName: plan.name,
          cycle,
          amount: cycle === 'Annual' ? plan.annualPrice : plan.monthlyPrice,
          paymentStatus: 'Not Invoiced',
          status: 'invoice_ready',
          rejectionReason: '',
          submittedAt: nowIso,
          approvedAt: nowIso,
          notes: '',
        },
        ...(s.subscriptionRequests || []),
      ],
    })))
    dispatch(logAudit(tenant.ownerName, 'BUSINESS_OWNER', `Requested renewal of ${plan.name} (${cycle})`, tenant.name))
    dispatch(addNotification({
      companyId: 'platform',
      roleTarget: ['SUPER_ADMIN'],
      category: 'Payments',
      title: 'Renewal Ready to Invoice',
      message: `${tenant.name} is renewing ${plan.name} (${cycle}). Generate the invoice.`,
    }))
    dispatch(addToast({ title: 'Renewal requested', message: 'ASKEVA will send the invoice.', type: 'success' }))
    return { ok: true }
  }

export const addSupportTicket =
  ({ tenantId = 'comp-abc', business, subject, description = '', category = 'Software Issue', requestedBy, priority = 'MEDIUM' }) =>
  (dispatch) => {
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
    dispatch(patchPlatform((s) => ({ supportTickets: [tk, ...s.supportTickets] })))
    dispatch(logAudit(requestedBy, 'BUSINESS_OWNER', `Raised ASKEVA Platform Support ticket ${tk.id}`, business))
    dispatch(addNotification({
      companyId: 'platform',
      roleTarget: ['SUPER_ADMIN', 'PLATFORM_SUPPORT'],
      title: `New Platform Support Ticket ${tk.id}`,
      message: `${business}: ${tk.subject}`,
    }))
    dispatch(addToast({
      title: `Support ticket ${tk.id} raised`,
      message: 'ASKEVA Platform Support has been notified.',
      type: 'success',
    }))
    return tk
  }

export const updateSettings =
  (patch) =>
  (dispatch) => {
    dispatch(patchPlatform((s) => ({ settings: { ...s.settings, ...patch } })))
    dispatch(logAudit('Platform Super Admin', 'SUPER_ADMIN', 'Saved Global Platform Settings', 'Platform Settings'))
    dispatch(addToast({
      title: 'Platform settings saved',
      message: 'Global defaults and feature rollouts updated.',
      type: 'success',
    }))
  }

export const addIndustry =
  (name) =>
  (dispatch, getState) => {
    const clean = name?.trim()
    if (!clean) return
    if (getState().platform.industries.some((i) => i.toLowerCase() === clean.toLowerCase())) return
    dispatch(patchPlatform((s) => ({ industries: [...s.industries, clean] })))
    dispatch(logAudit('Platform Super Admin', 'SUPER_ADMIN', `Added industry "${clean}" to catalog`, 'Industry Catalog'))
    dispatch(addToast({ title: 'Industry added', message: clean, type: 'success' }))
  }

export const removeIndustry =
  (name) =>
  (dispatch) => {
    dispatch(patchPlatform((s) => ({ industries: s.industries.filter((i) => i !== name) })))
  }

export const toggleIntegration =
  (integrationId) =>
  (dispatch, getState) => {
    const list = getState().platform.integrations || DEFAULT_INTEGRATIONS
    const target = list.find((i) => i.id === integrationId)
    if (!target) return
    const nextEnabled = !target.enabled
    dispatch(patchPlatform({
      integrations: list.map((i) =>
        i.id === integrationId ? { ...i, enabled: nextEnabled } : i
      ),
    }))
    dispatch(logAudit(
      'Platform Super Admin',
      'SUPER_ADMIN',
      `${nextEnabled ? 'Enabled' : 'Disabled'} ${target.name} integration`,
      'Integrations'
    ))
    dispatch(addToast({
      title: `${target.name} ${nextEnabled ? 'enabled' : 'disabled'}`,
      message: nextEnabled
        ? 'Integration is active for platform workflows.'
        : 'Integration has been paused.',
      type: 'info',
    }))
  }

export const updateIntegrationConfig =
  (integrationId, configPatch = {}, enabled = true) =>
  (dispatch, getState) => {
    const list = getState().platform.integrations || DEFAULT_INTEGRATIONS
    const target = list.find((i) => i.id === integrationId)
    if (!target) return
    dispatch(patchPlatform({
      integrations: list.map((i) =>
        i.id === integrationId
          ? {
              ...i,
              configured: true,
              enabled,
              config: { ...(i.config || {}), ...configPatch },
              updatedAt: nowTimestamp(),
            }
          : i
      ),
    }))
    dispatch(logAudit(
      'Platform Super Admin',
      'SUPER_ADMIN',
      `Configured ${target.name} integration`,
      'Integrations'
    ))
    dispatch(addToast({
      title: `${target.name} saved`,
      message: 'Integration credentials and settings updated.',
      type: 'success',
    }))
  }

export const addIntegration =
  ({ name, category = 'communication', purpose = '', subtitle = '', tags = [], config = {} }) =>
  (dispatch, getState) => {
    const cleanName = String(name || '').trim()
    if (!cleanName) return { ok: false, error: 'Integration name is required.' }
    const list = getState().platform.integrations || DEFAULT_INTEGRATIONS
    const isBusiness = category === BUSINESS_CATEGORY
    if (list.some((i) => (i.category === BUSINESS_CATEGORY) === isBusiness && isSameIntegration(i.name, cleanName))) {
      return { ok: false, error: `${cleanName} is already in the list.` }
    }
    const newItem = {
      id: `int-${cleanName.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${Date.now()}`,
      name: cleanName,
      category,
      subtitle: subtitle.trim() || 'Custom Integration',
      purpose: purpose.trim() || `Connect ${cleanName} with AskEva Ticketing Cloud.`,
      tags: Array.isArray(tags) ? tags : [],
      enabled: false,
      configured: false,
      config: { ...config },
      createdAt: nowTimestamp(),
    }
    dispatch(patchPlatform({ integrations: [...list, newItem] }))
    dispatch(logAudit('Platform Super Admin', 'SUPER_ADMIN', `Added integration: ${cleanName}`, 'Platform Integrations'))
    dispatch(addToast({
      title: `${cleanName} added`,
      message: `Added to ${isBusiness ? 'Business' : 'Platform'} Integrations.`,
      type: 'success',
    }))
    return { ok: true, integration: newItem }
  }

export const deleteTenant =
  (tenantId) =>
  (dispatch, getState) => {
    const target = getState().platform.tenants.find((t) => t.id === tenantId)
    if (!target) return { ok: false, error: 'Organization not found.' }
    dispatch(patchPlatform((s) => ({
      tenants: s.tenants.filter((t) => t.id !== tenantId),
      invoices: s.invoices.filter((i) => i.tenantId !== tenantId),
      subscriptionRequests: s.subscriptionRequests.filter((r) => r.tenantId !== tenantId),
      paymentVerifications: s.paymentVerifications.filter((p) => p.tenantId !== tenantId),
      trialFeedbacks: s.trialFeedbacks.filter((f) => f.tenantId !== tenantId),
      supportTickets: s.supportTickets.filter((tk) => tk.tenantId !== tenantId),
    })))
    dispatch(patchUsers((uState) => ({
      companies: uState.companies.filter((c) => c.id !== tenantId),
      users: uState.users.filter((u) => u.companyId !== tenantId),
      accounts: uState.accounts.filter((a) => a.companyId !== tenantId),
    })))
    dispatch(logAudit(
      'Platform Super Admin',
      'SUPER_ADMIN',
      `Deleted organization ${target.name}`,
      `Tenant ${tenantId}`
    ))
    dispatch(addToast({
      title: 'Organization deleted',
      message: `${target.name} and its associated records were removed.`,
      type: 'info',
    }))
    return { ok: true }
  }

export const resetDemoData =
  () =>
  (dispatch) => {
    dispatch(patchPlatform({
      planHistory: [],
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
      moduleUsage: SEED_MODULE_USAGE,
    }))
    dispatch(addToast({
      title: 'Demo data reset',
      message: 'AskEva Ticketing Cloud restored to default seed data.',
      type: 'info',
    }))
  }

export const platformPersist = {
  key: 'platform',
  storageKey: STORAGE_KEYS.TENANTS,
  version: 12,
  crossTab: true,
  hydrate: platformPatched,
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
        integrations: DEFAULT_INTEGRATIONS,
        moduleUsage: {},
      }
    }
    let next = persisted
    if (version < 6) {
      const removedIds = new Set(['int-linkedin-lead', 'int-google-forms', 'int-csv-import'])
      const existing = Array.isArray(next.integrations) ? next.integrations : DEFAULT_INTEGRATIONS
      const cleaned = existing.filter((i) => !removedIds.has(i.id))
      const waLeadSeed = DEFAULT_INTEGRATIONS.find((i) => i.id === 'int-whatsapp-leads')
      if (waLeadSeed && !cleaned.some((i) => i.id === 'int-whatsapp-leads')) {
        cleaned.push(waLeadSeed)
      }
      next = { ...next, integrations: cleaned }
    }
    if (version < 7) {
      const updatedPlans = (next.plans || SEED_PLANS).map((p) => {
        const seed = SEED_PLANS.find((sp) => sp.id === p.id)
        return seed ? { ...p, enabledIntegrations: seed.enabledIntegrations } : p
      })
      next = { ...next, plans: updatedPlans }
    }
    if (version < 8) {
      const existingIndustries = Array.isArray(next.industries) ? next.industries : []
      const merged = Array.from(new Set([...existingIndustries, ...SEED_DEPARTMENTS]))
      next = { ...next, industries: merged }
    }
    if (version < 9) {
      const existingInts = Array.isArray(next.integrations) ? next.integrations : []
      const byId = new Map(existingInts.map((i) => [i.id, i]))
      const mergedInts = DEFAULT_INTEGRATIONS.map((seed) =>
        byId.has(seed.id) ? { ...seed, ...byId.get(seed.id), section: seed.section } : seed
      )
      existingInts.forEach((i) => {
        if (!mergedInts.some((m) => m.id === i.id)) mergedInts.push(i)
      })
      next = { ...next, integrations: mergedInts }
    }
    if (version < 10) {
      const removedIds = new Set(['int-gcal', 'int-teams'])
      const currentInts = Array.isArray(next.integrations) ? next.integrations : DEFAULT_INTEGRATIONS
      next = { ...next, integrations: currentInts.filter((i) => !removedIds.has(i.id)) }
    }
    if (version < 11) {
      next = { ...next, plans: (next.plans || SEED_PLANS).map(upgradeSavedPlan) }
    }
    if (version < 12) {
      const removedIds = ['int-outlook', 'int-jira']
      next = {
        ...next,
        integrations: (next.integrations || DEFAULT_INTEGRATIONS)
          .filter((i) => !removedIds.includes(i.id))
          .map((i) => ({ ...i, section: DEFAULT_INTEGRATIONS.find((seed) => seed.id === i.id)?.section || i.section })),
        plans: (next.plans || SEED_PLANS).map((p) => ({
          ...p,
          enabledIntegrations: (p.enabledIntegrations || []).filter((id) => !removedIds.includes(id)),
        })),
      }
    }
    return next
  },
}

export default platformSlice.reducer
