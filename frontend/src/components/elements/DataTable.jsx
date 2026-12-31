import { useMemo, useRef, useState } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import { ArrowDown, ArrowUp, ArrowUpDown, ChevronLeft, ChevronRight } from 'lucide-react'
import { Checkbox } from '@/components/elements/Checkbox'
import { EmptyState } from '@/components/elements/EmptyState'
import { SearchInput } from '@/components/elements/SearchInput'
import { SkeletonTable } from '@/components/elements/Skeleton'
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
    <div className={cn('table-card-small', className)}>
      {(searchable || filtersSlot || actionsSlot) && (
        <div className="border-bottom gap-3 p-4 stack-column data-table-filters-slot-column">
          <div className="row wrap-gap-2-5 fill-space">
            {searchable && (
              <SearchInput
                value={search}
                onChange={(val) => {
                  setSearch(val)
                  setPage(1)
                }}
                placeholder={searchPlaceholder}
                className="search-width"
              />
            )}
            {filtersSlot}
          </div>
          {actionsSlot && <div className="row no-shrink-gap-2">{actionsSlot}</div>}
        </div>
      )}

      {paginatedRows.length === 0 ? (
        <div className="p-6">
          <EmptyState
            title={emptyTitle}
            description={emptyDescription}
            action={emptyAction}
            className="data-table-empty-state"
          />
        </div>
      ) : (
        <div className="table-scroll">
          <table className="data-table">
            <thead>
              <tr className="data-table-row askeva-table-head">
                {selectable && (
                  <th className="data-cell-compact w-10">
                    <Checkbox checked={allSelected} onChange={toggleAllOnPage} />
                  </th>
                )}
                {columns.map((col) => (
                  <th
                    key={col.key}
                    className={cn('data-table-heading-2', col.headerClassName)}
                  >
                    {col.sortable ? (
                      <button
                        type="button"
                        onClick={() => handleSort(col.key)}
                        className="inline-row hover-primary-dark smooth gap-1"
                      >
                        <span>{col.label}</span>
                        {sortConfig.key === col.key ? (
                          sortConfig.direction === 'asc' ? (
                            <ArrowUp className="icon-sm text-primary-dark" />
                          ) : (
                            <ArrowDown className="icon-sm text-primary-dark" />
                          )
                        ) : (
                          <ArrowUpDown className="text-muted icon-xs" />
                        )}
                      </button>
                    ) : (
                      col.label
                    )}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divided-list text-body">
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
                      'data-table-row-2',
                      onRowClick && 'data-table-row-2-row-click',
                      !onRowClick && 'data-table-row-2-not-row-click',
                      tone === 'danger' && 'data-table-row-2-danger',
                      tone === 'done' && 'data-table-row-2-done',
                      isSelected && 'data-table-row-2-selected',
                      isHighlighted && 'data-table-row-2-highlighted'
                    )}
                  >
                    {selectable && (
                      <td className="data-cell w-10" onClick={(e) => e.stopPropagation()}>
                        <Checkbox checked={isSelected} onChange={() => toggleOne(id)} />
                      </td>
                    )}
                    {columns.map((col) => (
                      <td key={col.key} className={cn('data-cell-body', col.className)}>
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
        <div className="row text-small between text-secondary data-cell-compact data-table-showing-bar">
          <span>
            Showing {(safePage - 1) * pageSize + 1}–
            {Math.min(safePage * pageSize, sortedData.length)} of {sortedData.length}
          </span>
          <div className="row gap-1-5">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              aria-label="Previous page"
              className="p-1-5-rounded-2 text-secondary bg-surface hover-bg-surface-muted border data-table-previous-page-button"
            >
              <ChevronLeft className="icon-md" />
            </button>
            <span className="medium text-body-2 pl-2-pr-2">
              Page {safePage} of {totalPages}
            </span>
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              aria-label="Next page"
              className="p-1-5-rounded-2 text-secondary bg-surface hover-bg-surface-muted border data-table-previous-page-button"
            >
              <ChevronRight className="icon-md" />
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
