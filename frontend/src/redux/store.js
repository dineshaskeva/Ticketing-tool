import { combineReducers, configureStore } from '@reduxjs/toolkit'
import { ticketingApi } from '@/redux/apis/ticketingApi'
import { loadPersistedState, setupPersistence } from '@/redux/persistence'
import authReducer, { authPersist } from '@/redux/slices/authSlice'
import financeReducer, { financePersist } from '@/redux/slices/financeSlice'
import internalSupportReducer, { internalSupportPersist } from '@/redux/slices/internalSupportSlice'
import notificationsReducer, { notificationsPersist } from '@/redux/slices/notificationsSlice'
import permissionsReducer, { permissionsPersist } from '@/redux/slices/permissionsSlice'
import platformReducer, { platformPersist } from '@/redux/slices/platformSlice'
import ticketsReducer, { ticketsPersist } from '@/redux/slices/ticketsSlice'
import toastsReducer from '@/redux/slices/toastsSlice'
import usersReducer, { usersPersist } from '@/redux/slices/usersSlice'

const rootReducer = combineReducers({
  auth: authReducer,
  finance: financeReducer,
  internalSupport: internalSupportReducer,
  notifications: notificationsReducer,
  permissions: permissionsReducer,
  platform: platformReducer,
  tickets: ticketsReducer,
  toasts: toastsReducer,
  users: usersReducer,
  [ticketingApi.reducerPath]: ticketingApi.reducer,
})

const persistConfigs = [
  authPersist,
  financePersist,
  internalSupportPersist,
  notificationsPersist,
  permissionsPersist,
  platformPersist,
  ticketsPersist,
  usersPersist,
]

const initialStates = rootReducer(undefined, { type: '@@init' })

export const store = configureStore({
  reducer: rootReducer,
  preloadedState: loadPersistedState(persistConfigs, initialStates),
  middleware: (getDefaultMiddleware) => getDefaultMiddleware().concat(ticketingApi.middleware),
})

setupPersistence(store, persistConfigs)
