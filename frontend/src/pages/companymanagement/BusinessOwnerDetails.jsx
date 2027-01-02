import { Alert } from 'antd'
import {
  AtSign,
  Ban,
  Building2,
  CalendarCheck,
  CalendarClock,
  CheckCircle2,
  Clock,
  CreditCard,
  Edit3,
  Gauge,
  Globe,
  Headphones,
  LifeBuoy,
  ListOrdered,
  Mail,
  MapPin,
  MessageSquare,
  Phone,
  Receipt,
  ReceiptText,
  Store,
  Ticket,
  User,
  Users,
} from 'lucide-react'
import { useSelector } from 'react-redux'
import { Avatar, BackButton, Badge, Button, DetailIcon, DetailPanel, DetailTile, UsageMeter } from '@/components/elements'
import { getAccountStatus, getTrialStatus } from '@/services/tenantService'
import { normalizeRole } from '@/utils/domain/permissions'
import { getBusinessUsage, getUsageStatus } from '@/utils/entities/businessUsage'
import { formatDate, formatINR } from '@/utils/helpers/formatters'

const plural = (count, word) => `${count} ${word}${count === 1 ? '' : 's'}`

function EmptyNote({ icon, children }) {
  return (
    <div className="detail-empty-note">
      <DetailIcon icon={icon} />
      <p>{children}</p>
    </div>
  )
}

