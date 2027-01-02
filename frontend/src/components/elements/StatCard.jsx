import { Card, Statistic } from 'antd'
import { motion, useReducedMotion } from 'framer-motion'
import { useCountUp } from '@/hooks/useCountUp'
import { cn } from '@/utils/helpers/cn'

const TONES = {
  indigo: 'stat-card-green',
  green: 'stat-card-green',
  emerald: 'stat-card-emerald',
  amber: 'stat-card-amber',
  orange: 'stat-card-orange',
  rose: 'stat-card-rose',
  sky: 'stat-card-sky',
  violet: 'stat-card-violet',
}

/**
 * One number on a dashboard.
 * value: a number counts up; text such as "95%" is shown as it is
 * active: for cards that filter a list, marks the chosen one
 */
export function StatCard({
  title,
  value = 0,
  formatter,
  prefix = '',
  suffix = '',
  icon,
  tone = 'green',
  trend,
  subtitle,
  index = 0,
  onClick,
  active,
  className = '',
}) {
  const shouldReduceMotion = useReducedMotion()
  const isText = typeof value === 'string' && Number.isNaN(Number(value))
  const animated = useCountUp(isText ? 0 : value, 800)

  const display = isText
    ? value
    : formatter
    ? formatter(animated)
    : `${prefix}${animated.toLocaleString('en-IN')}${suffix}`

  return (
    <motion.div
      initial={shouldReduceMotion ? false : { opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.24, delay: Math.min(index * 0.05, 0.25) }}
      onClick={onClick}
      role={onClick ? 'button' : undefined}
      tabIndex={onClick ? 0 : undefined}
      aria-pressed={onClick ? active : undefined}
      onKeyDown={
        onClick
          ? (e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault()
                onClick()
              }
            }
          : undefined
      }
      className={cn('stat-card', onClick && 'stat-card-clickable', active && 'stat-card-active', className)}
    >
      <Card
        variant="borderless"
        className="stat-card-shell h-100"
        classNames={{
          body: cn('stat-card-body', TONES[tone] || TONES.green),
        }}
      >
        <div className="stat-card-smoke" aria-hidden="true" />
        <div className="stat-card-head">
          <Statistic
            value={display}
            formatter={(text) => text}
            classNames={{ content: 'stat-card-value' }}
          />
          {icon && <span className="stat-card-icon">{icon}</span>}
        </div>
        <div className="stat-card-title">{title}</div>
        {(trend || subtitle) && (
          <div className="stat-card-foot">
            {trend && (
              <span className={cn('stat-card-trend', trend.startsWith('-') && 'stat-card-trend-down')}>
                {trend}
              </span>
            )}
            {subtitle && <span>{subtitle}</span>}
          </div>
        )}
      </Card>
    </motion.div>
  )
}
