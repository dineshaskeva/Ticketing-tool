import { useState } from 'react'
import { useDispatch } from 'react-redux'
import { useNavigate } from 'react-router-dom'
import { CheckCircle2, Clock, Eye, Plus, Wrench, XCircle } from 'lucide-react'
import { Button, ConfirmDialog, RowActions, StatCard } from '@/components/elements'
import { IntegrationRequestDetailsModal } from '@/components/modals/settings/IntegrationRequestDetailsModal'
import { RejectReasonModal } from '@/components/modals/subscriptionmanagement/RejectReasonModal'
import { IntegrationRequestTable } from '@/components/tabs/IntegrationRequestTable'
import { useIntegrationRequests } from '@/hooks/useIntegrationRequests'
import { resolveIntegrationRequest } from '@/redux/slices/platformSlice'

const isPending = (request) => request?.state === 'pending'

export default function IntegrationApprovalsPage() {
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const requests = useIntegrationRequests()
  const [viewedId, setViewedId] = useState(null)
  const [selectedIds, setSelectedIds] = useState([])
  const [approveTargets, setApproveTargets] = useState([])
  const [rejectTarget, setRejectTarget] = useState(null)
  const viewed = requests.find((r) => r.id === viewedId)

  const addToCatalogue = (request) =>
    navigate(`/superadmin/integrations/business?add=${encodeURIComponent(request.integration)}`)
  const startApprove = (list) => {
    setViewedId(null)
    setApproveTargets(list)
  }
  const startReject = (request) => {
    setViewedId(null)
    setRejectTarget(request)
  }

  const count = (match) => requests.filter(match).length
  const stats = [
    { title: 'Pending Approval', value: count(isPending), icon: <Clock className="icon-lg" />, tone: 'amber', subtitle: 'Waiting for your decision' },
    { title: 'To Set Up', value: count((r) => r.needsSetup), icon: <Wrench className="icon-lg" />, tone: 'sky', subtitle: 'Approved, not added yet' },
    { title: 'Approved', value: count((r) => r.state === 'approved'), icon: <CheckCircle2 className="icon-lg" />, tone: 'emerald', subtitle: 'All approved requests' },
    { title: 'Rejected', value: count((r) => r.state === 'rejected'), icon: <XCircle className="icon-lg" />, tone: 'rose', subtitle: 'Closed with a reason' },
  ]
  const [first] = approveTargets

  return (
    <div className="stack-lg">
      <div>
        <h1 className="page-title">Integration Approvals</h1>
        <p className="text-body text-muted mt-0-5">Approve or reject the integrations that business owners ask for.</p>
      </div>

      <div className="grid-1 gap-4 stat-grid">
        {stats.map((stat, index) => <StatCard key={stat.title} {...stat} index={index} />)}
      </div>

      <IntegrationRequestTable
        showBusiness
        rows={requests}
        searchKeys={['business', 'owner', 'integration']}
        searchPlaceholder="Search business, owner or integration"
        emptyText="No integration requests found."
        selection={{
          ids: selectedIds,
          onChange: setSelectedIds,
          canSelect: isPending,
          actions: (
            <Button size="sm" leftIcon={<CheckCircle2 className="icon-sm" />} onClick={() => startApprove(requests.filter((r) => selectedIds.includes(r.id)))}>
              Approve Selected
            </Button>
          ),
        }}
        renderActions={(row) => (
          <>
            {row.needsSetup && (
              <Button size="sm" leftIcon={<Plus className="icon-sm" />} onClick={() => addToCatalogue(row)}>Add Integration</Button>
            )}
            <RowActions
              name={`${row.business} ${row.integration}`}
              actions={[
                { label: 'View Request', icon: Eye, tone: 'sky', onClick: () => setViewedId(row.id) },
                isPending(row) && { label: 'Approve', icon: CheckCircle2, onClick: () => startApprove([row]) },
                isPending(row) && { label: 'Reject', icon: XCircle, tone: 'rose', onClick: () => startReject(row) },
              ]}
            />
          </>
        )}
      />

      <IntegrationRequestDetailsModal
        request={viewed}
        showBusiness
        onClose={() => setViewedId(null)}
        actions={
          isPending(viewed) ? (
            <>
              <Button variant="danger-outline" leftIcon={<XCircle className="icon-md" />} onClick={() => startReject(viewed)}>Reject</Button>
              <Button leftIcon={<CheckCircle2 className="icon-md" />} onClick={() => startApprove([viewed])}>Approve</Button>
            </>
          ) : (
            viewed?.needsSetup && <Button leftIcon={<Plus className="icon-md" />} onClick={() => addToCatalogue(viewed)}>Add Integration</Button>
          )
        }
      />

      <ConfirmDialog
        open={approveTargets.length > 0}
        onClose={() => setApproveTargets([])}
        onConfirm={() => {
          approveTargets.forEach((request) => dispatch(resolveIntegrationRequest(request.id, 'approved')))
          setApproveTargets([])
          setSelectedIds([])
        }}
        title={approveTargets.length > 1 ? `Approve ${approveTargets.length} requests?` : 'Approve this request?'}
        description={
          approveTargets.length > 1
            ? 'Each business owner is notified and can connect the integration.'
            : first?.isCustom && !first.exists
            ? `${first.business} asked for ${first.integration}. After approving, add it to Business Integrations so they can connect it.`
            : `${first?.business} can connect ${first?.integration} right away.`
        }
        confirmLabel="Approve"
        variant="primary"
      />

      <RejectReasonModal
        open={Boolean(rejectTarget)}
        title="Reject Integration Request"
        confirmLabel="Reject Request"
        placeholder="Explain why this request is rejected"
        onReject={(reason) => dispatch(resolveIntegrationRequest(rejectTarget.id, 'rejected', reason))}
        onClose={() => setRejectTarget(null)}
      />
    </div>
  )
}
