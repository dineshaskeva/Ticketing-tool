import { Button, Modal } from '@/components/elements'
import { DEMO_PERSONAS } from '@/utils/domain/permissions'
import { switchRole } from '@/redux/slices/authSlice'
import { cn } from '@/utils/helpers/cn'

export function PortalSwitchRoleModal({
  dispatch,
  navigate,
  currentUser,
  roleModalOpen,
  setRoleModalOpen,
}) {
  return (
    <Modal
      open={roleModalOpen}
      onClose={() => setRoleModalOpen(false)}
      title="Switch Demo Role"
      description="Jump immediately into any role workspace while preserving your active account state."
      size="sm"
    >
      <div className="gap-2-5 grid half-grid-medium">
        {DEMO_PERSONAS.map((item) => {
          const active =
            currentUser?.role === item.role &&
            (!item.tier || currentUser?.tier === item.tier)
          return (
            <Button
              key={item.key}
              variant="plain"
              onClick={() => {
                setRoleModalOpen(false)
                dispatch(switchRole(item.role, navigate, item.tier ? { tier: item.tier } : {}))
              }}
              className={cn(
                'smooth-all-p-3-outlined-rounded-3',
                active
                  ? 'semibold-ink customer-layout-label-button-active'
                  : 'choice-idle hover-bg-primary-50-40 text-body-2'
              )}
            >
              <div className="text-small-semibold">{item.label}</div>
              <div className="text-10px-muted mt-0-5">
                {active ? 'Current role' : 'Click to switch'}
              </div>
            </Button>
          )
        })}
      </div>
    </Modal>
  )
}
