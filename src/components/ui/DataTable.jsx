import { useMemo, useRef, useState } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import { ArrowDown, ArrowUp, ArrowUpDown, ChevronLeft, ChevronRight } from 'lucide-react'
import { Checkbox } from '@/components/ui/Checkbox'
import { EmptyState } from '@/components/ui/EmptyState'
import { SearchInput } from '@/components/ui/SearchInput'
import { SkeletonTable } from '@/components/ui/Skeleton'
import { cn } from '@/utils/helpers/cn'

export function DataTable({
  columns = [],
  data = [],
  rowKey = 'id',
  pageSize = 10,
  loading = false,
  searchable = true,
  searchPlaceholder = 'Search...',
  searchKeys = [],
  filtersSlot = null,
  actionsSlot = null,
  onRowClick = null,
  emptyTitle = 'No records found',
  emptyDescription = 'Try adjusting your search or filter criteria.',
  emptyAction = null,
  selectable = false,
  selectedIds = [],
  onSelectionChange = null,
  highlightedId = null,
  getRowTone = null,
  className = '',
}) {
  const [search, setSearch] = useState('')
  const [sortConfig, setSortConfig] = useState({ key: null, direction: 'asc' })
  const [page, setPage] = useState(1)
  const shouldReduceMotion = useReducedMotion()
  const isFirstMountRef = useRef(true)

  const filteredData = useMemo(() => {
    if (!search.trim()) return data
    const q = search.trim().toLowerCase()
    return data.filter((row) => {
      const keys = searchKeys.length > 0 ? searchKeys : columns.map((c) => c.key)
      return keys.some((k) => {
        const val = row[k]
        return val !== null && val !== undefined && String(val).toLowerCase().includes(q)
      })
    })
  }, [data, search, searchKeys, columns])

  const sortedData = useMemo(() => {
    if (!sortConfig.key) return filteredData
    const col = columns.find((c) => c.key === sortConfig.key)
    const dir = sortConfig.direction === 'asc' ? 1 : -1
    return [...filteredData].sort((a, b) => {
      const av = col?.sortValue ? col.sortValue(a) : a[sortConfig.key]
      const bv = col?.sortValue ? col.sortValue(b) : b[sortConfig.key]
      if (av === bv) return 0
      if (av === null || av === undefined) return 1
      if (bv === null || bv === undefined) return -1
      if (typeof av === 'number' && typeof bv === 'number') return (av - bv) * dir
      return String(av).localeCompare(String(bv)) * dir
    })
  }, [filteredData, sortConfig, columns])

  const totalPages = Math.max(1, Math.ceil(sortedData.length / pageSize))
  const safePage = Math.min(page, totalPages)
  const paginatedRows = useMemo(() => {
    const start = (safePage - 1) * pageSize
    return sortedData.slice(start, start + pageSize)
  }, [sortedData, safePage, pageSize])

  const handleSort = (key) => {
    setPage(1)
    setSortConfig((prev) => {
      if (prev.key !== key) return { key, direction: 'asc' }
      if (prev.direction === 'asc') return { key, direction: 'desc' }
      return { key: null, direction: 'asc' }
    })
  }

  const allPageIds = paginatedRows.map((r) => r[rowKey])
  const allSelected =
    allPageIds.length > 0 && allPageIds.every((id) => selectedIds.includes(id))

  const toggleAllOnPage = () => {
    if (!onSelectionChange) return
    if (allSelected) {
      onSelectionChange(selectedIds.filter((id) => !allPageIds.includes(id)))
    } else {
      const next = Array.from(new Set([...selectedIds, ...allPageIds]))
      onSelectionChange(next)
    }
  }

  const toggleOne = (id) => {
    if (!onSelectionChange) return
    if (selectedIds.includes(id)) {
      onSelectionChange(selectedIds.filter((x) => x !== id))
    } else {
      onSelectionChange([...selectedIds, id])
    }
  }

  if (loading) {
    return <SkeletonTable rows={Math.min(pageSize, 6)} cols={columns.length || 5} />
  }

  const animateRows = isFirstMountRef.current && !shouldReduceMotion && paginatedRows.length <= 15
  if (isFirstMountRef.current) {
    isFirstMountRef.current = false
  }

  return (
    <div className={cn('bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden', className)}>
      {(searchable || filtersSlot || actionsSlot) && (
        <div className="p-4 border-b border-slate-200 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5 flex-1">
            {searchable && (
              <SearchInput
                value={search}
                onChange={(val) => {
                  setSearch(val)
                  setPage(1)
                }}
                placeholder={searchPlaceholder}
                className="sm:w-64"
              />
            )}
            {filtersSlot}
          </div>
          {actionsSlot && <div className="flex items-center gap-2 shrink-0">{actionsSlot}</div>}
        </div>
      )}

      {paginatedRows.length === 0 ? (
        <div className="p-6">
          <EmptyState
            title={emptyTitle}
            description={emptyDescription}
            action={emptyAction}
            className="border-0 p-6"
          />
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="askeva-table-head border-b border-brand-200/80 text-[11px] font-bold uppercase tracking-wider text-ink-900">
                {selectable && (
                  <th className="w-10 px-4 py-3">
                    <Checkbox checked={allSelected} onChange={toggleAllOnPage} />
                  </th>
                )}
                {columns.map((col) => (
                  <th
                    key={col.key}
                    className={cn('px-4 py-3 whitespace-nowrap', col.headerClassName)}
                  >
                    {col.sortable ? (
                      <button
                        type="button"
                        onClick={() => handleSort(col.key)}
                        className="inline-flex items-center gap-1 hover:text-brand-700 transition-colors"
                      >
                        <span>{col.label}</span>
                        {sortConfig.key === col.key ? (
                          sortConfig.direction === 'asc' ? (
                            <ArrowUp className="w-3.5 h-3.5 text-brand-700" />
                          ) : (
                            <ArrowDown className="w-3.5 h-3.5 text-brand-700" />
                          )
                        ) : (
                          <ArrowUpDown className="w-3 h-3 text-slate-500" />
                        )}
                      </button>
                    ) : (
                      col.label
                    )}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {paginatedRows.map((row, idx) => {
                const id = row[rowKey]
                const isSelected = selectedIds.includes(id)
                const isHighlighted = highlightedId === id
                const tone = getRowTone?.(row)
                return (
                  <motion.tr
                    key={id}
                    initial={animateRows ? { opacity: 0, y: 6 } : false}
                    animate={{ opacity: 1, y: 0 }}
                    transition={animateRows ? { duration: 0.18, delay: idx * 0.02 } : undefined}
                    onClick={onRowClick ? () => onRowClick(row) : undefined}
                    className={cn(
                      'transition-all duration-150',
                      onRowClick && 'cursor-pointer hover:bg-brand-50/50 hover:-translate-y-[1px]',
                      !onRowClick && 'hover:bg-brand-50/30',
                      tone === 'danger' && 'bg-[#fff1ee]',
                      tone === 'done' && 'bg-[#f4f2ea]',
                      isSelected && 'bg-brand-50/70',
                      isHighlighted && 'bg-brand-100/80 ring-1 ring-inset ring-brand-300'
                    )}
                  >
                    {selectable && (
                      <td className="w-10 px-4 py-3.5" onClick={(e) => e.stopPropagation()}>
                        <Checkbox checked={isSelected} onChange={() => toggleOne(id)} />
                      </td>
                    )}
                    {columns.map((col) => (
                      <td key={col.key} className={cn('px-4 py-3.5 text-slate-700', col.className)}>
                        {col.render ? col.render(row) : row[col.key]}
                      </td>
                    ))}
                  </motion.tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}

      {sortedData.length > pageSize && (
        <div className="px-4 py-3 border-t border-slate-200 bg-slate-50/40 flex items-center justify-between text-xs text-slate-600">
          <span>
            Showing {(safePage - 1) * pageSize + 1}–
            {Math.min(safePage * pageSize, sortedData.length)} of {sortedData.length}
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              aria-label="Previous page"
              className="p-1.5 rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="px-2 font-medium text-slate-700">
              Page {safePage} of {totalPages}
            </span>
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              aria-label="Next page"
              className="p-1.5 rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
