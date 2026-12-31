import { Badge as AntBadge, Tabs as AntTabs } from 'antd'
import { cn } from '@/utils/helpers/cn'

export function Tabs({ tabs = [], activeTab, onChange, className = '' }) {
  return (
    <AntTabs
      activeKey={activeTab}
      onChange={onChange}
      className={cn('can-shrink', className)}
      items={tabs.map((tab) => ({
        key: tab.key,
        icon: tab.icon,
        label: (
          <span className="inline-row gap-2">
            {tab.label}
            {typeof tab.count === 'number' && (
              <AntBadge
                count={tab.count}
                showZero
                overflowCount={999}
                color={tab.key === activeTab ? 'var(--primary)' : 'var(--gray-400)'}
              />
            )}
          </span>
        ),
      }))}
    />
  )
}
