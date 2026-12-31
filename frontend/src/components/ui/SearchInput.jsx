import { Search, X } from 'lucide-react'
import { cn } from '@/utils/helpers/cn'

export function SearchInput({
  value = '',
  onChange,
  placeholder = 'Search...',
  className = '',
  onKeyDown,
  ...props
}) {
  return (
    <div className={cn('search-input-row', className)}>
      <Search className="search-input-search-icon" />
      <input
        type="text"
        value={value}
        onChange={(e) => onChange?.(e.target.value)}
        onKeyDown={onKeyDown}
        placeholder={placeholder}
        className="search-input-2"
        {...props}
      />
      {value && (
        <button
          type="button"
          onClick={() => onChange?.('')}
          aria-label="Clear search"
          className="search-input-clear-search-button"
        >
          <X className="icon-sm" />
        </button>
      )}
    </div>
  )
}
