import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { TicketDrawer } from '@/components/tickets/TicketDrawer'
import { TicketForm } from '@/components/tickets/TicketForm'
import { TicketKanbanBoard } from '@/components/tickets/TicketKanbanBoard'
import { Drawer, Skeleton } from '@/components/ui'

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
      <div className="space-y-4">
        <Skeleton className="h-24 w-full rounded-2xl" />
        <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-4">
          {[1, 2, 3, 4, 5].map((i) => (
            <Skeleton key={i} className="h-[460px] rounded-2xl" />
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

      <Drawer
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Create Ticket (Staff)"
        size="lg"
      >
        <TicketForm
          mode="staff"
          onSuccess={(created) => {
            setCreateOpen(false)
            setDrawerTicketId(created.id)
          }}
          onCancel={() => setCreateOpen(false)}
        />
      </Drawer>

      <TicketDrawer
        ticketId={drawerTicketId}
        open={Boolean(drawerTicketId)}
        onClose={closeDrawer}
      />
    </>
  )
}
