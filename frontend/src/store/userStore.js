import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { getSeedCompanies } from '@/utils/entities/companyUtils'
import { getSeedKbArticles } from '@/utils/entities/settingsUtils'
import { getSeedAccounts, getSeedUsers } from '@/utils/entities/userUtils'

const SEED_ACCOUNTS = getSeedAccounts()
const SEED_COMPANIES = getSeedCompanies()
const SEED_KB_ARTICLES = getSeedKbArticles()
const SEED_USERS = getSeedUsers()
import { hashPassword } from '@/services/authService'
import { checkQuota } from '@/services/entitlementService'
import { isAgentRole, normalizeRole } from '@/utils/domain/permissions'
import { usePermissionStore } from '@/store/permissionStore'
import { getSafeStorage, nextUid, registerCrossTabSync, STORAGE_KEYS } from '@/utils/storage/persistStorage'
import { useToastStore } from '@/store/toastStore'

let userSeq = 200
let companySeq = 50
let accSeq = 30
let kbSeq = 30

const PLAN_LIMITS = {
  Starter: { maxAgents: 5, maxTickets: 250 },
  Growth: { maxAgents: 15, maxTickets: 1000 },
  Enterprise: { maxAgents: 50, maxTickets: 10000 },
}

export const useUserStore = create(
  persist(
    (set, get) => ({
      companies: SEED_COMPANIES,
      users: SEED_USERS,
      accounts: SEED_ACCOUNTS,
      kbArticles: SEED_KB_ARTICLES,
      developers: [],
      branches: [],
      customRoles: [],

      getCompanyById: (companyId) => get().companies.find((c) => c.id === companyId) || null,

      getCompanyBranches: (companyId) =>
        (get().branches || []).filter((b) => b.companyId === companyId),

      getCompanyCustomRoles: (companyId) =>
        (get().customRoles || []).filter((r) => r.companyId === companyId),

      createBranch: ({
        companyId,
        name,
        code = '',
        city = '',
        address = '',
        managerIds = [],
        departments = [],
        isDefault = false,
      }) => {
        if (!companyId || !name?.trim()) {
          return { ok: false, error: 'Branch name is required.' }
        }
        const existing = (get().branches || []).find(
          (b) => b.companyId === companyId && b.name.toLowerCase() === name.trim().toLowerCase()
        )
        if (existing) {
          return { ok: false, error: 'A branch with this name already exists.' }
        }
        const branch = {
          id: nextUid('br', companySeq++),
          companyId,
          name: name.trim(),
          code: code.trim() || name.trim().slice(0, 3).toUpperCase(),
          city: city.trim(),
          address: address.trim(),
          managerIds: Array.isArray(managerIds) ? managerIds : [],
          departments: Array.isArray(departments) ? departments : [],
          isDefault: Boolean(isDefault),
          status: 'active',
          createdAt: new Date().toISOString(),
        }
        set((s) => ({
          branches: [
            ...(s.branches || []).map((b) =>
              b.companyId === companyId && isDefault ? { ...b, isDefault: false } : b
            ),
            branch,
          ],
        }))
        useToastStore.getState().addToast({
          title: 'Branch created',
          message: `${branch.name} is ready.`,
          type: 'success',
        })
        return { ok: true, branch }
      },

      updateBranch: (branchId, patch) => {
        const target = (get().branches || []).find((b) => b.id === branchId)
        if (!target) return { ok: false, error: 'Branch not found.' }
        set((s) => ({
          branches: (s.branches || []).map((b) => {
            if (b.id === branchId) return { ...b, ...patch }
            if (patch.isDefault && b.companyId === target.companyId) {
              return { ...b, isDefault: false }
            }
            return b
          }),
        }))
        useToastStore.getState().addToast({
          title: 'Branch updated',
          message: `${patch.name || target.name} saved.`,
          type: 'success',
        })
        return { ok: true }
      },

      toggleBranchStatus: (branchId) => {
        const target = (get().branches || []).find((b) => b.id === branchId)
        if (!target) return
        const nextStatus = target.status === 'active' ? 'inactive' : 'active'
        set((s) => ({
          branches: (s.branches || []).map((b) =>
            b.id === branchId
              ? { ...b, status: nextStatus, isDefault: nextStatus === 'inactive' ? false : b.isDefault }
              : b
          ),
        }))
        useToastStore.getState().addToast({
          title: nextStatus === 'active' ? 'Branch activated' : 'Branch deactivated',
          message: `${target.name} is now ${nextStatus}. Historical tickets remain preserved.`,
          type: 'info',
        })
      },

      assignUserScope: (userId, { branchIds, departments, customRoleId } = {}) => {
        set((s) => ({
          users: s.users.map((u) =>
            u.id === userId
              ? {
                  ...u,
                  ...(branchIds !== undefined ? { branchIds } : {}),
                  ...(departments !== undefined ? { departments } : {}),
                  ...(customRoleId !== undefined ? { customRoleId } : {}),
                }
              : u
          ),
        }))
        useToastStore.getState().addToast({
          title: 'User scope updated',
          message: 'Branch, department, and role scope saved.',
          type: 'success',
        })
      },

      createCustomRole: ({ companyId, name, description = '', scope = 'tenant', permissions = {} }) => {
        if (!companyId || !name?.trim()) {
          return { ok: false, error: 'Role name is required.' }
        }
        const role = {
          id: nextUid('crole', userSeq++),
          companyId,
          name: name.trim(),
          description: description.trim(),
          scope,
          permissions,
          createdAt: new Date().toISOString(),
        }
        set((s) => ({ customRoles: [...(s.customRoles || []), role] }))
        useToastStore.getState().addToast({
          title: 'Custom role created',
          message: `${role.name} (${scope} scope) saved.`,
          type: 'success',
        })
        return { ok: true, role }
      },

      deleteCustomRole: (roleId) => {
        set((s) => ({
          customRoles: (s.customRoles || []).filter((r) => r.id !== roleId),
        }))
      },

      getCompanyUsers: (companyId, roleFilter) =>
        get().users.filter((u) => {
          if (u.companyId !== companyId) return false
          if (!roleFilter) return true
          return normalizeRole(u.role, u.tier) === normalizeRole(roleFilter)
        }),

      getActiveAgentCount: (companyId) =>
        get().users.filter(
          (u) =>
            u.companyId === companyId &&
            isAgentRole(normalizeRole(u.role, u.tier)) &&
            u.status === 'active'
        ).length,

      createUser: (
        {
          name,
          email,
          role,
          tier = null,
          availability = 'online',
          skills = [],
          companyId,
          phone = '',
          organization = '',
          accountId = null,
          password = '',
          status = 'active',
        },
        actor
      ) => {
        if (!name?.trim() || !email?.trim()) {
          return { ok: false, error: 'Name and email are required.' }
        }
        const canonicalRole = normalizeRole(role, tier) || role
        if (canonicalRole === 'SUPER_ADMIN') {
          return { ok: false, error: 'Super Admin accounts cannot be created from the UI.' }
        }
        const existing = get().users.find(
          (u) => u.email.toLowerCase() === email.trim().toLowerCase()
        )
        if (existing) {
          return { ok: false, error: 'A user with this email already exists.' }
        }

        const actorRole = actor ? normalizeRole(actor.role, actor.tier) : null
        if (actorRole) {
          if (
            (canonicalRole === 'MANAGER' || canonicalRole === 'BUSINESS_OWNER') &&
            !['BUSINESS_OWNER', 'SUPER_ADMIN'].includes(actorRole)
          ) {
            return { ok: false, error: 'You do not have permission to create this role.' }
          }
          if (canonicalRole === 'BUSINESS_OWNER' && actorRole !== 'SUPER_ADMIN') {
            return { ok: false, error: 'Only Super Admin can create Business Owners.' }
          }
        }

        const isAgent = isAgentRole(canonicalRole)
        if (isAgent && companyId && !['platform', 'internal'].includes(companyId)) {
          const activeAgents = get().getActiveAgentCount(companyId)
          const quota = checkQuota(companyId, 'agents', activeAgents)
          if (!quota.allowed) {
            return { ok: false, error: quota.reason }
          }
        }

        const resolvedTier = isAgent ? (canonicalRole === 'L1_AGENT' ? 'L1' : tier || 'L2') : null
        const newUser = {
          id: nextUid(`usr-${canonicalRole.toLowerCase()}`, userSeq++),
          name: name.trim(),
          email: email.trim().toLowerCase(),
          role: canonicalRole,
          tier: resolvedTier,
          availability: isAgent || canonicalRole === 'MANAGER' ? availability : 'online',
          skills: Array.isArray(skills) ? skills : [],
          companyId,
          accountId,
          status,
          phone: phone.trim() || '+91 98000 00000',
          organization: organization.trim(),
          ...(password ? { passwordHash: hashPassword(password) } : {}),
          createdAt: new Date().toISOString(),
        }

        set((state) => ({ users: [newUser, ...state.users] }))
        useToastStore.getState().addToast({
          title: 'User created',
          message: `${newUser.name} added as ${canonicalRole.replace('_', ' ')}.`,
          type: 'success',
        })
        return { ok: true, user: newUser }
      },

      updateUser: (userId, updates) =>
        set((state) => ({
          users: state.users.map((u) => (u.id === userId ? { ...u, ...updates } : u)),
        })),

      setAvailability: (userId, availability) => {
        set((state) => ({
          users: state.users.map((u) => (u.id === userId ? { ...u, availability } : u)),
        }))
        useToastStore.getState().addToast({
          title: 'Availability updated',
          message: `Status set to ${availability}.`,
          type: 'info',
        })
      },

      toggleStatus: (userId) => {
        const target = get().users.find((u) => u.id === userId)
        if (!target) return { ok: false, error: 'User not found.' }
        const nextStatus = target.status === 'active' ? 'inactive' : 'active'

        if (nextStatus === 'active' && isAgentRole(normalizeRole(target.role, target.tier))) {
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

      deleteUser: (userId) => {
        const target = get().users.find((u) => u.id === userId)
        if (!target) return { ok: false, error: 'User not found.' }
        set((state) => ({
          users: state.users.filter((u) => u.id !== userId),
        }))
        useToastStore.getState().addToast({
          title: 'User deleted',
          message: `${target.name} has been removed.`,
          type: 'info',
        })
        return { ok: true }
      },

      createAccount: ({ companyId, name, plan = 'Standard', slaTier = 'Standard', slaId = 'sla-std' }) => {
        if (!name?.trim()) return null
        const account = {
          id: nextUid('acc', accSeq++),
          companyId,
          name: name.trim(),
          plan,
          slaTier,
          slaId,
        }
        set((s) => ({ accounts: [account, ...s.accounts] }))
        useToastStore.getState().addToast({
          title: 'Customer account added',
          message: account.name,
          type: 'success',
        })
        return account
      },

      addKbArticle: ({ companyId, title, category = 'General', summary, body, tags = [], readTime = '3 min read' }) => {
        const article = {
          id: nextUid('kb', kbSeq++),
          companyId,
          title: title.trim(),
          category,
          summary: summary?.trim() || body.trim().slice(0, 110),
          body: body.trim(),
          tags,
          readTime,
        }
        set((s) => ({ kbArticles: [article, ...s.kbArticles] }))
        useToastStore.getState().addToast({
          title: 'KB article published',
          message: article.title,
          type: 'success',
        })
        return article
      },

      createCompany: ({
        name,
        industry = 'Technology',
        plan = 'Growth',
        adminName,
        adminEmail,
        purchaseAmount,
        startDate,
      }) => {
        if (!name?.trim() || !adminName?.trim() || !adminEmail?.trim()) {
          return { ok: false, error: 'Company name, Business Owner name, and email are required.' }
        }
        const duplicateAdmin = get().users.find(
          (u) => u.email.toLowerCase() === adminEmail.trim().toLowerCase()
        )
        if (duplicateAdmin) {
          return { ok: false, error: 'Email is already registered.' }
        }

        const limits = PLAN_LIMITS[plan] || PLAN_LIMITS.Growth
        const companyId = nextUid('comp', companySeq++)
        const createdDate = startDate ? new Date(startDate) : new Date()
        const trialEnd = new Date(createdDate.getTime() + 14 * 86400000)

        const newCompany = {
          id: companyId,
          name: name.trim(),
          industry,
          plan,
          status: 'trial',
          trialStartedAt: createdDate.toISOString(),
          trialEndsAt: trialEnd.toISOString(),
          renewalDate: trialEnd.toISOString().slice(0, 10),
          maxAgents: limits.maxAgents,
          maxTickets: limits.maxTickets,
          purchaseAmount: Number(purchaseAmount) || 0,
          createdAt: createdDate.toISOString(),
        }

        const newOwner = {
          id: nextUid('usr-owner', userSeq++),
          name: adminName.trim(),
          email: adminEmail.trim().toLowerCase(),
          role: 'BUSINESS_OWNER',
          tier: null,
          availability: 'online',
          companyId,
          status: 'active',
          phone: '+91 98000 10000',
          createdAt: new Date().toISOString(),
        }

        set((state) => ({
          companies: [newCompany, ...state.companies],
          users: [newOwner, ...state.users],
        }))

        usePermissionStore.getState().initCompanyPermissions(companyId)

        useToastStore.getState().addToast({
          title: 'Organization onboarded',
          message: `${newCompany.name} started on 14-day trial with ${newOwner.name}.`,
          type: 'success',
        })
        return { ok: true, company: newCompany, admin: newOwner }
      },

      updateCompany: (companyId, updates) => {
        set((state) => ({
          companies: state.companies.map((c) => {
            if (c.id !== companyId) return c
            const nextPlan = updates.plan || c.plan
            const limits = PLAN_LIMITS[nextPlan] || {
              maxAgents: c.maxAgents,
              maxTickets: c.maxTickets,
            }
            return {
              ...c,
              ...updates,
              maxAgents: updates.maxAgents ?? limits.maxAgents,
              maxTickets: updates.maxTickets ?? limits.maxTickets,
            }
          }),
        }))
        useToastStore.getState().addToast({
          title: 'Company updated',
          message: 'Organization settings saved.',
          type: 'success',
        })
      },
    }),
    {
      name: STORAGE_KEYS.USERS,
      version: 4,
      migrate: (persisted, version) => {
        if (version < 3 || !Array.isArray(persisted?.users)) {
          return {
            companies: SEED_COMPANIES,
            users: SEED_USERS,
            accounts: SEED_ACCOUNTS,
            kbArticles: SEED_KB_ARTICLES,
            developers: [],
          }
        }
        const normalizedUsers = persisted.users.map((u) => ({
          ...u,
          role: normalizeRole(u.role, u.tier) || u.role,
        }))
        let mergedUsers = normalizedUsers
        let mergedCompanies = Array.isArray(persisted.companies) ? persisted.companies : SEED_COMPANIES
        if (version < 4) {
          const existingIds = new Set(normalizedUsers.map((u) => u.id))
          const existingEmails = new Set(normalizedUsers.map((u) => (u.email || '').toLowerCase()))
          const missingUsers = SEED_USERS.filter(
            (u) => !existingIds.has(u.id) && !existingEmails.has((u.email || '').toLowerCase())
          )
          mergedUsers = [...normalizedUsers, ...missingUsers]

          const existingCompIds = new Set(mergedCompanies.map((c) => c.id))
          const missingComps = SEED_COMPANIES.filter((c) => !existingCompIds.has(c.id))
          mergedCompanies = [...mergedCompanies, ...missingComps]
        }
        return {
          ...persisted,
          companies: mergedCompanies,
          users: mergedUsers,
        }
      },
      storage: getSafeStorage('local'),
      partialize: (state) => ({
        companies: state.companies,
        users: state.users,
        accounts: state.accounts,
        kbArticles: state.kbArticles,
        branches: state.branches,
        customRoles: state.customRoles,
      }),
    }
  )
)

registerCrossTabSync(STORAGE_KEYS.USERS, useUserStore)
