import { Upload } from 'antd'
import { Button } from '@/components/elements/Button'

/** Hands over the picked files once, and never uploads them anywhere. */
export const pickFiles = (onPick) => (file, files) => {
  if (file === files[0]) onPick?.(files)
  return Upload.LIST_IGNORE
}

/** Button that opens the file chooser. `onChange` gets { target: { files } }, like a file input. */
export function FilePicker({ accept, multiple = false, disabled = false, onChange, children, ...buttonProps }) {
  return (
    <Upload
      accept={accept}
      multiple={multiple}
      disabled={disabled}
      showUploadList={false}
      beforeUpload={pickFiles((files) => onChange?.({ target: { files, value: '' } }))}
    >
      <Button variant="secondary" disabled={disabled} {...buttonProps}>
        {children}
      </Button>
    </Upload>
  )
}
