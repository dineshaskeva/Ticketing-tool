import { useState } from 'react'
import { useDispatch } from 'react-redux'
import { Segmented } from 'antd'
import { Lock, Plug, Send, Settings2 } from 'lucide-react'
import { Button, EmptyState, IntegrationCard, SearchInput, Toggle } from '@/components/elements'
import { ConfigureIntegrationModal } from '@/components/modals/settings/ConfigureIntegrationModal'
import { toggleIntegration } from '@/redux/slices/platformSlice'
import { addToast } from '@/redux/slices/toastsSlice'

const FILTERS = [
  { value: 'all', label: 'All' },
  { value: 'connected', label: 'Connected' },
  { value: 'available', label: 'Not Connected' },
  { value: 'locked', label: 'Not in Plan' },
]

const getGroup = (item) => (item.access ? 'locked' : item.enabled && item.configured ? 'connected' : 'available')

const getStatus = (item) => {
  if (item.access === 'pending') return { label: 'Pending Approval', tone: 'amber' }
  if (item.access) return { label: 'Not in Plan', tone: 'slate' }
  if (item.enabled && item.configured) return { label: item.config?.mode ? `Connected (${item.config.mode})` : 'Connected', tone: 'emerald' }
  if (item.enabled) return { label: 'Setup Required', tone: 'amber' }
  return { label: 'Not Connected', tone: 'slate' }
}

/**
 * Integration cards with search and a status filter.
 * An item with `access` ('locked' or 'pending') cannot be used yet; `lockedAction(item)` is its button.
 */
export function IntegrationGrid({ items, lockedAction }) {
  const dispatch = useDispatch()
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState('all')
  const [configuring, setConfiguring] = useState(null)

  const count = (value) => (value === 'all' ? items.length : items.filter((item) => getGroup(item) === value).length)
  const query = search.trim().toLowerCase()
  const shown = items.filter(
    (item) =>
      (filter === 'all' || getGroup(item) === filter) &&
      (!query || `${item.name} ${item.purpose}`.toLowerCase().includes(query))
  )

  const test = (item) => {
    const isReady = item.enabled && item.configured
    dispatch(addToast({
      title: isReady ? `${item.name} test passed` : `${item.name} is not connected`,
      message: isReady ? 'Simulated check. No real message was sent.' : 'Configure it and turn it on first.',
      type: isReady ? 'success' : 'info',
    }))
  }

  return (
    <div className="stack-md">
      <div className="integration-toolbar">
        <div className="integration-filter">
          <Segmented
            value={filter}
            onChange={setFilter}
            aria-label="Filter integrations"
            options={FILTERS.filter(({ value }) => value !== 'locked' || lockedAction).map(({ value, label }) => ({
              value,
              label: `${label} (${count(value)})`,
            }))}
          />
        </div>
        <SearchInput value={search} onChange={setSearch} placeholder="Search integrations" className="integration-search" />
      </div>

      {shown.length === 0 ? (
        <EmptyState icon={<Plug className="icon-lg" />} title="No integrations found" description="Try another search or filter." />
      ) : (
        <div className="integration-grid">
          {shown.map((item) => (
            <IntegrationCard
              key={item.id}
              item={item}
              locked={Boolean(item.access)}
              status={getStatus(item)}
              control={
                item.access ? (
                  <Lock className="icon-md text-faint" role="img" aria-label="Locked" />
                ) : (
                  <Toggle checked={Boolean(item.enabled)} onChange={() => dispatch(toggleIntegration(item.id))} aria-label={`Turn ${item.name} on or off`} />
                )
              }
              actions={
                item.access ? (
                  lockedAction(item)
                ) : (
                  <>
                    <Button size="sm" variant="secondary" leftIcon={<Send className="icon-sm" />} onClick={() => test(item)}>Test</Button>
                    <Button size="sm" leftIcon={<Settings2 className="icon-sm" />} onClick={() => setConfiguring(item)}>Configure</Button>
                  </>
                )
              }
            />
          ))}
        </div>
      )}

      <ConfigureIntegrationModal item={configuring} onClose={() => setConfiguring(null)} />
    </div>
  )
}
