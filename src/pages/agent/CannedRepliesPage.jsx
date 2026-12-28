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
      <div className="space-y-4">
        <Skeleton className="h-12 w-full rounded-xl" />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Skeleton className="h-44 rounded-xl" />
          <Skeleton className="h-44 rounded-xl" />
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold text-slate-900">Canned Replies</h1>
          <p className="text-sm text-slate-600 mt-0.5">
            Reusable response templates available inside Ticket Drawer. Supports{' '}
            <code className="text-xs bg-slate-100 px-1.5 py-0.5 rounded">{'{{customerName}}'}</code>{' '}
            and{' '}
            <code className="text-xs bg-slate-100 px-1.5 py-0.5 rounded">{'{{ticketId}}'}</code>.
          </p>
        </div>

        <Button leftIcon={<Plus className="w-4 h-4" />} onClick={openCreate}>
          New Template
        </Button>
      </div>

      <SearchInput
        value={search}
        onChange={setSearch}
        placeholder="Search templates by title, category, or content..."
        className="sm:max-w-sm"
      />

      {companyTemplates.length === 0 ? (
        <EmptyState
          icon={<MessageSquareText className="w-6 h-6" />}
          title="No canned replies found"
          description="Create reusable templates to reply faster and consistently."
          action={
            <Button size="sm" onClick={openCreate}>
              Create Template
            </Button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {companyTemplates.map((item) => (
            <div
              key={item.id}
              className="bg-white rounded-xl border border-slate-200 shadow-sm p-5 flex flex-col justify-between gap-4"
            >
              <div className="space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <h3 className="text-sm font-semibold text-slate-900">{item.title}</h3>
                  <Badge tone="indigo">{item.category}</Badge>
                </div>
                <p className="text-xs text-slate-600 leading-relaxed whitespace-pre-line bg-slate-50 border border-slate-100 rounded-lg p-3">
                  {item.body}
                </p>
              </div>

              <div className="flex items-center justify-end pt-2 border-t border-slate-100">
                <Dropdown
                  align="right"
                  trigger={
                    <button
                      type="button"
                      aria-label={`Actions for ${item.title}`}
                      title="Template actions"
                      className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer"
                    >
                      <MoreVertical className="w-4 h-4" />
                    </button>
                  }
                  items={[
                    {
                      key: 'copy',
                      label: 'Copy Template',
                      icon: <Copy className="w-3.5 h-3.5" />,
                      onClick: () => handleCopy(item),
                    },
                    {
                      key: 'edit',
                      label: 'Edit Template',
                      icon: <Edit2 className="w-3.5 h-3.5" />,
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
        <form id="canned-reply-form" onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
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
