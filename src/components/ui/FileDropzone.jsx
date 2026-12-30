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
    <div className={cn('space-y-2.5', className)}>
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
          'rounded-xl border-2 border-dashed p-5 text-center transition-colors cursor-pointer',
          isDragging
            ? 'border-brand-500 bg-brand-50/50'
            : 'border-slate-200 hover:border-brand-300 bg-slate-50/50',
          files.length >= maxFiles && 'opacity-60 cursor-not-allowed'
        )}
      >
        <input
          ref={inputRef}
          type="file"
          accept={accept}
          multiple
          className="hidden"
          onChange={(e) => {
            addFiles(e.target.files)
            e.target.value = ''
          }}
        />
        <UploadCloud className="w-6 h-6 text-slate-400 mx-auto mb-2" />
        <p className="text-sm font-medium text-slate-700">
          {files.length >= maxFiles
            ? `Maximum ${maxFiles} attachments reached`
            : 'Drop images or PDF files here, or click to browse'}
        </p>
        <p className="text-xs text-slate-500 mt-0.5">
          {helperText || `Supports PNG, JPG, PDF, and logs (up to ${maxFiles} files)`}
        </p>
      </div>

      {files.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {files.map((file, idx) => (
            <span
              key={`${file.name}-${idx}`}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-100 text-slate-700 text-xs font-medium border border-slate-200"
            >
              {file.type?.startsWith('image/') ? (
                <Paperclip className="w-3.5 h-3.5 text-brand-600" />
              ) : (
                <FileText className="w-3.5 h-3.5 text-slate-500" />
              )}
              <span className="max-w-[160px] truncate">{file.name}</span>
              <span className="text-slate-400">({file.size})</span>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation()
                  removeFile(idx)
                }}
                aria-label={`Remove ${file.name}`}
                className="p-0.5 rounded hover:bg-slate-200 text-slate-500 hover:text-slate-800"
              >
                <X className="w-3 h-3" />
              </button>
            </span>
          ))}
        </div>
      )}
    </div>
  )
}
