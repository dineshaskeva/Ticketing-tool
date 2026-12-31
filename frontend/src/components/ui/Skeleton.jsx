import { cn } from '@/utils/helpers/cn'

export function Skeleton({ className = '' }) {
  return <div className={cn('skeleton-box animate-shimmer', className)} />
}

export function SkeletonCard() {
  return (
    <div className="skeleton-card">
      <Skeleton className="skeleton" />
      <Skeleton className="skeleton-2" />
      <Skeleton className="skeleton-3" />
    </div>
  )
}

export function SkeletonTable({ rows = 5, cols = 5 }) {
  return (
    <div className="skeleton-box-2">
      <div className="skeleton-bar">
        <Skeleton className="skeleton-4" />
        <Skeleton className="skeleton-5" />
      </div>
      <div className="divided-list">
        {Array.from({ length: rows }).map((_, rIdx) => (
          <div key={rIdx} className="skeleton-row">
            {Array.from({ length: cols }).map((__, cIdx) => (
              <Skeleton
                key={cIdx}
                className={cn('skeleton-6', cIdx === 0 ? 'skeleton-6-idx' : cIdx === 1 ? 'fill-space' : 'skeleton-6-not-idx')}
              />
            ))}
          </div>
        ))}
      </div>
    </div>
  )
}
