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
      <Search className="icon-md text-faint pointer-events-none absolute-left-3" />
      <input
        type="text"
        value={value}
        onChange={(e) => onChange?.(e.target.value)}
        onKeyDown={onKeyDown}
        placeholder={placeholder}
        className="input input-sm full-width-pl-9 search-input-2"
        {...props}
      />
      {value && (
        <button
          type="button"
          onClick={() => onChange?.('')}
          aria-label="Clear search"
          className="text-faint hover-bg-surface-subtle absolute rounded-1 p-0-5 search-input-clear-search-button"
        >
          <X className="icon-sm" />
        </button>
      )}
    </div>
  )
}
