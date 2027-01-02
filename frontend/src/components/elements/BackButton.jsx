import { ArrowLeft } from 'lucide-react'
import { Button } from '@/components/elements/Button'

/** Green "Back" button. It always sits at the right end of its row. */
export function BackButton({ children = 'Back', onClick }) {
  return (
    <Button
      variant="secondary"
      size="sm"
      className="back-button"
      leftIcon={<ArrowLeft className="icon-sm" />}
      onClick={onClick}
    >
      {children}
    </Button>
  )
}
