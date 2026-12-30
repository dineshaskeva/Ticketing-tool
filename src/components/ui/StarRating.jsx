import { useState } from 'react'
import { Star } from 'lucide-react'
import { cn } from '@/utils/helpers/cn'

export function StarRating({
  value = 0,
  onChange,
  readOnly = false,
  size = 'md',
  className = '',
}) {
  const [hovered, setHovered] = useState(0)
  const displayValue = hovered || value
  const sizeClass = size === 'sm' ? 'w-4 h-4' : size === 'lg' ? 'w-7 h-7' : 'w-5 h-5'

  return (
    <div
      className={cn('inline-flex items-center gap-1', className)}
      onMouseLeave={() => !readOnly && setHovered(0)}
    >
      {[1, 2, 3, 4, 5].map((star) => {
        const filled = star <= displayValue
        return (
          <button
            key={star}
            type="button"
            disabled={readOnly}
            aria-label={`Rate ${star} out of 5 stars`}
            onMouseEnter={() => !readOnly && setHovered(star)}
            onClick={() => !readOnly && onChange?.(star)}
            className={cn(
              'transition-transform focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 rounded',
              readOnly ? 'cursor-default' : 'cursor-pointer hover:scale-110'
            )}
          >
            <Star
              className={cn(
                sizeClass,
                filled ? 'fill-amber-400 text-amber-400' : 'text-slate-300'
              )}
            />
          </button>
        )
      })}
    </div>
  )
}
