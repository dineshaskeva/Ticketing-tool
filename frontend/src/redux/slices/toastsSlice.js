import { createSlice } from '@reduxjs/toolkit'

let toastSeq = 1

const toastsSlice = createSlice({
  name: 'toasts',
  initialState: { toasts: [] },
  reducers: {
    toastAdded: (state, action) => {
      state.toasts.push(action.payload)
    },
    removeToast: (state, action) => {
      state.toasts = state.toasts.filter((t) => t.id !== action.payload)
    },
  },
})

export const { toastAdded, removeToast } = toastsSlice.actions

export const addToast =
  ({ title, message = '', type = 'info', duration = 3000 }) =>
  (dispatch) => {
    const id = `toast-${toastSeq++}-${Date.now()}`
    dispatch(toastAdded({ id, title, message, type, duration }))
    if (duration > 0) {
      setTimeout(() => dispatch(removeToast(id)), duration)
    }
    return id
  }

export default toastsSlice.reducer
