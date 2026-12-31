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
        <label htmlFor={generatedId} className="field-label-large">
          {label}
          {required && <span className="required-mark-spaced">*</span>}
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
            'creatable-select-chevron-down-icon',
            open && 'flipped'
          )}
        />
      </button>

      {open && (
        <div className="creatable-select-box">
          <div role="listbox" className="creatable-select-block-2">
            {normalizedOptions.length === 0 ? (
              <div className="creatable-select-options-yet-text">No options yet</div>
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
                      'creatable-select-label-button',
                      isSelected
                        ? 'creatable-select-label-button-selected'
                        : 'menu-idle'
                    )}
                  >
                    <span className="ellipsis">{opt.label}</span>
                    {isSelected && <Check className="creatable-select-check-icon" />}
                  </button>
                )
              })
            )}
          </div>

          {onAddOption && (
            <div className="creatable-select-add-button-label-row">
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
                className="creatable-select-draft-input"
              />
              <button
                type="button"
                onClick={handleAdd}
                disabled={!draft.trim()}
                className="creatable-select-add-button"
              >
                <Plus className="icon-sm" />
                <span>{addButtonLabel}</span>
              </button>
            </div>
          )}
        </div>
      )}

      {error && <p className="field-error">{error}</p>}
    </div>
  )
}
