import { motion, useReducedMotion } from 'framer-motion'
import { Check } from 'lucide-react'
import { cn } from '@/utils/helpers/cn'

export function Stepper({ steps = [], currentStep = 0, className = '' }) {
  const shouldReduceMotion = useReducedMotion()

  return (
    <div className={cn('full-width', className)}>
      <div className="stepper-bar">
        {steps.map((step, idx) => {
          const isCompleted = idx < currentStep
          const isActive = idx === currentStep
          const isLast = idx === steps.length - 1

          return (
            <div key={step.key || step.label || idx} className={cn('stepper-sublabel-row', !isLast && 'fill-space')}>
              <div className="stepper-sublabel-column">
                <div
                  className={cn(
                    'stepper-icon-box',
                    isCompleted
                      ? 'fill-primary-outlined'
                      : isActive
                      ? 'stepper-icon-box-active'
                      : 'step-idle'
                  )}
                >
                  {isCompleted ? <Check className="stepper-check-icon" /> : idx + 1}
                </div>
                <span
                  className={cn(
                    'stepper-label',
                    isCompleted || isActive ? 'text-strong' : 'text-faint'
                  )}
                >
                  {step.label}
                </span>
                {step.sublabel && (
                  <span className="stepper-sublabel">
                    {step.sublabel}
                  </span>
                )}
              </div>

              {!isLast && (
                <div className="stepper-box">
                  <motion.div
                    initial={shouldReduceMotion ? false : { scaleX: 0 }}
                    animate={{ scaleX: isCompleted ? 1 : 0 }}
                    transition={{ duration: 0.28, ease: 'easeOut' }}
                    style={{ transformOrigin: 'left' }}
                    className="stepper-layer"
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
