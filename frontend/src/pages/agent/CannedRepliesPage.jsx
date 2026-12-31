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
} from '@/components/ui'
import { useAuthStore } from '@/store/authStore'
import { useTicketStore } from '@/store/ticketStore'
import { useToastStore } from '@/store/toastStore'

const CATEGORY_OPTIONS = ['General', 'Bug', 'Query', 'Feature Request', 'Resolved']

export default function CannedRepliesPage() {
  const currentUser = useAuthStore((s) => s.currentUser)
  const cannedReplies = useTicketStore((s) => s.cannedReplies)
  const addCannedReply = useTicketStore((s) => s.addCannedReply)
  const updateCannedReply = useTicketStore((s) => s.updateCannedReply)
  const addToast = useToastStore((s) => s.addToast)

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
      updateCannedReply(editingItem.id, {
        title: title.trim(),
        category,
        body: body.trim(),
      })
    } else {
      addCannedReply({
        companyId: currentUser.companyId,
        title,
        category,
        body,
      })
    }
    setModalOpen(false)
  }

  const handleCopy = (item) => {
    navigator.clipboard?.writeText(item.body)
    addToast({ title: 'Template copied', message: item.title, type: 'info' })
  }

  if (loading) {
    return (
      <div className="stack-md">
        <Skeleton className="canned-replies-skeleton" />
        <div className="two-column-grid">
          <Skeleton className="canned-replies-skeleton-2" />
          <Skeleton className="canned-replies-skeleton-2" />
        </div>
      </div>
    )
  }

  return (
    <div className="stack-xl">
      <div className="page-header-center">
        <div>
          <h1 className="page-title-small">Canned Replies</h1>
          <p className="page-subtitle-dark">
            Reusable response templates available inside Ticket Drawer. Supports{' '}
            <code className="canned-replies-code">{'{{customerName}}'}</code>{' '}
            and{' '}
            <code className="canned-replies-code">{'{{ticketId}}'}</code>.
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
        <div className="two-column-grid">
          {companyTemplates.map((item) => (
            <div
              key={item.id}
              className="canned-replies-title-card"
            >
              <div className="stack-sm-tight">
                <div className="bar-top">
                  <h3 className="card-title-soft">{item.title}</h3>
                  <Badge tone="indigo">{item.category}</Badge>
                </div>
                <p className="canned-replies-body-text">
                  {item.body}
                </p>
              </div>

              <div className="canned-replies-actions">
                <Dropdown
                  align="right"
                  trigger={
                    <button
                      type="button"
                      aria-label={`Actions for ${item.title}`}
                      title="Template actions"
                      className="icon-button-smooth"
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
          <div className="form-grid-wide">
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
