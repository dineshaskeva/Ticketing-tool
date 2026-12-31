import { Card, Statistic } from 'antd'
import { motion, useReducedMotion } from 'framer-motion'
import { useCountUp } from '@/hooks/useCountUp'
import { cn } from '@/utils/helpers/cn'

const TONE_ICON = {
  indigo: 'tone-primary',
  green: 'tone-primary',
  emerald: 'stat-card-tone-icon-emerald',
  amber: 'stat-card-tone-icon-amber',
  rose: 'stat-card-tone-icon-rose',
  sky: 'stat-card-tone-icon-sky',
  ink: 'stat-card-tone-icon-ink',
  lime: 'stat-card-tone-icon-lime',
}

const WAVE_COLOR = {
  indigo: 'var(--primary)',
  green: 'var(--primary)',
  emerald: 'var(--success)',
  amber: 'var(--warning)',
  rose: 'var(--danger-600)',
  sky: 'var(--sky-500)',
  ink: 'var(--primary-300)',
  lime: 'var(--primary-dark)',
}

export function StatCard({
  title,
  value = 0,
  formatter,
  prefix = '',
  suffix = '',
  icon,
  tone = 'indigo',
  surface = 'white',
  trend,
  subtitle,
  index = 0,
  onClick,
  className = '',
}) {
  const shouldReduceMotion = useReducedMotion()
  const numeric = typeof value === 'number' ? value : Number(value) || 0
  const animated = useCountUp(numeric, 800)

  const display = formatter
    ? formatter(animated)
    : `${prefix}${animated.toLocaleString('en-IN')}${suffix}`

  const isInk = surface === 'ink' || tone === 'ink'
  const isLime = surface === 'lime' || tone === 'lime'
  const waveColor = WAVE_COLOR[tone] || WAVE_COLOR.indigo

  return (
    <motion.div
      initial={shouldReduceMotion ? false : { opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.24, delay: Math.min(index * 0.05, 0.25) }}
      onClick={onClick}
      role={onClick ? 'button' : undefined}
      tabIndex={onClick ? 0 : undefined}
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
      className={className}
    >
      <Card
        variant="borderless"
        className="h-100 stat-card-shell"
        classNames={{
          body: cn(
            'stat-card-click-panel h-100',
            isInk
              ? 'stat-card-click-panel-ink'
              : isLime
              ? 'stat-card-click-panel-lime'
              : 'stat-card-click-panel-not-lime',
            onClick && 'stat-card-click-panel-click'
          ),
        }}
      >
        <div className="relative-z-10 can-shrink">
          <Statistic
            title={title}
            value={display}
            formatter={(text) => text}
            classNames={{
              title: cn('text-11px text-semibold caps', isInk ? 'stat-card-title-text-ink' : 'text-muted'),
              content: cn('text-3xl bold tabular mt-1-5', isInk ? 'on-primary' : 'text-ink'),
            }}
          />
          {(trend || subtitle) && (
            <div className="row text-small gap-2 mt-2">
              {trend && (
                <span
                  className={cn(
                    'text-semibold p-0-5x1-5 rounded-1-5',
                    isInk
                      ? 'stat-card-tone-icon-ink'
                      : trend.startsWith('-')
                      ? 'bg-danger-50 text-danger-700'
                      : 'tone-primary'
                  )}
                >
                  {trend}
                </span>
              )}
              {subtitle && (
                <span
                  className={cn(
                    'inline-row ellipsis gap-1-5',
                    isInk ? 'text-pale' : 'text-muted'
                  )}
                >
                  <span
                    className="rounded-full keep-size h-1-5 stat-card-label"
                    style={{ backgroundColor: waveColor }}
                  />
                  <span className="ellipsis">{subtitle}</span>
                </span>
              )}
            </div>
          )}
        </div>

        {icon && (
          <div
            className={cn(
              'stat-card-icon-box',
              TONE_ICON[tone] || TONE_ICON.indigo
            )}
          >
            {icon}
          </div>
        )}

        {/* Signature Askeva decorative SVG bottom wave */}
        <svg
          aria-hidden="true"
          viewBox="0 0 200 32"
          preserveAspectRatio="none"
          className="full-width pointer-events-none absolute stat-card-graphic"
        >
          <path
            d="M0 24 C 45 6, 95 32, 145 14 C 170 5, 188 18, 200 10 L 200 32 L 0 32 Z"
            fill={waveColor}
          />
        </svg>
      </Card>
    </motion.div>
  )
}
