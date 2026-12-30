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
      <div className={cn('flex items-center gap-1.5 flex-wrap', className)} role="tablist">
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
                'inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-all cursor-pointer border',
                isActive
                  ? 'askeva-tab-active border-brand-700 shadow-sm'
                  : 'bg-white border-slate-200 text-slate-600 hover:border-brand-300 hover:text-ink-900'
              )}
            >
              {tab.icon && <span className="w-3.5 h-3.5 inline-flex items-center">{tab.icon}</span>}
              <span>{tab.label}</span>
              {typeof tab.count === 'number' && (
                <span
                  className={cn(
                    'px-1.5 py-0.5 text-[10px] font-bold rounded-full',
                    isActive ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-600'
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
      className={cn('flex items-center gap-1 border-b border-slate-200 overflow-x-auto', className)}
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
              'relative inline-flex items-center gap-2 px-3.5 py-2.5 text-sm font-medium whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 rounded-t-lg',
              isActive ? 'text-brand-600' : 'text-slate-600 hover:text-slate-900'
            )}
          >
            {tab.icon && <span className="w-4 h-4 inline-flex items-center">{tab.icon}</span>}
            <span>{tab.label}</span>
            {typeof tab.count === 'number' && (
              <span
                className={cn(
                  'px-1.5 py-0.5 text-[11px] font-semibold rounded-full',
                  isActive ? 'bg-brand-100 text-brand-700' : 'bg-slate-100 text-slate-600'
                )}
              >
                {tab.count}
              </span>
            )}
            {isActive && (
              <motion.span
                layoutId={shouldReduceMotion ? undefined : `tab-underline-${groupId}`}
                transition={{ duration: 0.2 }}
                className="absolute bottom-0 left-0 right-0 h-0.5 bg-brand-600 rounded-full"
              />
            )}
          </button>
        )
      })}
    </div>
  )
}
