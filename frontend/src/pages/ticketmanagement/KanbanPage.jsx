import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { CreateTicketModal } from '@/components/modals/ticketmanagement/CreateTicketModal'
import { TicketDrawer } from '@/components/elements/TicketDrawer'
import { TicketKanbanBoard } from '@/components/elements/TicketKanbanBoard'
import { Skeleton } from '@/components/elements'

export default function KanbanPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const [loading, setLoading] = useState(true)
  const [drawerTicketId, setDrawerTicketId] = useState(() => searchParams.get('ticket'))
  const [createOpen, setCreateOpen] = useState(false)

  useEffect(() => {
    const timer = setTimeout(() => setLoading(false), 400)
    return () => clearTimeout(timer)
  }, [])

  useEffect(() => {
    const qTicket = searchParams.get('ticket')
    if (qTicket) setDrawerTicketId(qTicket)
  }, [searchParams])

  const closeDrawer = () => {
    setDrawerTicketId(null)
    if (searchParams.has('ticket')) {
      searchParams.delete('ticket')
      setSearchParams(searchParams, { replace: true })
    }
  }

  if (loading) {
    return (
      <div className="stack-md">
        <Skeleton className="kanban-skeleton" />
        <div className="grid-1 gap-4 kanban-grid">
          {[1, 2, 3, 4, 5].map((i) => (
            <Skeleton key={i} className="kanban-skeleton-2" />
          ))}
        </div>
      </div>
    )
  }

  return (
    <>
      <TicketKanbanBoard
        onSelectTicket={setDrawerTicketId}
        onCreateTicket={() => setCreateOpen(true)}
      />

      <CreateTicketModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        onSuccess={(created) => {
          setCreateOpen(false)
          setDrawerTicketId(created.id)
        }}
      />

      <TicketDrawer
        ticketId={drawerTicketId}
        open={Boolean(drawerTicketId)}
        onClose={closeDrawer}
      />
    </>
  )
}
