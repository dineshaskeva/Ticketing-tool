import { motion, useReducedMotion } from 'framer-motion'
import { useCountUp } from '@/hooks/useCountUp'
import { cn } from '@/utils/helpers/cn'

const TONE_ICON = {
  indigo: 'bg-brand-100 text-brand-700',
  green: 'bg-brand-100 text-brand-700',
  emerald: 'bg-emerald-100 text-emerald-700',
  amber: 'bg-amber-100 text-amber-700',
  rose: 'bg-rose-100 text-rose-700',
  sky: 'bg-sky-100 text-sky-700',
  ink: 'bg-white/10 text-brand-300',
  lime: 'bg-brand-200/70 text-ink-900',
}

const WAVE_COLOR = {
  indigo: '#2e9e2b',
  green: '#2e9e2b',
  emerald: '#10b981',
  amber: '#f59e0b',
  rose: '#e11d48',
  sky: '#0ea5e9',
  ink: '#7fd63b',
  lime: '#237820',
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
  const waveHex = WAVE_COLOR[tone] || WAVE_COLOR.indigo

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
      className={cn(
        'relative overflow-hidden rounded-xl border shadow-sm p-5 flex items-start justify-between gap-4 transition-all',
        isInk
          ? 'bg-ink-900 border-ink-800 text-white'
          : isLime
          ? 'bg-brand-100 border-brand-200 text-ink-900'
          : 'bg-white border-slate-200/90 text-ink-900',
        onClick && 'cursor-pointer hover:-translate-y-0.5 hover:shadow-md',
        className
      )}
    >
      <div className="min-w-0 relative z-10">
        <p
          className={cn(
            'text-[11px] font-semibold uppercase tracking-wider',
            isInk ? 'text-emerald-200/75' : 'text-slate-500'
          )}
        >
          {title}
        </p>
        <p
          className={cn(
            'text-2xl font-bold mt-1.5 tabular-nums',
            isInk ? 'text-white' : 'text-ink-900'
          )}
        >
          {display}
        </p>
        {(trend || subtitle) && (
          <div className="flex items-center gap-2 mt-2 text-xs">
            {trend && (
              <span
                className={cn(
                  'font-semibold px-1.5 py-0.5 rounded-md',
                  isInk
                    ? 'bg-white/10 text-brand-300'
                    : trend.startsWith('-')
                    ? 'bg-rose-50 text-rose-700'
                    : 'bg-brand-100 text-brand-700'
                )}
              >
                {trend}
              </span>
            )}
            {subtitle && (
              <span
                className={cn(
                  'inline-flex items-center gap-1.5 truncate',
                  isInk ? 'text-slate-300' : 'text-slate-500'
                )}
              >
                <span
                  className="w-1.5 h-1.5 rounded-full shrink-0"
                  style={{ backgroundColor: waveHex }}
                />
                <span className="truncate">{subtitle}</span>
              </span>
            )}
          </div>
        )}
      </div>

      {icon && (
        <div
          className={cn(
            'relative z-10 w-10 h-10 rounded-xl flex items-center justify-center shrink-0',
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
        className="pointer-events-none absolute bottom-0 left-0 right-0 w-full h-6 opacity-[0.14]"
      >
        <path
          d="M0 24 C 45 6, 95 32, 145 14 C 170 5, 188 18, 200 10 L 200 32 L 0 32 Z"
          fill={waveHex}
        />
      </svg>
    </motion.div>
  )
}
