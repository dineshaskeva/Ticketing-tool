import { useEffect } from 'react'
import { useDispatch } from 'react-redux'
import { applyScheduledPlans } from '@/redux/slices/platformSlice'

const CHECK_EVERY_MS = 30000

/** Switch businesses to their scheduled plan once its date comes. Checks on start, then every 30 seconds. */
export function useScheduledPlans() {
  const dispatch = useDispatch()
  useEffect(() => {
    dispatch(applyScheduledPlans())
    const id = setInterval(() => dispatch(applyScheduledPlans()), CHECK_EVERY_MS)
    return () => clearInterval(id)
  }, [dispatch])
}
