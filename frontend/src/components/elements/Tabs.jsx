import { useId } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import { cn } from '@/utils/helpers/cn'

export function Tabs({
  tabs = [],
  activeTab,
  onChange,
  variant = 'underline',
  className = '',
}) {
  const groupId = useId()
  const shouldReduceMotion = useReducedMotion()

  if (variant === 'pills') {
    return (
      <div className={cn('wrap-row-sm', className)} role="tablist">
        {tabs.map((tab) => {
          const isActive = tab.key === activeTab
          return (
            <button
              key={tab.key}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => onChange?.(tab.key)}
              className={cn(
                'inline-row text-small rounded-full nowrap text-semibold tabs-icon-button',
                isActive
                  ? 'shadow tabs-icon-button-active askeva-tab-active'
                  : 'choice-idle text-secondary hover-ink'
              )}
            >
              {tab.icon && <span className="inline-row icon-sm">{tab.icon}</span>}
              <span>{tab.label}</span>
              {typeof tab.count === 'number' && (
                <span
                  className={cn(
                    'rounded-full text-10px bold p-0-5x1-5',
                    isActive ? 'on-primary count-on-primary' : 'tone-neutral'
                  )}
                >
                  {tab.count}
                </span>
              )}
            </button>
          )
        })}
      </div>
    )
  }

  return (
    <div
      className={cn('tabs-row', className)}
      role="tablist"
    >
      {tabs.map((tab) => {
        const isActive = tab.key === activeTab
        return (
          <button
            key={tab.key}
            type="button"
            role="tab"
            aria-selected={isActive}
            onClick={() => onChange?.(tab.key)}
            className={cn(
              'inline-row text-body nowrap medium gap-2 tabs-icon-button-2',
              isActive ? 'text-primary' : 'option-idle'
            )}
          >
            {tab.icon && <span className="inline-row icon-md">{tab.icon}</span>}
            <span>{tab.label}</span>
            {typeof tab.count === 'number' && (
              <span
                className={cn(
                  'text-11px rounded-full text-semibold p-0-5x1-5',
                  isActive ? 'tone-primary' : 'tone-neutral'
                )}
              >
                {tab.count}
              </span>
            )}
            {isActive && (
              <motion.span
                layoutId={shouldReduceMotion ? undefined : `tab-underline-${groupId}`}
                transition={{ duration: 0.2 }}
                className="tabs-label"
              />
            )}
          </button>
        )
      })}
    </div>
  )
}
