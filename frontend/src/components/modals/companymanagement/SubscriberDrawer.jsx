import { Progress } from 'antd'
import {
  ArrowLeftRight,
  Building2,
  Gauge,
  Headphones,
  ListOrdered,
  Mail,
  MapPin,
  MessageSquare,
  Phone,
  Store,
  Ticket,
  User,
  Users,
} from 'lucide-react'
import {
  Avatar,
  Badge,
  Button,
  DetailPanel,
  DetailTile,
  Drawer,
  PlanBadge,
  UsageMeter,
} from '@/components/elements'
import { getAccountStatus } from '@/services/tenantService'
import { formatDate, formatINR } from '@/utils/helpers/formatters'

const PERIOD_COLORS = { ok: 'var(--primary)', soon: 'var(--warning)', over: 'var(--danger)' }

/** Quick view of one subscriber or trial: plan period, limits and who to contact. */
export function SubscriberDrawer({ subscriber, open, onClose, onViewProfile, onManage }) {
  if (!subscriber) return null
  const { tenant, plan, planName, isTrial, trial, period, usage, customers } = subscriber
  const status = getAccountStatus(tenant, trial)

  return (
    <Drawer
      open={open}
      onClose={onClose}
      size="lg"
      title={
        <span className="row gap-3">
          <Avatar name={tenant.name} size="lg" />
          <span className="can-shrink">
            <span className="detail-name">{tenant.name}</span>
            <span className="subscriber-drawer-industry">{tenant.industry}</span>
          </span>
        </span>
      }
      footer={
        <>
          <Button variant="secondary" leftIcon={<Store className="icon-md" />} onClick={onViewProfile}>
            View Business Profile
          </Button>
          <Button leftIcon={<ArrowLeftRight className="icon-md" />} onClick={onManage}>
            Manage Subscription
          </Button>
        </>
      }
    >
      <div className="stack-lg">
        <section className="subscriber-period">
          <div className="row between wrap gap-3">
            <div className="row wrap gap-2">
              <PlanBadge name={planName} />
              <Badge tone={status.tone} dot>{status.label}</Badge>
            </div>
            <strong className="text-strong">
              {isTrial ? '14 days free' : `${formatINR(plan?.monthlyPrice)} / month`}
            </strong>
          </div>
          <div>
            <div className={`subscriber-period-text subscriber-period-${period.tone}`}>{period.text}</div>
            <Progress
              percent={period.percent}
              showInfo={false}
              strokeColor={PERIOD_COLORS[period.tone]}
              aria-label={`${isTrial ? 'Trial' : 'Plan'} period: ${period.text}`}
            />
            <div className="row between gap-3 text-small text-muted">
              <span>Started {formatDate(period.start)}</span>
              <span>
                {isTrial ? 'Trial end' : 'Renewal'} {formatDate(period.end)}
              </span>
            </div>
          </div>
        </section>

        <DetailPanel icon={Gauge} title="Plan Usage">
          <div className="detail-tiles">
            <UsageMeter icon={Ticket} tone="sky" {...usage.tickets} />
            <UsageMeter icon={MessageSquare} tone="green" {...usage.messages} />
            <UsageMeter icon={Headphones} tone="purple" {...usage.agents} />
            <UsageMeter icon={Building2} tone="indigo" {...usage.departments} />
            <UsageMeter icon={ListOrdered} tone="amber" {...usage.queues} />
          </div>
        </DetailPanel>

        <DetailPanel icon={User} title="Owner & Contact">
          <dl className="detail-tiles">
            <DetailTile icon={User} tone="green" label="Owner">{tenant.ownerName}</DetailTile>
            <DetailTile icon={Mail} tone="sky" label="Email">
              {tenant.ownerEmail && (
                <a href={`mailto:${tenant.ownerEmail}`} className="text-primary">{tenant.ownerEmail}</a>
              )}
            </DetailTile>
            <DetailTile icon={Phone} tone="purple" label="Phone Number">
              {tenant.phone && (
                <a href={`tel:${tenant.phone.replace(/[^\d+]/g, '')}`} className="text-primary">{tenant.phone}</a>
              )}
            </DetailTile>
            <DetailTile icon={Users} tone="indigo" label="Customers">{String(customers)}</DetailTile>
            <DetailTile icon={MapPin} tone="rose" label="Location">{tenant.location}</DetailTile>
          </dl>
        </DetailPanel>
      </div>
    </Drawer>
  )
}
