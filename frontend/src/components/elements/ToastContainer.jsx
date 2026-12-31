import { useEffect, useRef } from 'react'
import { notification } from 'antd'
import { useDispatch, useSelector } from 'react-redux'
import { removeToast } from '@/redux/slices/toastsSlice'

/** Shows the toasts from the store as Ant Design notifications. */
export function ToastContainer() {
  const dispatch = useDispatch()
  const toasts = useSelector((s) => s.toasts.toasts)
  const [api, holder] = notification.useNotification({ placement: 'topRight', showProgress: true })
  const shownIds = useRef(new Set())

  useEffect(() => {
    const currentIds = new Set(toasts.map((t) => t.id))
    shownIds.current.forEach((id) => {
      if (!currentIds.has(id)) api.destroy(id)
    })
    toasts.forEach((toast) => {
      if (shownIds.current.has(toast.id)) return
      api.open({
        key: toast.id,
        type: ['success', 'error', 'warning'].includes(toast.type) ? toast.type : 'info',
        title: toast.title,
        description: toast.message || undefined,
        duration: toast.duration > 0 ? toast.duration / 1000 : false,
        onClose: () => dispatch(removeToast(toast.id)),
      })
    })
    shownIds.current = currentIds
  }, [toasts, api, dispatch])

  return holder
}
