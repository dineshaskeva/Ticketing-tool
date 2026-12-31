import { create } from 'zustand'

let toastSeq = 1

export const useToastStore = create((set) => ({
  toasts: [],
  addToast: ({ title, message = '', type = 'info', duration = 3000 }) => {
    const id = `toast-${toastSeq++}-${Date.now()}`
    set((state) => ({
      toasts: [...state.toasts, { id, title, message, type, duration }],
    }))
    if (duration > 0) {
      setTimeout(() => {
        set((state) => ({
          toasts: state.toasts.filter((t) => t.id !== id),
        }))
      }, duration)
    }
    return id
  },
  removeToast: (id) =>
    set((state) => ({
      toasts: state.toasts.filter((t) => t.id !== id),
    })),
}))
