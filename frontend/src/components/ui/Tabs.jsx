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
                'tabs-icon-button',
                isActive
                  ? 'tabs-icon-button-active askeva-tab-active'
                  : 'tabs-icon-button-inactive'
              )}
            >
              {tab.icon && <span className="tabs-icon-label">{tab.icon}</span>}
              <span>{tab.label}</span>
              {typeof tab.count === 'number' && (
                <span
                  className={cn(
                    'tabs-count-label',
                    isActive ? 'count-on-primary' : 'tone-neutral'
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
              'tabs-icon-button-2',
              isActive ? 'text-primary' : 'option-idle'
            )}
          >
            {tab.icon && <span className="tabs-icon-label-2">{tab.icon}</span>}
            <span>{tab.label}</span>
            {typeof tab.count === 'number' && (
              <span
                className={cn(
                  'tabs-count-label-2',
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
