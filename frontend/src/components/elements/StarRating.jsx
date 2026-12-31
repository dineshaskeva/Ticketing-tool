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
  const sizeClass = size === 'sm' ? 'icon-md' : size === 'lg' ? 'icon-2xl' : 'icon-lg'

  return (
    <div
      className={cn('inline-row-tight', className)}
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
              'rounded-1 transition-timing-function-cubic-bezier0-4x0x0-2x1 star-rating-button',
              readOnly ? 'star-rating-button-read-only' : 'clickable star-rating-button-not-read-only'
            )}
          >
            <Star
              className={cn(
                sizeClass,
                filled ? 'star-filled' : 'text-pale'
              )}
            />
          </button>
        )
      })}
    </div>
  )
}
