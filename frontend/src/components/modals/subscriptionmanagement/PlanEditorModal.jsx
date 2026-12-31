import { Button, Form, Input, Modal } from '@/components/elements'
import { cn } from '@/utils/helpers/cn'
import { Check } from 'lucide-react'
import { getDefaultTicketingModules } from '@/utils/entities/platformUtils'
import { getCoreModules, getModuleGroups } from '@/utils/entities/subscriptionUtils'

const DEFAULT_TICKETING_MODULES = getDefaultTicketingModules()

const MODULE_GROUPS = getModuleGroups()

const CORE_MODULES = getCoreModules()

export function PlanEditorModal({
  isAddMode,
  setIsAddMode,
  editingPlan,
  setEditingPlan,
  editTab,
  setEditTab,
  editForm,
  setEditForm,
  integrationNames,
  toggleModule,
  toggleIntegration,
  handleSave,
  editTabs,
}) {
  return (
    <Modal
      open={Boolean(editingPlan)}
      onClose={() => {
        setEditingPlan(null)
        setIsAddMode(false)
      }}
      title={
        isAddMode
          ? 'Add Plan Tree'
          : editingPlan
          ? `Configure ${editingPlan.name} Plan`
          : ''
      }
      size="xl"
    >
      <Form onSubmit={handleSave} className="stack-md">
        <div className="row border-bottom gap-6 wrap">
          {editTabs.map((t) => (
            <Button
              key={t.key}
              variant="plain"
              onClick={() => setEditTab(t.key)}
              className={cn(
                'text-small nowrap text-semibold clickable smooth subscription-plans-edit-tab-button',
                editTab === t.key
                  ? 'tab-current'
                  : 'text-muted hover-strong tab-idle-strong'
              )}
            >
              {t.label}
            </Button>
          ))}
        </div>

        {editTab === 'basics' && (
          <div className="stack-md pad-top">
            <div className="grid-1 gap-4 form-grid-wide">
              <Input
                label="Plan Name"
                value={editForm.name}
                onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                required
              />
              <Input
                label="Tagline"
                value={editForm.tagline}
                onChange={(e) => setEditForm({ ...editForm, tagline: e.target.value })}
              />
            </div>
            <div className="grid-1 gap-4 form-grid-wide">
              <Input
                label="Monthly Price (INR)"
                type="number"
                value={editForm.monthlyPrice}
                onChange={(e) => setEditForm({ ...editForm, monthlyPrice: e.target.value })}
                required
              />
              <Input
                label="Annual Price (INR)"
                type="number"
                value={editForm.annualPrice}
                onChange={(e) => setEditForm({ ...editForm, annualPrice: e.target.value })}
                required
              />
            </div>
          </div>
        )}

        {editTab === 'limits' && (
          <div className="grid-1 gap-4 pad-top subscription-plans-grid-2">
            <Input
              label="Max Agents"
              type="number"
              value={editForm.maxAgents}
              onChange={(e) => setEditForm({ ...editForm, maxAgents: e.target.value })}
              required
            />
            <Input
              label="Max Departments"
              type="number"
              value={editForm.maxDepartments}
              onChange={(e) => setEditForm({ ...editForm, maxDepartments: e.target.value })}
              required
            />
            <Input
              label="Max Queues"
              type="number"
              value={editForm.maxQueues}
              onChange={(e) => setEditForm({ ...editForm, maxQueues: e.target.value })}
              required
            />
            <Input
              label="Tickets / Month"
              type="number"
              value={editForm.maxTicketsPerMonth}
              onChange={(e) => setEditForm({ ...editForm, maxTicketsPerMonth: e.target.value })}
              required
            />
            <Input
              label="Messages / Month"
              type="number"
              value={editForm.maxMessagesPerMonth}
              onChange={(e) => setEditForm({ ...editForm, maxMessagesPerMonth: e.target.value })}
              required
            />
          </div>
        )}

        {editTab === 'modules' && (
          <div className="stack-sm">
            <div className="row justify-end gap-2">
              <Button
                type="button"
                size="sm"
                variant="secondary"
                onClick={() =>
                  setEditForm((prev) => ({
                    ...prev,
                    enabledModules: [...DEFAULT_TICKETING_MODULES],
                  }))
                }
              >
                Enable All
              </Button>
              <Button
                type="button"
                size="sm"
                variant="secondary"
                onClick={() =>
                  setEditForm((prev) => ({
                    ...prev,
                    enabledModules: [...CORE_MODULES],
                  }))
                }
              >
                Core Only
              </Button>
            </div>

            <div className="stack-sm overflow-y-auto subscription-plans-stack-3">
              {MODULE_GROUPS.map((group) => (
                <div
                  key={group.title}
                  className="stack-sm-tight p-4 rounded-3 subscription-plans-title-panel"
                >
                  <div className="text-11px text-muted bold caps">
                    {group.title}
                  </div>
                  <div className="grid-1 gap-2-5 subscription-plans-grid-3">
                    {group.items.map((mod) => {
                      const checked = editForm.enabledModules.includes(mod)
                      return (
                        <Button
                          key={mod}
                          variant="plain"
                          onClick={() => toggleModule(mod)}
                          className="row text-small medium clickable gap-2-5 subscription-plans-toggle-module-button"
                        >
                          <span
                            className={cn(
                              'row icon-md keep-size smooth justify-center subscription-plans-label',
                              checked
                                ? 'fill-primary-outlined'
                                : 'border-gray-300 bg-surface'
                            )}
                          >
                            {checked && <Check className="icon-xs subscription-plans-check-icon" />}
                          </span>
                          <span>{mod}</span>
                        </Button>
                      )
                    })}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {editTab === 'integrations' && (
          <div className="stack-sm p-4 rounded-3 subscription-plans-platform-integrations-panel">
            <div className="text-11px text-muted bold caps">
              PLATFORM INTEGRATIONS
            </div>
            <div className="grid-1 gap-2-5 subscription-plans-grid-3">
              {integrationNames.map((intName) => {
                const checked = editForm.enabledIntegrations.includes(intName)
                return (
                  <Button
                    key={intName}
                    variant="plain"
                    onClick={() => toggleIntegration(intName)}
                    className="row text-small medium clickable gap-2-5 subscription-plans-toggle-module-button"
                  >
                    <span
                      className={cn(
                        'row icon-md keep-size smooth justify-center subscription-plans-label',
                        checked
                          ? 'fill-primary-outlined'
                          : 'border-gray-300 bg-surface'
                      )}
                    >
                      {checked && <Check className="icon-xs subscription-plans-check-icon" />}
                    </span>
                    <span>{intName}</span>
                  </Button>
                )
              })}
            </div>
          </div>
        )}

        <div className="justify-end flex-gap-2 pt-2-border-top-light">
          <Button variant="secondary" type="button" onClick={() => setEditingPlan(null)}>
            Cancel
          </Button>
          <Button variant="primary" type="submit">
            Save Plan Changes
          </Button>
        </div>
      </Form>
    </Modal>
  )
}
