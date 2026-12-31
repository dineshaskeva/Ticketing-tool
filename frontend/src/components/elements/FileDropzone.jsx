import { useRef, useState } from 'react'
import { FileText, Paperclip, UploadCloud, X } from 'lucide-react'
import { cn } from '@/utils/helpers/cn'

export function FileDropzone({
  files = [],
  onChange,
  maxFiles = 3,
  accept = 'image/*,.pdf,.txt,.log,.json',
  helperText,
  className = '',
}) {
  const [isDragging, setIsDragging] = useState(false)
  const inputRef = useRef(null)

  const addFiles = (fileList) => {
    const incoming = Array.from(fileList || []).map((f) => ({
      name: f.name,
      size: f.size > 1024 * 1024
        ? `${(f.size / (1024 * 1024)).toFixed(1)} MB`
        : `${Math.max(1, Math.round(f.size / 1024))} KB`,
      type: f.type || 'application/octet-stream',
    }))
    const merged = [...files, ...incoming].slice(0, maxFiles)
    onChange?.(merged)
  }

  const removeFile = (idx) => {
    onChange?.(files.filter((_, i) => i !== idx))
  }

  return (
    <div className={cn('stack-sm-tight', className)}>
      <div
        onDragOver={(e) => {
          e.preventDefault()
          setIsDragging(true)
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={(e) => {
          e.preventDefault()
          setIsDragging(false)
          if (files.length < maxFiles) addFiles(e.dataTransfer.files)
        }}
        onClick={() => files.length < maxFiles && inputRef.current?.click()}
        className={cn(
          'file-dropzone-panel',
          isDragging
            ? 'border-secondary file-dropzone-panel-dragging'
            : 'border-border hover-border-primary-300 file-dropzone-panel-not-dragging',
          files.length >= maxFiles && 'file-dropzone-panel-length'
        )}
      >
        <input
          ref={inputRef}
          type="file"
          accept={accept}
          multiple
          className="is-hidden"
          onChange={(e) => {
            addFiles(e.target.files)
            e.target.value = ''
          }}
        />
        <UploadCloud className="text-faint icon-xl mb-2 push-right-mr-auto" />
        <p className="text-body medium text-body-2">
          {files.length >= maxFiles
            ? `Maximum ${maxFiles} attachments reached`
            : 'Drop images or PDF files here, or click to browse'}
        </p>
        <p className="text-small text-muted mt-0-5">
          {helperText || `Supports PNG, JPG, PDF, and logs (up to ${maxFiles} files)`}
        </p>
      </div>

      {files.length > 0 && (
        <div className="flex-gap-2 wrap">
          {files.map((file, idx) => (
            <span
              key={`${file.name}-${idx}`}
              className="inline-row text-small rounded-2-border gap-1-5 medium file-dropzone-name-label"
            >
              {file.type?.startsWith('image/') ? (
                <Paperclip className="icon-sm text-primary" />
              ) : (
                <FileText className="icon-sm text-muted" />
              )}
              <span className="ellipsis file-dropzone-name-label-2">{file.name}</span>
              <span className="text-faint">({file.size})</span>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation()
                  removeFile(idx)
                }}
                aria-label={`Remove ${file.name}`}
                className="text-muted rounded-1 p-0-5 file-dropzone-button"
              >
                <X className="icon-xs" />
              </button>
            </span>
          ))}
        </div>
      )}
    </div>
  )
}
