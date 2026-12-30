import { motion, useReducedMotion } from 'framer-motion'
import { Check } from 'lucide-react'
import { cn } from '@/utils/helpers/cn'

export function Stepper({ steps = [], currentStep = 0, className = '' }) {
  const shouldReduceMotion = useReducedMotion()

  return (
    <div className={cn('w-full', className)}>
      <div className="flex items-start justify-between">
        {steps.map((step, idx) => {
          const isCompleted = idx < currentStep
          const isActive = idx === currentStep
          const isLast = idx === steps.length - 1

          return (
            <div key={step.key || step.label || idx} className={cn('flex items-start', !isLast && 'flex-1')}>
              <div className="flex flex-col items-center text-center">
                <div
                  className={cn(
                    'w-8 h-8 rounded-full flex items-center justify-center text-xs font-semibold border-2 transition-colors',
                    isCompleted
                      ? 'bg-brand-600 border-brand-600 text-white'
                      : isActive
                      ? 'bg-white border-brand-600 text-brand-600 ring-4 ring-brand-50'
                      : 'bg-white border-slate-200 text-slate-400'
                  )}
                >
                  {isCompleted ? <Check className="w-4 h-4 stroke-[2.5]" /> : idx + 1}
                </div>
                <span
                  className={cn(
                    'mt-2 text-xs font-medium max-w-[90px] leading-tight',
                    isCompleted || isActive ? 'text-slate-900' : 'text-slate-400'
                  )}
                >
                  {step.label}
                </span>
                {step.sublabel && (
                  <span className="text-[11px] text-slate-400 mt-0.5 max-w-[96px] truncate">
                    {step.sublabel}
                  </span>
                )}
              </div>

              {!isLast && (
                <div className="flex-1 h-0.5 bg-slate-200 mx-2 mt-4 relative overflow-hidden rounded-full">
                  <motion.div
                    initial={shouldReduceMotion ? false : { scaleX: 0 }}
                    animate={{ scaleX: isCompleted ? 1 : 0 }}
                    transition={{ duration: 0.28, ease: 'easeOut' }}
                    style={{ transformOrigin: 'left' }}
                    className="absolute inset-0 bg-brand-600"
                  />
                </div>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}
