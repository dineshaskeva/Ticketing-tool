import { motion, useReducedMotion } from 'framer-motion'
import { Tooltip } from '@/components/elements/Tooltip'
import { cn } from '@/utils/helpers/cn'
import { getSlaStatus } from '@/utils/domain/sla'

const SIZE_CONFIG = {
  sm: { box: 28, stroke: 3, text: 'slaring-sm-text' },
  md: { box: 40, stroke: 3.5, text: 'slaring-md-text' },
  lg: { box: 64, stroke: 5, text: 'slaring-lg-text' },
}

const RISK_STYLES = {
  met: { stroke: '#10B981', text: 'text-success-dark', pulse: false },
  healthy: { stroke: '#10B981', text: 'text-success-dark', pulse: false },
  warning: { stroke: '#F59E0B', text: 'text-warning-dark', pulse: false },
  critical: { stroke: '#EF4444', text: 'text-danger-dark', pulse: true },
  breached: { stroke: '#EF4444', text: 'text-danger-dark', pulse: true },
}

export function SLARing({ ticket, size = 'md', showLabel = false, className = '' }) {
  const shouldReduceMotion = useReducedMotion()
  const sla = getSlaStatus(ticket)
  const cfg = SIZE_CONFIG[size] || SIZE_CONFIG.md
  const style = RISK_STYLES[sla.riskLevel] || RISK_STYLES.healthy

  const radius = (cfg.box - cfg.stroke) / 2
  const circumference = 2 * Math.PI * radius
  const dashOffset = circumference - (sla.percentRemaining / 100) * circumference

  const ringEl = (
    <div className={cn('inline-row-wide', className)}>
      <motion.div
        animate={
          style.pulse && !shouldReduceMotion
            ? { scale: [1, 1.06, 1] }
            : undefined
        }
        transition={
          style.pulse && !shouldReduceMotion
            ? { duration: 1.8, repeat: Infinity, ease: 'easeInOut' }
            : undefined
        }
        className="slaring-percent-remaining-row"
        style={{ width: cfg.box, height: cfg.box }}
      >
        <svg width={cfg.box} height={cfg.box} className="slaring-graphic">
          <circle
            cx={cfg.box / 2}
            cy={cfg.box / 2}
            r={radius}
            fill="none"
            stroke="#E2E8F0"
            strokeWidth={cfg.stroke}
          />
          <motion.circle
            cx={cfg.box / 2}
            cy={cfg.box / 2}
            r={radius}
            fill="none"
            stroke={style.stroke}
            strokeWidth={cfg.stroke}
            strokeLinecap="round"
            strokeDasharray={circumference}
            initial={shouldReduceMotion ? false : { strokeDashoffset: circumference }}
            animate={{ strokeDashoffset: dashOffset }}
            transition={{ duration: 0.28, ease: 'easeOut' }}
          />
        </svg>
        <span
          className={cn(
            'slaring-percent-remaining-label',
            size === 'sm' ? 'slaring-percent-remaining-label-sm' : size === 'lg' ? 'slaring-md-text' : 'slaring-sm-text',
            style.text
          )}
        >
          {sla.percentRemaining}%
        </span>
      </motion.div>
      {showLabel && (
        <span className={cn('slaring-label', cfg.text, style.text)}>{sla.label}</span>
      )}
    </div>
  )

  return showLabel ? ringEl : <Tooltip content={`SLA: ${sla.label}`}>{ringEl}</Tooltip>
}
