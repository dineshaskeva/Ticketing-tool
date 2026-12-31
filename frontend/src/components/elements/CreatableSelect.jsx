import { useId, useState } from 'react'
import { Select as AntSelect } from 'antd'
import { Plus } from 'lucide-react'
import { Button } from '@/components/elements/Button'
import { Field } from '@/components/elements/Field'
import { Input } from '@/components/elements/Input'

/** A select where the user can also type and add a new option. */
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
  const id = useId()

  const handleAdd = () => {
    const clean = draft.trim()
    if (!clean) return
    onAddOption?.(clean)
    onChange?.(clean)
    setDraft('')
    setOpen(false)
  }

  const addRow = (
    <div className="row gap-1-5 border-top-light p-2">
      <Input
        bare
        size="small"
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onKeyDown={(e) => {
          e.stopPropagation()
          if (e.key === 'Enter') {
            e.preventDefault()
            handleAdd()
          }
        }}
        placeholder={addPlaceholder}
        className="fill-shrink"
      />
      <Button size="sm" onClick={handleAdd} disabled={!draft.trim()} leftIcon={<Plus className="icon-sm" />}>
        {addButtonLabel}
      </Button>
    </div>
  )

  return (
    <Field id={id} label={label} required={required} error={error} className={className}>
      <AntSelect
        id={id}
        open={open}
        onOpenChange={setOpen}
        value={value || undefined}
        onChange={(next) => onChange?.(next)}
        options={options.map((opt) => (typeof opt === 'string' ? { value: opt, label: opt } : opt))}
        placeholder={placeholder}
        status={error ? 'error' : undefined}
        notFoundContent="No options yet"
        popupRender={(menu) => (
          <>
            {menu}
            {onAddOption && addRow}
          </>
        )}
        className="full-width"
      />
    </Field>
  )
}
