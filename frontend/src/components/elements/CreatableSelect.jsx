import { useEffect, useId, useRef, useState } from 'react'
import { Check, ChevronDown, Plus } from 'lucide-react'
import { cn } from '@/utils/helpers/cn'

export function CreatableSelect({
  label,
  value,
  onChange,
  options = [],
  onAddOption,
  placeholder = 'Select option...',
  addPlaceholder = 'Type new option...',
  addButtonLabel = 'Add',
  required = false,
  error,
  className = '',
}) {
  const [open, setOpen] = useState(false)
  const [draft, setDraft] = useState('')
  const ref = useRef(null)
  const inputRef = useRef(null)
  const generatedId = useId()

  useEffect(() => {
    if (!open) return
    const handleOutside = (e) => {
      if (ref.current && !ref.current.contains(e.target)) {
        setOpen(false)
      }
    }
    const handleEscape = (e) => {
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('mousedown', handleOutside)
    document.addEventListener('keydown', handleEscape)
    return () => {
      document.removeEventListener('mousedown', handleOutside)
      document.removeEventListener('keydown', handleEscape)
    }
  }, [open])

  const normalizedOptions = options.map((opt) =>
    typeof opt === 'string' ? { value: opt, label: opt } : opt
  )

  const selectedOption = normalizedOptions.find((o) => o.value === value)

  const handleAdd = () => {
    const clean = draft.trim()
    if (!clean) return
    onAddOption?.(clean)
    onChange?.(clean)
    setDraft('')
    setOpen(false)
  }

  return (
    <div ref={ref} className={cn('creatable-select-block', className)}>
      {label && (
        <label htmlFor={generatedId} className="text-body block medium mb-1-5-body">
          {label}
          {required && <span className="required-mark required-mark-spaced">*</span>}
        </label>
      )}

      <button
        id={generatedId}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
        className={cn(
          'creatable-select-open-button',
          error ? 'creatable-select-open-button-error' : 'edge-hover',
          selectedOption ? 'text-strong' : 'text-faint'
        )}
      >
        <span className="ellipsis">{selectedOption ? selectedOption.label : placeholder}</span>
        <ChevronDown
          className={cn(
            'icon-md text-faint keep-size transition-timing-function-cubic-bezier0-4x0x0-2x1 creatable-select-chevron-down-icon',
            open && 'flipped'
          )}
        />
      </button>

      {open && (
        <div className="rounded-3-border overflow-hidden mt-1-5 bg-surface absolute creatable-select-box">
          <div role="listbox" className="overflow-y-auto pb-1 pad-top creatable-select-block-2">
            {normalizedOptions.length === 0 ? (
              <div className="text-small text-faint p-2x3">No options yet</div>
            ) : (
              normalizedOptions.map((opt) => {
                const isSelected = opt.value === value
                return (
                  <button
                    key={opt.value}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    onClick={() => {
                      onChange?.(opt.value)
                      setOpen(false)
                    }}
                    className={cn(
                      'row text-body between full-width clickable creatable-select-label-button',
                      isSelected
                        ? 'medium text-primary-dark bg-primary-50'
                        : 'menu-idle'
                    )}
                  >
                    <span className="ellipsis">{opt.label}</span>
                    {isSelected && <Check className="icon-md text-primary keep-size" />}
                  </button>
                )
              })
            )}
          </div>

          {onAddOption && (
            <div className="row gap-1-5 bg-surface-muted border-top-light p-2">
              <input
                ref={inputRef}
                type="text"
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault()
                    handleAdd()
                  }
                }}
                placeholder={addPlaceholder}
                className="input input-sm fill-shrink"
              />
              <button
                type="button"
                onClick={handleAdd}
                disabled={!draft.trim()}
                className="btn btn-primary btn-sm keep-size"
              >
                <Plus className="icon-sm" />
                <span>{addButtonLabel}</span>
              </button>
            </div>
          )}
        </div>
      )}

      {error && <p className="text-small mt-1 text-danger-600">{error}</p>}
    </div>
  )
}
