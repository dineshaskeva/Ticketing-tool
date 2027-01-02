/**
 * Format a numeric value as Indian Rupees (INR) with en-IN digit grouping.
 * @param {number} amount
 * @param {{ showDecimals?: boolean }} options
 * @returns {string}
 */
export function formatINR(amount, { showDecimals = false } = {}) {
  const num = Number(amount) || 0
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: showDecimals ? 2 : 0,
    maximumFractionDigits: showDecimals ? 2 : 0,
  }).format(num)
}

/**
 * Format an ISO date string into a concise date, e.g., "19 Dec 2026".
 * @param {string|Date} value
 * @returns {string}
 */
export function formatDate(value) {
  if (!value) return '—'
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return '—'
  return d.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })
}

/**
 * Format an ISO date string with time, e.g., "19 Dec 2026, 10:30 AM".
 * @param {string|Date} value
 * @returns {string}
 */
export function formatDateTime(value) {
  if (!value) return '—'
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return '—'
  return d.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

/**
 * Human-friendly relative timestamp, e.g., "12m ago", "3h ago", "2d ago".
 * @param {string|Date} value
 * @returns {string}
 */
export function formatRelativeTime(value) {
  if (!value) return '—'
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return '—'
  const diffMs = Date.now() - d.getTime()
  const diffMin = Math.floor(diffMs / 60000)
  if (diffMin < 1) return 'Just now'
  if (diffMin < 60) return `${diffMin}m ago`
  const diffHrs = Math.floor(diffMin / 60)
  if (diffHrs < 24) return `${diffHrs}h ago`
  const diffDays = Math.floor(diffHrs / 24)
  if (diffDays < 30) return `${diffDays}d ago`
  return formatDate(value)
}

/**
 * Trigger a client-side CSV download from an array of row objects.
 * @param {string} filename
 * @param {Array<Record<string, unknown>>} rows
 */
export function exportToCsv(filename, rows) {
  if (!rows || rows.length === 0) return
  const headers = Object.keys(rows[0])
  const escape = (val) => {
    const str = val === null || val === undefined ? '' : String(val)
    return `"${str.replace(/"/g, '""')}"`
  }
  const csv = [
    headers.map(escape).join(','),
    ...rows.map((row) => headers.map((h) => escape(row[h])).join(',')),
  ].join('\n')

  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.setAttribute('download', filename)
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}

/** Browsers only accept full addresses, so "acme.com" becomes "https://acme.com". */
export function completeUrl(text) {
  const url = (text || '').trim()
  return url && !/^https?:\/\//i.test(url) ? `https://${url}` : url
}

/** Date as written on documents, e.g., "2 January 2027". */
export function formatLongDate(value) {
  const d = new Date(value)
  if (!value || Number.isNaN(d.getTime())) return '—'
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })
}
