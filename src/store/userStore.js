import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { SEED_COMPANIES, SEED_USERS } from '@/data/mockData'
import { usePermissionStore } from '@/store/permissionStore'
import { getSafeStorage, nextUid, registerCrossTabSync } from '@/store/persistStorage'
import { useToastStore } from '@/store/toastStore'

let userSeq = 200
let companySeq = 50
const USER_STORAGE_KEY = 'askeva-users'

const PLAN_LIMITS = {
  Basic: { maxAgents: 5, maxTickets: 200 },
  Pro: { maxAgents: 10, maxTickets: 500 },
  Enterprise: { maxAgents: 25, maxTickets: 2000 },
}

export const useUserStore = create(
  persist(
    (set, get) => ({
      companies: SEED_COMPANIES,
      users: SEED_USERS,

      getCompanyById: (companyId) => get().companies.find((c) => c.id === companyId) || null,

      getCompanyUsers: (companyId, roleFilter) =>
        get().users.filter(
          (u) => u.companyId === companyId && (!roleFilter || u.role === roleFilter)
        ),

      getActiveAgentCount: (companyId) =>
        get().users.filter(
          (u) => u.companyId === companyId && u.role === 'agent' && u.status === 'active'
        ).length,

      createUser: ({ name, email, role, companyId, phone = '', organization = '' }, actor) => {
        if (!name?.trim() || !email?.trim()) {
          return { ok: false, error: 'Name and email are required.' }
        }
        if (role === 'superadmin') {
          return { ok: false, error: 'Superadmin accounts cannot be created from the UI.' }
        }
        const existing = get().users.find(
          (u) => u.email.toLowerCase() === email.trim().toLowerCase()
        )
        if (existing) {
          return { ok: false, error: 'A user with this email already exists.' }
        }

        if (actor) {
          if (
            (role === 'manager' || role === 'tl' || role === 'admin') &&
            !['admin', 'superadmin'].includes(actor.role)
          ) {
            return { ok: false, error: 'You do not have permission to create this role.' }
          }
          if (role === 'admin' && actor.role !== 'superadmin') {
            return { ok: false, error: 'Only Superadmin can create Company Admins.' }
          }
        }

        if (role === 'agent') {
          const company = get().companies.find((c) => c.id === companyId)
          const activeAgents = get().getActiveAgentCount(companyId)
          if (company && activeAgents >= company.maxAgents) {
            return {
              ok: false,
              error: `Agent limit reached (${activeAgents}/${company.maxAgents} on ${company.plan} plan).`,
            }
          }
        }

        const newUser = {
          id: nextUid(`usr-${role}`, userSeq++),
          name: name.trim(),
          email: email.trim().toLowerCase(),
          role,
          companyId,
          status: 'active',
          phone: phone.trim() || '+91 98000 00000',
          organization: organization.trim(),
          createdAt: new Date().toISOString(),
        }

        set((state) => ({ users: [newUser, ...state.users] }))
        useToastStore.getState().addToast({
          title: 'User created',
          message: `${newUser.name} added as ${role.toUpperCase()}.`,
          type: 'success',
        })
        return { ok: true, user: newUser }
      },

      updateUser: (userId, updates) =>
        set((state) => ({
          users: state.users.map((u) => (u.id === userId ? { ...u, ...updates } : u)),
        })),

      toggleStatus: (userId) => {
        const target = get().users.find((u) => u.id === userId)
        if (!target) return { ok: false, error: 'User not found.' }
        const nextStatus = target.status === 'active' ? 'inactive' : 'active'

        if (nextStatus === 'active' && target.role === 'agent') {
          const company = get().companies.find((c) => c.id === target.companyId)
          const activeAgents = get().getActiveAgentCount(target.companyId)
          if (company && activeAgents >= company.maxAgents) {
            useToastStore.getState().addToast({
              title: 'Plan limit reached',
              message: `Cannot reactivate agent (${activeAgents}/${company.maxAgents} agents active).`,
              type: 'error',
            })
            return { ok: false, error: 'Agent limit reached.' }
          }
        }

        set((state) => ({
          users: state.users.map((u) => (u.id === userId ? { ...u, status: nextStatus } : u)),
        }))
        useToastStore.getState().addToast({
          title: nextStatus === 'active' ? 'User activated' : 'User deactivated',
          message: `${target.name} is now ${nextStatus}.`,
          type: 'info',
        })
        return { ok: true, status: nextStatus }
      },

      createCompany: ({
        name,
        industry = 'Technology',
        plan = 'Pro',
        adminName,
        adminEmail,
        purchaseAmount,
        startDate,
      }) => {
        if (!name?.trim() || !adminName?.trim() || !adminEmail?.trim()) {
          return { ok: false, error: 'Company name, admin name, and admin email are required.' }
        }
        const duplicateAdmin = get().users.find(
          (u) => u.email.toLowerCase() === adminEmail.trim().toLowerCase()
        )
        if (duplicateAdmin) {
          return { ok: false, error: 'Admin email is already registered.' }
        }

        const limits = PLAN_LIMITS[plan] || PLAN_LIMITS.Pro
        const companyId = nextUid('comp', companySeq++)
        const createdDate = startDate ? new Date(startDate) : new Date()
        const renewal = new Date(createdDate)
        renewal.setFullYear(renewal.getFullYear() + 1)

        const newCompany = {
          id: companyId,
          name: name.trim(),
          industry,
          plan,
          status: 'active',
          renewalDate: renewal.toISOString().slice(0, 10),
          maxAgents: limits.maxAgents,
          maxTickets: limits.maxTickets,
          purchaseAmount:
            Number(purchaseAmount) ||
            (plan === 'Enterprise' ? 360000 : plan === 'Pro' ? 149000 : 54000),
          createdAt: createdDate.toISOString(),
        }

        const newAdmin = {
          id: nextUid('usr-adm', userSeq++),
          name: adminName.trim(),
          email: adminEmail.trim().toLowerCase(),
          role: 'admin',
          companyId,
          status: 'active',
          phone: '+91 98200 10000',
          createdAt: new Date().toISOString(),
        }

        set((state) => ({
          companies: [newCompany, ...state.companies],
          users: [newAdmin, ...state.users],
        }))
        usePermissionStore.getState().initCompanyPermissions(companyId)
        useToastStore.getState().addToast({
          title: 'Company onboarded',
          message: `${newCompany.name} (${plan}) and admin ${newAdmin.name} created.`,
          type: 'success',
        })
        return { ok: true, company: newCompany, admin: newAdmin }
      },

      updateCompany: (companyId, updates) => {
        const limits = updates.plan ? PLAN_LIMITS[updates.plan] : null
        set((state) => ({
          companies: state.companies.map((c) =>
            c.id === companyId
              ? {
                  ...c,
                  ...updates,
                  ...(limits ? { maxAgents: limits.maxAgents, maxTickets: limits.maxTickets } : {}),
                }
              : c
          ),
        }))
        useToastStore.getState().addToast({
          title: 'Company updated',
          message: 'Subscription details saved.',
          type: 'success',
        })
      },

      toggleCompanyStatus: (companyId) => {
        const target = get().companies.find((c) => c.id === companyId)
        if (!target) return
        const nextStatus = target.status === 'active' ? 'suspended' : 'active'
        set((state) => ({
          companies: state.companies.map((c) =>
            c.id === companyId ? { ...c, status: nextStatus } : c
          ),
        }))
        useToastStore.getState().addToast({
          title: nextStatus === 'active' ? 'Company activated' : 'Company suspended',
          message: `${target.name} is now ${nextStatus}.`,
          type: 'info',
        })
      },
    }),
    {
      name: USER_STORAGE_KEY,
      storage: getSafeStorage('local'),
      partialize: (state) => ({ companies: state.companies, users: state.users }),
    }
  )
)

registerCrossTabSync(USER_STORAGE_KEY, useUserStore)
