import { useMemo, useState } from 'react'
import { EmptyState } from '@/components/elements/EmptyState'
import { SearchInput } from '@/components/elements/SearchInput'
import { SkeletonTable } from '@/components/elements/Skeleton'
import { Table } from '@/components/elements/Table'
import { cn } from '@/utils/helpers/cn'

const isEmpty = (value) => value === null || value === undefined

function compareValues(a, b) {
  if (typeof a === 'number' && typeof b === 'number') return a - b
  return String(a).localeCompare(String(b))
}

/** Sorter for one column. Rows without a value stay last in both directions. */
function makeSorter(col) {
  const read = col.sortValue || ((row) => row[col.key])
  return (rowA, rowB, order) => {
    const a = read(rowA)
    const b = read(rowB)
    if (a === b) return 0
    const last = order === 'descend' ? -1 : 1
    if (isEmpty(a)) return last
    if (isEmpty(b)) return -last
    return compareValues(a, b)
  }
}

/** Table with search, sorting, paging and row selection. */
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
  const [page, setPage] = useState(1)

  const rows = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return data
    const keys = searchKeys.length > 0 ? searchKeys : columns.map((c) => c.key)
    return data.filter((row) => keys.some((k) => !isEmpty(row[k]) && String(row[k]).toLowerCase().includes(q)))
  }, [data, search, searchKeys, columns])

  if (loading) return <SkeletonTable rows={Math.min(pageSize, 6)} />

  const rowClassName = (row) => {
    const tone = getRowTone?.(row)
    return cn(
      tone === 'danger' && 'data-table-row-2-danger',
      tone === 'done' && 'data-table-row-2-done',
      selectedIds.includes(row[rowKey]) && 'data-table-row-2-selected',
      highlightedId === row[rowKey] && 'data-table-row-2-highlighted'
    )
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

      <Table
        columns={columns.map((col) => ({
          ...col,
          className: cn('data-cell-body', col.className),
          headerClassName: cn('data-table-heading-2', col.headerClassName),
          antd: col.sortable ? { sorter: makeSorter(col) } : undefined,
        }))}
        data={rows}
        rowKey={rowKey}
        rowClassName={rowClassName}
        onRowClick={onRowClick}
        headerRowClassName="data-table-row askeva-table-head"
        className="text-body"
        emptyText={<EmptyState title={emptyTitle} description={emptyDescription} action={emptyAction} />}
        rowSelection={
          selectable
            ? {
                selectedRowKeys: selectedIds,
                onChange: (ids) => onSelectionChange?.(ids),
                preserveSelectedRowKeys: true,
              }
            : undefined
        }
        onChange={(pagination, _filters, _sorter, { action }) =>
          setPage(action === 'paginate' ? pagination.current : 1)
        }
        scroll={{ x: 'max-content' }}
        pagination={{
          current: page,
          pageSize,
          hideOnSinglePage: true,
          showSizeChanger: false,
          showTotal: (total, [from, to]) => `Showing ${from}–${to} of ${total}`,
        }}
      />
    </div>
  )
}