/** View page of one Business Owner. The dialogs live in CompaniesPage. */
export function BusinessOwnerDetails({ tenant, onBack, onEdit, onToggleStatus }) {
  const plans = useSelector((s) => s.platform.plans)
  const plan = plans.find((p) => p.id === tenant.planId)
  const allInvoices = useSelector((s) => s.platform.invoices)
  const allSupportTickets = useSelector((s) => s.platform.supportTickets)
  const users = useSelector((s) => s.users.users)
  const tickets = useSelector((s) => s.tickets.tickets)
  const messages = useSelector((s) => s.tickets.messages)

  const trial = getTrialStatus(tenant)
  const status = getAccountStatus(tenant, trial, plan)
  const isSuspended = tenant.status === 'suspended'

  const usage = getBusinessUsage(tenant, { plans, users, tickets, messages })
  const usageStatus = getUsageStatus(usage)
  const modules = plan?.enabledModules || []
  const managerCount = users.filter(
    (u) => u.companyId === tenant.id && u.status === 'active' && normalizeRole(u.role, u.tier) === 'MANAGER'
  ).length

  const invoices = allInvoices.filter(
    (inv) => inv.tenantId === tenant.id && inv.status !== 'Trial' && !String(inv.id || '').startsWith('TRIAL-')
  )
  const supportTickets = allSupportTickets.filter((tk) => tk.tenantId === tenant.id)

  const planStart = tenant.subscriptionStartedAt || tenant.joinedAt || tenant.createdAt
  const planEnd = tenant.renewalDate || trial.trialEndsAt

  return (
    <div className="stack-lg">
      <div className="row">
        <BackButton onClick={onBack}>Back to Business Owners</BackButton>
      </div>

      {isSuspended && (
        <Alert
          type="error"
          showIcon
          title={`Suspended${tenant.suspendedAt ? ` on ${formatDate(tenant.suspendedAt)}` : ''}`}
          description={tenant.suspendReason}
        />
      )}

      {/* Which business this is, what can be done, and the key facts */}
      <section className="detail-panel">
        <div className="detail-header">
          <div className="row gap-3 can-shrink">
            <Avatar name={tenant.name} size="lg" />
            <div className="can-shrink">
              <div className="row wrap gap-2">
                <h1 className="detail-name">{tenant.name}</h1>
                <Badge tone={status.tone} dot>{status.label}</Badge>
              </div>
              <p className="text-small text-muted mt-0-5">
                {tenant.industry} · Tenant ID: {tenant.id} · Slug: {tenant.slug || `/${tenant.id}`}
              </p>
            </div>
          </div>
          <div className="row wrap gap-2">
            <Button variant="secondary" leftIcon={<Edit3 className="icon-md" />} onClick={onEdit}>
              Edit Organization
            </Button>
            <Button
              variant={isSuspended ? 'primary' : 'danger'}
              leftIcon={isSuspended ? <CheckCircle2 className="icon-md" /> : <Ban className="icon-md" />}
              onClick={onToggleStatus}
            >
              {isSuspended ? 'Reactivate' : 'Suspend'}
            </Button>
          </div>
        </div>

        <dl className="detail-facts">
          <DetailTile icon={CreditCard} tone="green" label="Subscription Plan">
            {trial.isTrial
              ? '14 Days Free Trial'
              : `${plan?.name || tenant.plan} · ${formatINR(plan?.monthlyPrice || 0)}/mo`}
          </DetailTile>
          <DetailTile icon={CalendarCheck} tone="sky" label="Plan Start">{planStart && formatDate(planStart)}</DetailTile>
          <DetailTile icon={CalendarClock} tone="amber" label={trial.isTrial ? 'Trial Ends' : 'Renews On'}>
            {planEnd && formatDate(planEnd)}
            {trial.isTrial && !trial.isExpired && ` (${plural(trial.daysRemaining, 'day')} left)`}
          </DetailTile>
          <DetailTile icon={Users} tone="purple" label="Support Team">
            {plural(managerCount, 'Manager')} · {plural(usage.agents.used, 'Agent')}
          </DetailTile>
        </dl>
      </section>

      <div className="detail-grid">
        <DetailPanel icon={Store} title="Business Information">
          <dl className="detail-tiles">
            <DetailTile icon={User} tone="green" label="Owner">{tenant.ownerName}</DetailTile>
            <DetailTile icon={Mail} tone="sky" label="Login Email">
              {tenant.ownerEmail && (
                <a href={`mailto:${tenant.ownerEmail}`} className="text-primary">{tenant.ownerEmail}</a>
              )}
            </DetailTile>
            <DetailTile icon={AtSign} tone="purple" label="Business Email">
              {tenant.contactEmail && (
                <a href={`mailto:${tenant.contactEmail}`} className="text-primary">{tenant.contactEmail}</a>
              )}
            </DetailTile>
            <DetailTile icon={Globe} tone="indigo" label="Website">
              {/^https?:\/\//i.test(tenant.website || '') && (
                <a href={tenant.website} target="_blank" rel="noopener noreferrer" className="text-primary">
                  {tenant.website.replace(/^https?:\/\/(www\.)?/i, '').replace(/\/$/, '')}
                </a>
              )}
            </DetailTile>
            <DetailTile icon={Phone} tone="green" label="Phone Number">
              {tenant.phone && (
                <a href={`tel:${tenant.phone.replace(/[^\d+]/g, '')}`} className="text-primary">{tenant.phone}</a>
              )}
            </DetailTile>
            <DetailTile icon={MapPin} tone="rose" label="Location">{tenant.location}</DetailTile>
            <DetailTile icon={Clock} tone="indigo" label="Timezone & Currency">
              {tenant.timezone || 'Asia/Kolkata'} · {tenant.currency || 'INR'}
            </DetailTile>
            <DetailTile icon={ReceiptText} tone="amber" label="GSTIN">
              {tenant.gstin === 'PENDING' ? 'Pending' : tenant.gstin}
            </DetailTile>
          </dl>
        </DetailPanel>

        <DetailPanel icon={Gauge} title="Monthly Usage">
          <div className="stack-sm">
            <div className="row wrap gap-2">
              <Badge tone={usageStatus.tone} dot>{usageStatus.label}</Badge>
              <span className="text-small text-muted">{usageStatus.percentText} of the monthly limit used</span>
            </div>
            <UsageMeter icon={Ticket} tone="sky" {...usage.tickets} />
            <UsageMeter icon={MessageSquare} tone="green" {...usage.messages} />
          </div>
        </DetailPanel>

        <DetailPanel icon={Users} title="Team & Modules">
          <div className="stack-sm">
            <UsageMeter icon={Headphones} tone="purple" {...usage.agents} />
            <UsageMeter icon={Building2} tone="indigo" {...usage.departments} />
            <UsageMeter icon={ListOrdered} tone="amber" {...usage.queues} />
            <div className="text-small text-muted">{plural(modules.length, 'module')} enabled</div>
            <div className="row wrap gap-2">
              {modules.map((name) => <Badge key={name} tone="emerald">{name}</Badge>)}
            </div>
          </div>
        </DetailPanel>

        <DetailPanel icon={Receipt} title="Subscription Invoices">
          {invoices.length === 0 ? (
            <EmptyNote icon={Receipt}>No paid subscription invoices recorded yet.</EmptyNote>
          ) : (
            <div className="stack-sm">
              {invoices.map((inv) => (
                <div key={inv.id} className="detail-tile">
                  <DetailIcon icon={ReceiptText} />
                  <div className="detail-row">
                    <div className="can-shrink">
                      <div className="detail-row-title">{inv.id}</div>
                      <div className="text-small text-muted">
                        {[`${inv.plan} (${inv.cycle})`, inv.date && formatDate(inv.date)].filter(Boolean).join(' · ')}
                      </div>
                    </div>
                    <div className="row gap-3">
                      <strong className="text-strong">{formatINR(inv.amount)}</strong>
                      <Badge tone={inv.status === 'Paid' ? 'emerald' : 'amber'}>{inv.status}</Badge>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </DetailPanel>

        <DetailPanel icon={LifeBuoy} title="Support History">
          {supportTickets.length === 0 ? (
            <EmptyNote icon={LifeBuoy}>No platform support tickets raised by this organization.</EmptyNote>
          ) : (
            <div className="stack-sm">
              {supportTickets.map((tk) => (
                <div key={tk.id} className="detail-tile">
                  <div className="detail-row">
                    <div className="can-shrink">
                      <div className="detail-row-title">{tk.subject}</div>
                      <div className="text-small text-muted">{tk.id}</div>
                    </div>
                    <Badge>{tk.status}</Badge>
                  </div>
                </div>
              ))}
            </div>
          )}
        </DetailPanel>
      </div>
    </div>
  )
}
