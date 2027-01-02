import { Collapse } from 'antd'

export function Accordion({ items = [], allowMultiple = false, defaultOpen = true, className = '' }) {
  return (
    <Collapse
      accordion={!allowMultiple}
      defaultActiveKey={defaultOpen && items[0] ? [items[0].key ?? 0] : []}
      expandIconPlacement="end"
      className={className}
      items={items.map((item, idx) => ({ key: item.key ?? idx, label: item.title, children: item.content }))}
    />
  )
}
