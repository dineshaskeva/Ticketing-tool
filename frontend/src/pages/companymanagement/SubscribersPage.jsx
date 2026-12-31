import { useMemo, useState } from 'react'
import { Alert } from 'antd'
import { ArrowLeftRight, Clock, CreditCard, Eye, Store } from 'lucide-react'
import { useSelector } from 'react-redux'
import { useNavigate } from 'react-router-dom'
import {
  Avatar,
  Badge,
  Button,
  PlanBadge,
  RowActions,
  SearchInput,
  Select,
  Table,
  Tabs,
  UsageBar,
} from '@/components/elements'
import { SubscriberDrawer } from '@/components/modals/companymanagement/SubscriberDrawer'
import { getSubscriber, HEALTH_OPTIONS } from '@/utils/entities/subscriberUtils'
import { formatDate, formatINR } from '@/utils/helpers/formatters'

const PAGE_SIZE = 10

/** Who is on a paid plan, who is on a trial, and how much of their plan they use. */
export default function SubscribersPage() {
  const navigate = useNavigate()
  const tenants = useSelector((s) => s.platform.tenants)
  const plans = useSelector((s) => s.platform.plans)
  const users = useSelector((s) => s.users.users)
  const tickets = useSelector((s) => s.tickets.tickets)

  const [activeTab, setActiveTab] = useState('subscriptions') // subscriptions | trials
  const [search, setSearch] = useState('')
  const [health, setHealth] = useState('all')
  const [selectedId, setSelectedId] = useState(null)
  const [drawerOpen, setDrawerOpen] = useState(false)

  const subscribers = useMemo(
    () => tenants.map((tenant) => getSubscriber(tenant, { plans, users, tickets })),
    [tenants, plans, users, tickets]
  )

  const showTrials = activeTab === 'trials'
  const trialCount = subscribers.filter((s) => s.isTrial).length
  const tabRows = subscribers.filter((s) => s.isTrial === showTrials)
  const attentionCount = tabRows.filter((s) => s.health.key !== 'healthy').length

  const query = search.trim().toLowerCase()
  const rows = tabRows.filter((s) => {
    if (health !== 'all' && s.health.key !== health) return false
    return (
      !query ||
      [s.tenant.name, s.tenant.ownerName, s.tenant.ownerEmail, s.planName].some((text) =>
        text?.toLowerCase().includes(query)
      )
    )
  })

  const openDetails = (id) => {
    setSelectedId(id)
    setDrawerOpen(true)
  }
  const viewProfile = (id) => navigate(`/superadmin/companies?tenant=${id}`)
  const manageSubscription = () => navigate('/superadmin/subscriptions')

  const columns = [
    {
      key: 'business',
      label: 'Business & Owner',
      headerClassName: 'data-cell-wide',
      className: 'data-cell-wide',
      render: ({ id, tenant }) => (
        <div className="row gap-3">
          <Avatar name={tenant.name} />
          <div>
            <Button variant="plain" className="card-title-soft clickable" onClick={() => openDetails(id)}>
              {tenant.name}
            </Button>
            <div className="text-muted">{tenant.ownerName}</div>
            <div className="text-muted">{tenant.ownerEmail}</div>
          </div>
        </div>
      ),
    },
    {
      key: 'plan',
      label: 'Plan',
      headerClassName: 'data-cell-wide',
      className: 'nowrap data-cell-wide',
      render: ({ plan, planName, isTrial }) => (
        <>
          <PlanBadge name={planName} />
          <div className="text-muted mt-1">
            {isTrial ? '14 days free' : `${formatINR(plan?.monthlyPrice)} / month`}
          </div>
        </>
      ),
    },
    {
      key: 'period',
      label: showTrials ? 'Trial Ends' : 'Renews On',
      headerClassName: 'nowrap data-cell-wide',
      className: 'nowrap data-cell-wide',
      render: ({ period }) => (
        <>
          <div className="medium text-title">{formatDate(period.end)}</div>
          <div className={`mt-0-5 subscriber-period-${period.tone}`}>{period.text}</div>
        </>
      ),
    },
    {
      key: 'usage',
      label: 'Monthly Usage',
      headerClassName: 'data-cell-wide subscriber-usage-column',
      className: 'data-cell-wide',
      render: ({ usage }) => (
        <>
          <UsageBar {...usage.tickets} />
          <UsageBar {...usage.messages} />
        </>
      ),
    },
    {
      key: 'workspace',
      label: 'Workspace',
      headerClassName: 'data-cell-wide',
      className: 'nowrap data-cell-wide',
      render: ({ usage }) => (
        <dl className="subscriber-workspace">
          {[usage.agents, usage.departments, usage.queues].map(({ label, used, limit, percent }) => (
            <div key={label}>
              <dt className="text-muted">{label}</dt>
              <dd className={percent >= 100 ? 'subscriber-period-over' : 'text-strong'}>
                {used} / {limit}
              </dd>
            </div>
          ))}
        </dl>
      ),
    },
    {
      key: 'health',
      label: 'Usage Status',
      headerClassName: 'nowrap data-cell-wide',
      className: 'nowrap data-cell-wide',
      render: ({ health: { tone, label, reason } }) => (
        <>
          <Badge tone={tone} dot>{label}</Badge>
          {reason && <div className="text-muted mt-1">{reason}</div>}
        </>
      ),
    },
    {
      key: 'actions',
      label: 'Actions',
      headerClassName: 'text-right data-cell-wide',
      className: 'text-right data-cell-wide',
      antd: { fixed: 'right' },
      render: ({ id, tenant }) => (
        <RowActions
          name={tenant.name}
          actions={[
            { label: 'View Details', icon: Eye, tone: 'sky', onClick: () => openDetails(id) },
            { label: 'View Business Profile', icon: Store, tone: 'indigo', onClick: () => viewProfile(id) },
            { label: 'Manage Subscription', icon: ArrowLeftRight, tone: 'green', onClick: manageSubscription },
          ]}
        />
      ),
    },
  ]

  return (
    <div className="stack-lg">
      <div>
        <div className="text-small text-muted mb-1">
          Super Admin <span className="text-pale dot-separator">/</span>{' '}
          <span className="medium text-title">Subscribers &amp; Trials</span>
        </div>
        <h1 className="page-title">Subscribers &amp; Trials</h1>
        <p className="text-body text-muted mt-0-5">
          See who is on a paid plan or a trial, when it ends, and how much of the plan they use
        </p>
      </div>

      <Tabs
        activeTab={activeTab}
        onChange={setActiveTab}
        tabs={[
          {
            key: 'subscriptions',
            label: 'Subscriptions',
            icon: <CreditCard className="icon-md" />,
            count: subscribers.length - trialCount,
          },
          { key: 'trials', label: 'Trials', icon: <Clock className="icon-md" />, count: trialCount },
        ]}
      />

      {attentionCount > 0 && (
        <Alert
          type="warning"
          showIcon
          title={`${attentionCount} ${
            attentionCount === 1 ? 'business is' : 'businesses are'
          } near or over a plan limit.`}
        />
      )}

      <div className="table-card">
        <div className="row border-bottom gap-3 wrap p-3-5">
          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder="Search business, owner or plan"
            aria-label="Search subscribers"
            className="search-box-fixed"
          />
          <Select
            bare
            size="small"
            aria-label="Usage status"
            value={health}
            onChange={(e) => setHealth(e.target.value)}
            options={HEALTH_OPTIONS}
          />
        </div>

        <div className="table-scroll">
          <Table
            key={activeTab}
            columns={columns}
            data={rows}
            scroll={{ x: 'max-content' }}
            pagination={{ pageSize: PAGE_SIZE, hideOnSinglePage: true, showSizeChanger: false }}
            emptyText={`No ${activeTab} match your filters.`}
            headerRowClassName="text-small-semibold-body-2 askeva-table-head"
            className="text-small"
          />
        </div>
      </div>

      <SubscriberDrawer
        subscriber={subscribers.find((s) => s.id === selectedId)}
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        onViewProfile={() => viewProfile(selectedId)}
        onManage={manageSubscription}
      />
    </div>
  )
}
