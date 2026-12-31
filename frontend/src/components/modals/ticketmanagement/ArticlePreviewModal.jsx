import { Button, Modal } from '@/components/elements'
import { addToast } from '@/redux/slices/toastsSlice'

export function ArticlePreviewModal({ onCancel, dispatch, previewArticle, setPreviewArticle }) {
  return (
    <Modal
      open={Boolean(previewArticle)}
      onClose={() => setPreviewArticle(null)}
      title={previewArticle?.title || 'Knowledge Base'}
      description={previewArticle ? `${previewArticle.category} • ${previewArticle.readTime}` : ''}
      size="md"
      footer={
        <>
          <Button variant="secondary" onClick={() => setPreviewArticle(null)}>
            Still need a ticket
          </Button>
          <Button
            onClick={() => {
              setPreviewArticle(null)
              dispatch(addToast({
                title: 'Glad that helped!',
                message: 'Ticket deflected via Knowledge Base.',
                type: 'success',
              }))
              onCancel?.()
            }}
          >
            This solved my issue
          </Button>
        </>
      }
    >
      <p className="leading-1-625 text-body-2 pre-line text-body-3">
        {previewArticle?.body}
      </p>
    </Modal>
  )
}
