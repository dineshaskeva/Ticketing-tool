import { Card, Skeleton as AntSkeleton } from 'antd'

/** One grey block. The className sets its size. */
export function Skeleton({ className = '' }) {
  return <AntSkeleton.Node active className="full-width" classNames={{ content: className }} />
}

export function SkeletonCard() {
  return (
    <Card>
      <AntSkeleton active paragraph={{ rows: 2 }} />
    </Card>
  )
}

export function SkeletonTable({ rows = 5 }) {
  return (
    <Card>
      <AntSkeleton active paragraph={{ rows }} />
    </Card>
  )
}
