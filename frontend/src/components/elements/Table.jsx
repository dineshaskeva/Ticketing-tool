import { Table as AntTable } from 'antd'
import { cn } from '@/utils/helpers/cn'

// Ant Design ignores a className from onHeaderRow, so the header row adds it itself
function HeaderRow({ extraClass, className, ...props }) {
  return <tr {...props} className={cn(className, extraClass)} />
}

const COMPONENTS = { header: { row: HeaderRow } }

const resolve = (value, row, index) => (typeof value === 'function' ? value(row, index) : value)

/**
 * Plain table. For search, sorting and paging use DataTable.
 * columns: [{ key, label, render(row, index), className, headerClassName, cellProps(row, index) }]
 * `className` and `rowClassName` may be text or a function of the row.
 */
export function Table({
  columns = [],
  data = [],
  rowKey = 'id',
  emptyText = 'No records found.',
  headerRowClassName = '',
  rowClassName = '',
  onRowClick = null,
  className = '',
  ...props
}) {
  return (
    <AntTable
      columns={columns.map((col) => ({
        key: col.key,
        title: col.label,
        ...col.antd,
        onHeaderCell: () => ({ className: col.headerClassName }),
        onCell: (row, index) => ({
          ...col.cellProps?.(row, index),
          className: resolve(col.className, row, index),
        }),
        render: (_, row, index) => (col.render ? col.render(row, index) : row[col.key]),
      }))}
      dataSource={data}
      rowKey={rowKey}
      pagination={false}
      locale={{ emptyText }}
      components={COMPONENTS}
      onHeaderRow={() => ({ extraClass: headerRowClassName })}
      rowClassName={(row, index) => cn(onRowClick && 'clickable', resolve(rowClassName, row, index))}
      onRow={onRowClick ? (row, index) => ({ onClick: () => onRowClick(row, index) }) : undefined}
      className={cn('app-table', className)}
      {...props}
    />
  )
}
