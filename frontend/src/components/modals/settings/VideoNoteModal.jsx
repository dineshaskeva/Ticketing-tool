import { Button, FilePicker, Form, Input, Modal, Textarea } from '@/components/elements'
import { Upload } from 'lucide-react'

export function VideoNoteModal({
  modalOpen,
  setModalOpen,
  editingId,
  vTitle,
  setVTitle,
  vDesc,
  setVDesc,
  vFileName,
  setVFileName,
  handleSaveNote,
}) {
  return (
    <Modal
      open={modalOpen}
      onClose={() => setModalOpen(false)}
      title={editingId ? 'Edit Video Note' : 'Add Video Note'}
      size="md"
    >
      <Form onSubmit={handleSaveNote} className="stack-md">
        <Input
          label="Title *"
          placeholder="Enter video note title"
          value={vTitle}
          onChange={(e) => setVTitle(e.target.value)}
          required
        />
        <Textarea
          label="Description"
          placeholder="Enter description"
          value={vDesc}
          onChange={(e) => setVDesc(e.target.value)}
          rows={3}
        />
        <div>
          <label className="text-small block text-semibold mb-1-5-body">
            Upload Video
          </label>
          <FilePicker
            size="sm"
            className="full-width"
            leftIcon={<Upload className="icon-md" />}
            accept="video/*"
            onChange={(e) => {
              const file = e.target.files?.[0]
              if (file) setVFileName(file.name)
            }}
          >
            {vFileName ? `Selected: ${vFileName}` : 'Click to Upload Video'}
</FilePicker>
          <p className="text-tiny-faint mt-1">
            Supported formats: MP4, MOV, AVI, WMV, FLV, WebM, MKV (Max: 100MB)
          </p>
        </div>
        <div className="justify-end flex-gap-2 pt-2-border-top-light">
          <Button type="button" variant="secondary" onClick={() => setModalOpen(false)}>
            Cancel
          </Button>
          <Button type="submit">OK</Button>
        </div>
      </Form>
    </Modal>
  )
}
