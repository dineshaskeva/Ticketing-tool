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
            ? 'file-dropzone-panel-dragging'
            : 'file-dropzone-panel-not-dragging',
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
        <UploadCloud className="file-dropzone-upload-cloud-icon" />
        <p className="file-dropzone-text">
          {files.length >= maxFiles
            ? `Maximum ${maxFiles} attachments reached`
            : 'Drop images or PDF files here, or click to browse'}
        </p>
        <p className="text-small-muted-spaced">
          {helperText || `Supports PNG, JPG, PDF, and logs (up to ${maxFiles} files)`}
        </p>
      </div>

      {files.length > 0 && (
        <div className="chip-list">
          {files.map((file, idx) => (
            <span
              key={`${file.name}-${idx}`}
              className="file-dropzone-name-label"
            >
              {file.type?.startsWith('image/') ? (
                <Paperclip className="icon-sm-primary" />
              ) : (
                <FileText className="file-dropzone-file-text-icon" />
              )}
              <span className="file-dropzone-name-label-2">{file.name}</span>
              <span className="text-faint">({file.size})</span>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation()
                  removeFile(idx)
                }}
                aria-label={`Remove ${file.name}`}
                className="file-dropzone-button"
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
