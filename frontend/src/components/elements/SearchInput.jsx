import { Input as AntInput } from 'antd'
import { Search } from 'lucide-react'
import { cn } from '@/utils/helpers/cn'

/** `onChange` gets the search text. */
export function SearchInput({ value = '', onChange, placeholder = 'Search...', className = '', ...props }) {
  return (
    <AntInput
      size="small"
      value={value}
      onChange={(e) => onChange?.(e.target.value)}
      placeholder={placeholder}
      prefix={<Search className="icon-md text-faint" />}
      allowClear
      className={cn('full-width', className)}
      {...props}
    />
  )
}
