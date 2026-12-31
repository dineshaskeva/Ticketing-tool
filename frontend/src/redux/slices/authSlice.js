import { createSlice } from '@reduxjs/toolkit'
import { verifyPassword } from '@/services/authService'
import { getRoleLabel, normalizeRole, ROLE_HOME_ROUTES } from '@/utils/domain/permissions'
import { STORAGE_KEYS } from '@/utils/storage/storageService'
import { addToast } from '@/redux/slices/toastsSlice'

const authSlice = createSlice({
  name: 'auth',
  initialState: { currentUser: null },
  reducers: {
    currentUserSet: (state, action) => {
      state.currentUser = action.payload
    },
    updateCurrentUser: (state, action) => {
      if (state.currentUser) state.currentUser = { ...state.currentUser, ...action.payload }
    },
  },
})

export const { currentUserSet, updateCurrentUser } = authSlice.actions

export const login =
  (identifier, password = '') =>
  (dispatch, getState) => {
    const normalized = identifier?.trim().toLowerCase()
    const digits = identifier?.replace(/\D/g, '') || ''
    const users = getState().users.users
    const match = users.find((u) => {
      if (u.email.toLowerCase() === normalized) return true
      if (digits.length >= 10 && u.phone) {
        const userDigits = u.phone.replace(/\D/g, '')
        return userDigits.endsWith(digits.slice(-10))
      }
      return false
    })
    if (!match) {
      return { ok: false, error: 'No account found with that email address or mobile number.' }
    }
    if (match.status !== 'active') {
      return { ok: false, error: 'This account is currently inactive. Contact your administrator.' }
    }
    if (match.passwordHash && !verifyPassword(password, match.passwordHash)) {
      return { ok: false, error: 'Invalid password. Please check your credentials.' }
    }
    const canonicalRole = normalizeRole(match.role, match.tier) || match.role
    const safeUser = { ...match, role: canonicalRole }
    delete safeUser.passwordHash
    dispatch(currentUserSet(safeUser))
    dispatch(addToast({
      title: `Welcome back, ${safeUser.name.split(' ')[0]}`,
      message: `Signed in as ${getRoleLabel(safeUser)}.`,
      type: 'success',
    }))
    return {
      ok: true,
      user: safeUser,
      homeRoute: ROLE_HOME_ROUTES[canonicalRole] || '/login',
    }
  }

export const logout = () => (dispatch) => {
  dispatch(currentUserSet(null))
  dispatch(addToast({
    title: 'Signed out',
    message: 'You have been logged out safely.',
    type: 'info',
  }))
}

export const switchRole =
  (role, navigate, options = {}) =>
  (dispatch, getState) => {
    const canonicalRole = normalizeRole(role, options.tier) || role
    const users = getState().users.users
    const match =
      (options.companyId
        ? users.find((u) => {
            const uRole = normalizeRole(u.role, u.tier)
            if (uRole !== canonicalRole || u.status !== 'active') return false
            if (u.companyId !== options.companyId) return false
            if (options.tier && u.tier !== options.tier) return false
            return true
          })
        : null) ||
      users.find((u) => {
        const uRole = normalizeRole(u.role, u.tier)
        if (uRole !== canonicalRole || u.status !== 'active') return false
        if (options.tier && u.tier !== options.tier) return false
        return true
      })

    if (!match) {
      dispatch(addToast({
        title: 'Role unavailable',
        message: `No active user found for ${canonicalRole}.`,
        type: 'error',
      }))
      return null
    }

    const sessionUser = { ...match, role: canonicalRole }
    const home = ROLE_HOME_ROUTES[canonicalRole] || '/login'
    if (typeof navigate === 'function') {
      navigate(home, { replace: true })
    }
    dispatch(currentUserSet(sessionUser))
    dispatch(addToast({
      title: `Switched to ${getRoleLabel(sessionUser)}`,
      message: `Viewing workspace as ${sessionUser.name}.`,
      type: 'info',
    }))
    return sessionUser
  }

export const authPersist = {
  key: 'auth',
  storageKey: STORAGE_KEYS.SESSION,
  storage: 'session',
  version: 3,
  migrate: (persisted) => {
    if (!persisted?.currentUser) return { currentUser: null }
    const canonical = normalizeRole(persisted.currentUser.role, persisted.currentUser.tier)
    if (!canonical) return { currentUser: null }
    return {
      ...persisted,
      currentUser: { ...persisted.currentUser, role: canonical },
    }
  },
}

export default authSlice.reducer
