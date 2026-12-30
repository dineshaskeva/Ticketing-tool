import { motion, useReducedMotion } from 'framer-motion'
import { Tooltip } from '@/components/ui/Tooltip'
import { cn } from '@/utils/helpers/cn'
import { getSlaStatus } from '@/utils/domain/sla'

const SIZE_CONFIG = {
  sm: { box: 28, stroke: 3, text: 'text-[10px]' },
  md: { box: 40, stroke: 3.5, text: 'text-xs' },
  lg: { box: 64, stroke: 5, text: 'text-sm' },
}

const RISK_STYLES = {
  met: { stroke: '#10B981', text: 'text-emerald-700', pulse: false },
  healthy: { stroke: '#10B981', text: 'text-emerald-700', pulse: false },
  warning: { stroke: '#F59E0B', text: 'text-amber-700', pulse: false },
  critical: { stroke: '#EF4444', text: 'text-rose-700', pulse: true },
  breached: { stroke: '#EF4444', text: 'text-rose-700', pulse: true },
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
    <div className={cn('inline-flex items-center gap-2', className)}>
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
        className="relative inline-flex items-center justify-center shrink-0"
        style={{ width: cfg.box, height: cfg.box }}
      >
        <svg width={cfg.box} height={cfg.box} className="-rotate-90">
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
            'absolute font-semibold tabular-nums',
            size === 'sm' ? 'text-[8px]' : size === 'lg' ? 'text-xs' : 'text-[10px]',
            style.text
          )}
        >
          {sla.percentRemaining}%
        </span>
      </motion.div>
      {showLabel && (
        <span className={cn('font-medium', cfg.text, style.text)}>{sla.label}</span>
      )}
    </div>
  )

  return showLabel ? ringEl : <Tooltip content={`SLA: ${sla.label}`}>{ringEl}</Tooltip>
}
