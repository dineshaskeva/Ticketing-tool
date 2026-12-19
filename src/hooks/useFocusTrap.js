import { useEffect } from 'react'

const FOCUSABLE_SELECTOR =
  'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])'

/**
 * Trap keyboard focus inside `containerRef` while `active` is true,
 * and restore focus to the previously focused element when closed.
 */
export function useFocusTrap(containerRef, active) {
  useEffect(() => {
    if (!active) return
    const previousActive = document.activeElement
    const container = containerRef.current
    if (!container) return

    const focusFirst = () => {
      const focusables = container.querySelectorAll(FOCUSABLE_SELECTOR)
      if (focusables.length > 0) {
        focusables[0].focus()
      }
    }

    const rafId = requestAnimationFrame(focusFirst)

    const handleTab = (e) => {
      if (e.key !== 'Tab') return
      const focusables = Array.from(container.querySelectorAll(FOCUSABLE_SELECTOR))
      if (focusables.length === 0) return

      const first = focusables[0]
      const last = focusables[focusables.length - 1]

      if (e.shiftKey) {
        if (document.activeElement === first || !container.contains(document.activeElement)) {
          e.preventDefault()
          last.focus()
        }
      } else if (document.activeElement === last || !container.contains(document.activeElement)) {
        e.preventDefault()
        first.focus()
      }
    }

    document.addEventListener('keydown', handleTab)
    return () => {
      cancelAnimationFrame(rafId)
      document.removeEventListener('keydown', handleTab)
      if (previousActive && typeof previousActive.focus === 'function') {
        previousActive.focus()
      }
    }
  }, [containerRef, active])
}
