import { Tag, Upload } from 'antd'
import { FileText, Paperclip, UploadCloud } from 'lucide-react'
import { pickFiles } from '@/components/elements/FilePicker'
import { cn } from '@/utils/helpers/cn'

const MB = 1024 * 1024
const formatSize = (bytes) =>
  bytes > MB ? `${(bytes / MB).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`

export function FileDropzone({
  files = [],
  onChange,
  maxFiles = 3,
  accept = 'image/*,.pdf,.txt,.log,.json',
  helperText,
  className = '',
}) {
  const isFull = files.length >= maxFiles

  const addFiles = (picked) => {
    const incoming = picked.map((f) => ({
      name: f.name,
      size: formatSize(f.size),
      type: f.type || 'application/octet-stream',
    }))
    onChange?.([...files, ...incoming].slice(0, maxFiles))
  }

  return (
    <div className={cn('stack-sm-tight', className)}>
      <Upload.Dragger
        accept={accept}
        multiple
        disabled={isFull}
        showUploadList={false}
        beforeUpload={pickFiles(addFiles)}
      >
        <UploadCloud className="text-faint icon-xl mb-2 push-right-mr-auto" />
        <p className="text-body medium text-body-2">
          {isFull
            ? `Maximum ${maxFiles} attachments reached`
            : 'Drop images or PDF files here, or click to browse'}
        </p>
        <p className="text-small text-muted mt-0-5">
          {helperText || `Supports PNG, JPG, PDF, and logs (up to ${maxFiles} files)`}
        </p>
      </Upload.Dragger>

      {files.length > 0 && (
        <div className="flex-gap-2 wrap">
          {files.map((file, idx) => (
            <Tag
              key={`${file.name}-${idx}`}
              closable
              onClose={(e) => {
                e.preventDefault()
                onChange?.(files.filter((_, i) => i !== idx))
              }}
              className="inline-row gap-1-5"
            >
              {file.type?.startsWith('image/') ? (
                <Paperclip className="icon-sm text-primary" />
              ) : (
                <FileText className="icon-sm text-muted" />
              )}
              <span className="ellipsis file-dropzone-name-label-2">{file.name}</span>
              <span className="text-faint">({file.size})</span>
            </Tag>
          ))}
        </div>
      )}
    </div>
  )
}
