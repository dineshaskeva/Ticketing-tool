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
    <div ref={ref} className={cn('relative w-full', className)}>
      {label && (
        <label htmlFor={generatedId} className="block text-sm font-medium text-slate-700 mb-1.5">
          {label}
          {required && <span className="text-rose-500 ml-0.5">*</span>}
        </label>
      )}

      <button
        id={generatedId}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
        className={cn(
          'w-full h-10 px-3 rounded-lg border bg-white text-sm text-left flex items-center justify-between gap-2 transition-colors cursor-pointer focus:outline-none focus:ring-2 focus:ring-brand-500',
          error ? 'border-rose-400 focus:ring-rose-500' : 'border-slate-200 hover:border-slate-300',
          selectedOption ? 'text-slate-900' : 'text-slate-400'
        )}
      >
        <span className="truncate">{selectedOption ? selectedOption.label : placeholder}</span>
        <ChevronDown
          className={cn(
            'w-4 h-4 text-slate-400 shrink-0 transition-transform duration-150',
            open && 'rotate-180'
          )}
        />
      </button>

      {open && (
        <div className="absolute left-0 right-0 mt-1.5 z-40 rounded-xl border border-slate-200 bg-white shadow-lg overflow-hidden">
          <div role="listbox" className="max-h-52 overflow-y-auto py-1">
            {normalizedOptions.length === 0 ? (
              <div className="px-3 py-2 text-xs text-slate-400">No options yet</div>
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
                      'w-full px-3 py-2 text-left text-sm flex items-center justify-between gap-2 transition-colors cursor-pointer',
                      isSelected
                        ? 'bg-brand-50 text-brand-700 font-medium'
                        : 'text-slate-700 hover:bg-slate-50'
                    )}
                  >
                    <span className="truncate">{opt.label}</span>
                    {isSelected && <Check className="w-4 h-4 text-brand-600 shrink-0" />}
                  </button>
                )
              })
            )}
          </div>

          {onAddOption && (
            <div className="p-2 border-t border-slate-100 bg-slate-50 flex items-center gap-1.5">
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
                className="flex-1 min-w-0 h-8 px-2.5 rounded-lg border border-slate-200 bg-white text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-brand-500"
              />
              <button
                type="button"
                onClick={handleAdd}
                disabled={!draft.trim()}
                className="h-8 px-2.5 rounded-lg bg-brand-600 hover:bg-brand-700 disabled:opacity-40 disabled:cursor-not-allowed text-white text-xs font-medium inline-flex items-center gap-1 transition-colors cursor-pointer shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{addButtonLabel}</span>
              </button>
            </div>
          )}
        </div>
      )}

      {error && <p className="mt-1 text-xs text-rose-600">{error}</p>}
    </div>
  )
}
