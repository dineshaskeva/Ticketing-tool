import { motion, useReducedMotion } from 'framer-motion'
import { Check } from 'lucide-react'
import { cn } from '@/utils/helpers/cn'

export function Stepper({ steps = [], currentStep = 0, className = '' }) {
  const shouldReduceMotion = useReducedMotion()

  return (
    <div className={cn('full-width', className)}>
      <div className="row-top between">
        {steps.map((step, idx) => {
          const isCompleted = idx < currentStep
          const isActive = idx === currentStep
          const isLast = idx === steps.length - 1

          return (
            <div key={step.key || step.label || idx} className={cn('row-top', !isLast && 'fill-space')}>
              <div className="row column-center">
                <div
                  className={cn(
                    'row text-small rounded-full size-8 text-semibold stepper-icon-box',
                    isCompleted
                      ? 'fill-primary-outlined'
                      : isActive
                      ? 'stepper-icon-box-active'
                      : 'step-idle'
                  )}
                >
                  {isCompleted ? <Check className="icon-md stepper-check-icon" /> : idx + 1}
                </div>
                <span
                  className={cn(
                    'medium mt-2 leading-1-25 stepper-label',
                    isCompleted || isActive ? 'text-strong' : 'text-faint'
                  )}
                >
                  {step.label}
                </span>
                {step.sublabel && (
                  <span className="text-tiny-faint ellipsis mt-0-5 stepper-sublabel">
                    {step.sublabel}
                  </span>
                )}
              </div>

              {!isLast && (
                <div className="rounded-full overflow-hidden fill-space ml-2 bar-neutral stepper-box">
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
