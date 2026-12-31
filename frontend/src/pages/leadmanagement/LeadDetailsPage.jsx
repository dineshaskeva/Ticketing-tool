import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useDispatch, useSelector } from 'react-redux'
import {
  ArrowLeft,
  ArrowRightCircle,
  Briefcase,
  Building2,
  CalendarClock,
  ClipboardList,
  Contact,
  Edit3,
  Flag,
  Globe,
  LayoutDashboard,
  Mail,
  Megaphone,
  MessageCircle,
  MessagesSquare,
  Phone,
  Store,
  User,
  UserCheck,
  Users,
} from 'lucide-react'
import { Avatar, Badge, Button, DetailPanel, DetailTile, EmptyState } from '@/components/elements'
import { ConvertLeadModal } from '@/components/modals/leadmanagement/ConvertLeadModal'
import { EditLeadModal } from '@/components/modals/leadmanagement/EditLeadModal'
import { LEAD_PRIORITY_TONES, LEAD_STATUS_TONES } from '@/data/leads'
import { updateLead } from '@/redux/slices/platformSlice'
import { formatDate } from '@/utils/helpers/formatters'

const LEADS_PATH = '/superadmin/leads'

const CHANNEL_ICONS = {
  Email: Mail,
  WhatsApp: MessageCircle,
  'Website Live Chat': MessagesSquare,
  'Customer Portal': LayoutDashboard,
}

export default function LeadDetailsPage() {
  const { leadId } = useParams()
  const navigate = useNavigate()
  const dispatch = useDispatch()
  const lead = useSelector((s) => s.platform.leads.find((l) => l.id === leadId))
  const users = useSelector((s) => s.users.users)

  const [editTarget, setEditTarget] = useState(null)
  const [convertTarget, setConvertTarget] = useState(null)

  if (!lead) {
    return (
      <EmptyState
        title="Lead not found"
        description="It may have been deleted."
        action={<Button onClick={() => navigate(LEADS_PATH)}>Back to Leads</Button>}
      />
    )
  }

  const salesperson = users.find((u) => u.id === lead.assignedToId)
  const channels = lead.requiredChannels || []

  const handleEditSave = () => {
    dispatch(updateLead(editTarget.id, editTarget))
    setEditTarget(null)
  }

  return (
    <div className="stack-lg">
      <div className="row between gap-3 wrap">
        <div className="text-small text-muted">
          Super Admin <span className="text-pale dot-separator">/</span>{' '}
          <Link to={LEADS_PATH} className="text-muted">Leads Pipeline</Link>{' '}
          <span className="text-pale dot-separator">/</span>{' '}
          <span className="medium text-title">{lead.businessName}</span>
        </div>
        <Button
          variant="secondary"
          size="sm"
          leftIcon={<ArrowLeft className="icon-sm" />}
          onClick={() => navigate(LEADS_PATH)}
        >
          Back to Leads
        </Button>
      </div>

      {/* Who the lead is, what to do next, and the key facts */}
      <section className="detail-panel">
        <div className="detail-header">
          <div className="row gap-3 can-shrink">
            <Avatar name={lead.businessName} size="lg" />
            <div className="can-shrink">
              <div className="row wrap gap-2">
                <h1 className="detail-name">{lead.businessName}</h1>
                <Badge tone={LEAD_STATUS_TONES[lead.status]} dot>{lead.status}</Badge>
              </div>
              <p className="text-small text-muted mt-0-5">Added {formatDate(lead.createdAt)}</p>
            </div>
          </div>
          <div className="row wrap gap-2">
            <Button variant="secondary" leftIcon={<Edit3 className="icon-md" />} onClick={() => setEditTarget({ ...lead })}>
              Edit Lead
            </Button>
            {lead.convertedTenantId ? (
              <Button
                leftIcon={<Store className="icon-md" />}
                onClick={() => navigate(`/superadmin/companies?tenant=${lead.convertedTenantId}`)}
              >
                View Business Owner
              </Button>
            ) : (
              <Button leftIcon={<ArrowRightCircle className="icon-md" />} onClick={() => setConvertTarget(lead)}>
                Convert to Business Owner
              </Button>
            )}
          </div>
        </div>

        <dl className="detail-facts">
          <DetailTile icon={Flag} tone="rose" label="Priority">
            {lead.priority && <Badge tone={LEAD_PRIORITY_TONES[lead.priority]}>{lead.priority}</Badge>}
          </DetailTile>
          <DetailTile icon={CalendarClock} tone="amber" label="Follow-Up Date">{lead.followUpDate && formatDate(lead.followUpDate)}</DetailTile>
          <DetailTile icon={UserCheck} tone="sky" label="Salesperson">{salesperson?.name}</DetailTile>
          <DetailTile icon={Megaphone} tone="purple" label="Lead Source">{lead.leadSource}</DetailTile>
        </dl>
      </section>

      <div className="detail-grid">
        <DetailPanel icon={Contact} title="Contact Information">
          <dl className="detail-tiles">
            <DetailTile icon={User} tone="green" label="Contact Person">{lead.contactPerson}</DetailTile>
            <DetailTile icon={Briefcase} tone="purple" label="Designation">{lead.designation}</DetailTile>
            <DetailTile icon={Mail} tone="sky" label="Email">
              {lead.email && <a href={`mailto:${lead.email}`} className="text-primary">{lead.email}</a>}
            </DetailTile>
            <DetailTile icon={Phone} tone="green" label="Phone Number">
              {lead.phone && (
                <a href={`tel:${lead.phone.replace(/[^\d+]/g, '')}`} className="text-primary">{lead.phone}</a>
              )}
            </DetailTile>
            <DetailTile icon={Globe} tone="indigo" label="Company Website">
              {/^https?:\/\//i.test(lead.website || '') && (
                <a href={lead.website} target="_blank" rel="noopener noreferrer" className="text-primary">
                  {lead.website.replace(/^https?:\/\/(www\.)?/i, '').replace(/\/$/, '')}
                </a>
              )}
            </DetailTile>
            <DetailTile icon={Building2} tone="amber" label="Industry Type">{lead.industry}</DetailTile>
          </dl>
        </DetailPanel>

        <DetailPanel icon={ClipboardList} title="Business Requirements">
          <dl className="leads-requirements">
            <DetailTile icon={Users} tone="sky" label="Expected Users">{lead.expectedUsers}</DetailTile>
            <div>
              <dt className="text-small text-muted">Channels</dt>
              <dd className="leads-channels">
                {channels.map((channel) => {
                  const Icon = CHANNEL_ICONS[channel] || MessageCircle
                  return (
                    <span key={channel} className="leads-channel">
                      <Icon className="icon-sm-fixed" aria-hidden="true" /> {channel}
                    </span>
                  )
                })}
                {channels.length === 0 && <span className="detail-empty">Not provided</span>}
              </dd>
            </div>
            <div className="leads-remarks-block">
              <dt className="text-small text-muted">Remarks</dt>
              <dd className="leads-remarks leads-remarks-box">
                {lead.remarks || <span className="detail-empty">No remarks added.</span>}
              </dd>
            </div>
          </dl>
        </DetailPanel>
      </div>

      <EditLeadModal editTarget={editTarget} setEditTarget={setEditTarget} handleEditSave={handleEditSave} />
      <ConvertLeadModal lead={convertTarget} onClose={() => setConvertTarget(null)} />
    </div>
  )
}
