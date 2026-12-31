import { useEffect, useMemo, useState } from 'react'
import { Copy, Edit2, MessageSquareText, MoreVertical, Plus } from 'lucide-react'
import {
  Badge,
  Button,
  Dropdown,
  EmptyState,
  Input,
  Modal,
  SearchInput,
  Select,
  Skeleton,
  Textarea,
} from '@/components/elements'
import { useDispatch, useSelector } from 'react-redux'
import { addCannedReply, updateCannedReply } from '@/redux/slices/ticketsSlice'
import { addToast } from '@/redux/slices/toastsSlice'
import { getCannedReplyCategories } from '@/utils/entities/ticketUtils'

const CATEGORY_OPTIONS = getCannedReplyCategories()

export default function CannedRepliesPage() {
  const dispatch = useDispatch()
  const currentUser = useSelector((s) => s.auth.currentUser)
  const cannedReplies = useSelector((s) => s.tickets.cannedReplies)

  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [modalOpen, setModalOpen] = useState(false)
  const [editingItem, setEditingItem] = useState(null)

  const [title, setTitle] = useState('')
  const [category, setCategory] = useState('General')
  const [body, setBody] = useState('')

  useEffect(() => {
    const timer = setTimeout(() => setLoading(false), 400)
    return () => clearTimeout(timer)
  }, [])

  const companyTemplates = useMemo(() => {
    const q = search.trim().toLowerCase()
    return cannedReplies.filter((c) => {
      if (c.companyId !== currentUser?.companyId) return false
      if (!q) return true
      return (
        c.title.toLowerCase().includes(q) ||
        c.category.toLowerCase().includes(q) ||
        c.body.toLowerCase().includes(q)
      )
    })
  }, [cannedReplies, currentUser?.companyId, search])

  const openCreate = () => {
    setEditingItem(null)
    setTitle('')
    setCategory('General')
    setBody('Hi {{customerName}},\n\nRegarding {{ticketId}}, ')
    setModalOpen(true)
  }

  const openEdit = (item) => {
    setEditingItem(item)
    setTitle(item.title)
    setCategory(item.category)
    setBody(item.body)
    setModalOpen(true)
  }

  const handleSave = (e) => {
    e.preventDefault()
    if (!title.trim() || !body.trim()) return
    if (editingItem) {
      dispatch(updateCannedReply(editingItem.id, {
        title: title.trim(),
        category,
        body: body.trim(),
      }))
    } else {
      dispatch(addCannedReply({
        companyId: currentUser.companyId,
        title,
        category,
        body,
      }))
    }
    setModalOpen(false)
  }

  const handleCopy = (item) => {
    navigator.clipboard?.writeText(item.body)
    dispatch(addToast({ title: 'Template copied', message: item.title, type: 'info' }))
  }

  if (loading) {
    return (
      <div className="stack-md">
        <Skeleton className="canned-replies-skeleton" />
        <div className="grid-1 gap-4 two-column-grid">
          <Skeleton className="canned-replies-skeleton-2" />
          <Skeleton className="canned-replies-skeleton-2" />
        </div>
      </div>
    )
  }

  return (
    <div className="stack-xl">
      <div className="stack-column-gap-4 between page-header-center">
        <div>
          <h1 className="page-title-small">Canned Replies</h1>
          <p className="text-body mt-0-5-secondary">
            Reusable response templates available inside Ticket Drawer. Supports{' '}
            <code className="text-small p-0-5x1-5 bg-surface-subtle rounded-1">{'{{customerName}}'}</code>{' '}
            and{' '}
            <code className="text-small p-0-5x1-5 bg-surface-subtle rounded-1">{'{{ticketId}}'}</code>.
          </p>
        </div>

        <Button leftIcon={<Plus className="icon-md" />} onClick={openCreate}>
          New Template
        </Button>
      </div>

      <SearchInput
        value={search}
        onChange={setSearch}
        placeholder="Search templates by title, category, or content..."
        className="canned-replies-search-templates-title-search"
      />

      {companyTemplates.length === 0 ? (
        <EmptyState
          icon={<MessageSquareText className="icon-xl" />}
          title="No canned replies found"
          description="Create reusable templates to reply faster and consistently."
          action={
            <Button size="sm" onClick={openCreate}>
              Create Template
            </Button>
          }
        />
      ) : (
        <div className="grid-1 gap-4 two-column-grid">
          {companyTemplates.map((item) => (
            <div
              key={item.id}
              className="stack-column-gap-4 p-5-bg-surface-shadow rounded-3-border between"
            >
              <div className="stack-sm-tight">
                <div className="row-top between gap-2">
                  <h3 className="card-title-soft">{item.title}</h3>
                  <Badge tone="indigo">{item.category}</Badge>
                </div>
                <p className="text-small-leading-1-625 text-secondary p-3-bg-surface-muted pre-line rounded-2 canned-replies-body-text">
                  {item.body}
                </p>
              </div>

              <div className="row justify-end pt-2-border-top-light">
                <Dropdown
                  align="right"
                  trigger={
                    <button
                      type="button"
                      aria-label={`Actions for ${item.title}`}
                      title="Template actions"
                      className="p-1-5-rounded-2 text-muted clickable hover-bg-surface-subtle smooth icon-button-smooth"
                    >
                      <MoreVertical className="icon-md" />
                    </button>
                  }
                  items={[
                    {
                      key: 'copy',
                      label: 'Copy Template',
                      icon: <Copy className="icon-sm" />,
                      onClick: () => handleCopy(item),
                    },
                    {
                      key: 'edit',
                      label: 'Edit Template',
                      icon: <Edit2 className="icon-sm" />,
                      onClick: () => openEdit(item),
                    },
                  ]}
                />
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingItem ? 'Edit Canned Reply' : 'Create Canned Reply'}
        size="md"
        footer={
          <>
            <Button variant="secondary" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" form="canned-reply-form">
              Save Template
            </Button>
          </>
        }
      >
        <form id="canned-reply-form" onSubmit={handleSave} className="stack-md">
          <div className="grid-1 gap-4 form-grid-wide">
            <Input
              label="Template Title"
              placeholder="e.g., Requesting HAR Logs"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
            />
            <Select
              label="Category"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              options={CATEGORY_OPTIONS}
            />
          </div>
          <Textarea
            label="Message Body"
            value={body}
            onChange={(e) => setBody(e.target.value)}
            rows={5}
            hint="Use {{customerName}} and {{ticketId}} placeholders"
            required
          />
        </form>
      </Modal>
    </div>
  )
}
