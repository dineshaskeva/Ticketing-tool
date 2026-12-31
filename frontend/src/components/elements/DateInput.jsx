import { DatePicker, TimePicker } from 'antd'
import dayjs from 'dayjs'
import customParseFormat from 'dayjs/plugin/customParseFormat'
import { RequiredCheck } from '@/components/elements/Field'
import { cn } from '@/utils/helpers/cn'

dayjs.extend(customParseFormat)

// `value` is the text stored in state, `display` is what the user sees
const FORMATS = {
  date: { value: 'YYYY-MM-DD', display: 'DD MMM YYYY' },
  'datetime-local': { value: 'YYYY-MM-DDTHH:mm', display: 'DD MMM YYYY, hh:mm A' },
  time: { value: 'HH:mm', display: 'hh:mm A' },
}

export const isDateType = (type) => type in FORMATS

/** Date, date-time and time picker. Takes and returns text, like a normal input. */
export function DateInput({ type, value, onChange, min, max, required, name, className = '', placeholder, ...props }) {
  const format = FORMATS[type]
  const parse = (text) => {
    if (!text) return null
    const parsed = type === 'time' ? dayjs(text, format.value) : dayjs(text)
    return parsed.isValid() ? parsed : null
  }
  const Picker = type === 'time' ? TimePicker : DatePicker
  const limits = type === 'time' ? {} : { minDate: parse(min) || undefined, maxDate: parse(max) || undefined }

  return (
    <span className={cn('anchor block', className)}>
      <Picker
        {...props}
        {...limits}
        value={parse(value)}
        onChange={(picked) =>
          onChange?.({ target: { name, value: picked ? picked.format(format.value) : '' } })
        }
        format={format.display}
        showTime={type === 'datetime-local' ? { format: 'hh:mm A' } : undefined}
        needConfirm={false}
        allowClear={!required}
        placeholder={placeholder || (type === 'time' ? 'Select time' : 'Select date')}
        className="full-width"
      />
      {required && <RequiredCheck value={value} disabled={props.disabled} />}
    </span>
  )
}
