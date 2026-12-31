import { Rate } from 'antd'

const SIZES = { sm: 'small', md: 'middle', lg: 'large' }

export function StarRating({ value = 0, onChange, readOnly = false, size = 'md', className = '' }) {
  return (
    <Rate
      value={value}
      onChange={onChange}
      disabled={readOnly}
      allowHalf={readOnly}
      allowClear={false}
      size={SIZES[size]}
      className={className}
    />
  )
}
