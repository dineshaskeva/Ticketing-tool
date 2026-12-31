import { MoreVertical } from 'lucide-react'
import { Button } from '@/components/elements/Button'
import { Dropdown } from '@/components/elements/Dropdown'

/**
 * Three-dot button for a table row. It opens a menu with a coloured icon and a name for each action.
 * actions: [{ label, icon, tone, onClick }], where falsy items are skipped.
 * `tone`: green, sky, amber, rose, purple or indigo. `name` says which row it is, for screen readers.
 */
export function RowActions({ actions, name }) {
  return (
    <Dropdown
      trigger={
        <Button variant="plain" className="row-actions-button" aria-label={`Actions for ${name}`}>
          <MoreVertical className="icon-md" />
        </Button>
      }
      items={actions.filter(Boolean).map(({ label, icon: Icon, tone = 'green', onClick }) => ({
        label,
        icon: (
          <span className={`row-action-icon detail-tone-${tone}`}>
            <Icon className="icon-md" />
          </span>
        ),
        danger: tone === 'rose',
        onClick,
      }))}
    />
  )
}
