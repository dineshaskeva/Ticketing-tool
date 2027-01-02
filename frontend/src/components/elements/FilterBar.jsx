import { Tag } from 'antd'
import { X } from 'lucide-react'
import { Button } from '@/components/elements/Button'
import { Input } from '@/components/elements/Input'
import { SearchInput } from '@/components/elements/SearchInput'
import { Select } from '@/components/elements/Select'
import { cn } from '@/utils/helpers/cn'
import { formatDate } from '@/utils/helpers/formatters'

const getEmptyValue = (filter) => (filter.type === 'date' ? '' : filter.options[0].value)
const isActive = (filter) => filter.value !== getEmptyValue(filter)

function getValueLabel(filter) {
  if (filter.type === 'date') return formatDate(filter.value)
  return filter.options.find((o) => String(o.value) === String(filter.value))?.label ?? filter.value
}

/**
 * Search and filters of a page. The filters in use are listed below, where each can be removed.
 * search: { value, onChange(text), placeholder }
 * filters: [{ label, value, onChange(value), options }] or [{ label, type: 'date', value, onChange }].
 *   The first option means "no filter". Falsy items are skipped.
 * `onChange` runs after any change, for example to go back to page 1. `count` is the number of results.
 * `actions` sit on the right, `children` below. `embedded` leaves out the card, for use inside one.
 */
export function FilterBar({ search, filters = [], count, onChange, actions, embedded = false, children }) {
  const shown = filters.filter(Boolean)
  const active = shown.filter(isActive)
  const searchText = search?.value?.trim()

  const change = (target, value) => {
    target.onChange(value)
    onChange?.()
  }
  const clearAll = () => {
    active.forEach((filter) => filter.onChange(getEmptyValue(filter)))
    search?.onChange('')
    onChange?.()
  }

  return (
    <div className={cn('filter-bar', !embedded && 'toolbar-box')}>
      <div className="filter-bar-row">
        {search && (
          <SearchInput
            value={search.value}
            onChange={(text) => change(search, text)}
            placeholder={search.placeholder}
            aria-label={search.placeholder}
            className="filter-bar-search"
          />
        )}
        {shown.map((filter) => {
          const props = {
            bare: true,
            size: 'small',
            'aria-label': filter.label,
            value: filter.value,
            onChange: (e) => change(filter, e.target.value),
            className: cn('filter-bar-field', isActive(filter) && 'filter-bar-field-active'),
          }
          return filter.type === 'date' ? (
            <Input key={filter.label} type="date" placeholder={filter.label} {...props} />
          ) : (
            <Select key={filter.label} options={filter.options} {...props} />
          )
        })}
        {actions && <div className="filter-bar-actions">{actions}</div>}
      </div>

      {(active.length > 0 || searchText) && (
        <div className="filter-bar-summary">
          {count !== undefined && (
            <strong className="text-strong" aria-live="polite">
              {count} {count === 1 ? 'result' : 'results'}
            </strong>
          )}
          {searchText && (
            <Tag className="filter-bar-chip" closable onClose={() => change(search, '')}>
              Search: <strong>{searchText}</strong>
            </Tag>
          )}
          {active.map((filter) => (
            <Tag
              key={filter.label}
              className="filter-bar-chip"
              closable
              onClose={() => change(filter, getEmptyValue(filter))}
            >
              {filter.label}: <strong>{getValueLabel(filter)}</strong>
            </Tag>
          ))}
          <Button variant="ghost" size="sm" leftIcon={<X className="icon-sm" />} onClick={clearAll}>
            Clear all
          </Button>
        </div>
      )}
      {children}
    </div>
  )
}
