import { useMemo, useState } from 'react'
import { CheckCircle2, Eye, FileText, MoreVertical, Search, ShieldCheck, XCircle } from 'lucide-react'
import { ProformaBuilderPage, loadCompanyProformaSettings } from '@/components/tabs/ProformaInvoiceStudio'
import { Badge, Button, ConfirmDialog, Dropdown, Modal, Textarea } from '@/components/elements'
import { useDispatch, useSelector } from 'react-redux'
import {
  approveSubscriptionRequest,
  generateAndSendPlanInvoice,
  rejectSubscriptionRequest,
} from '@/redux/slices/platformSlice'
import { formatDate, formatINR } from '@/utils/helpers/formatters'

const PAGE_SIZE = 6

export default function SubscriptionApprovalsPage() {
  const dispatch = useDispatch()
  const subscriptionRequests = useSelector((s) => s.platform.subscriptionRequests)
  const tenants = useSelector((s) => s.platform.tenants)

  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [page, setPage] = useState(1)

  const [viewReq, setViewReq] = useState(null)
  const [proofReq, setProofReq] = useState(null)
  const [proformaTarget, setProformaTarget] = useState(null)
  const [approveTarget, setApproveTarget] = useState(null)
  const [rejectTarget, setRejectTarget] = useState(null)
  const [rejectReason, setRejectReason] = useState('')
  const [rejectError, setRejectError] = useState('')

  const rows = useMemo(() => {
    const q = search.trim().toLowerCase()
    return (subscriptionRequests || [])
      .map((req) => {
        const tenant = tenants.find((t) => t.id === req.tenantId)
        return { req, tenant }
      })
      .filter(({ req, tenant }) => {
        if (statusFilter !== 'all' && req.status !== statusFilter) return false
        if (!q) return true
        return (
          (tenant?.name || '').toLowerCase().includes(q) ||
          (tenant?.ownerName || '').toLowerCase().includes(q) ||
          req.requestedPlanName.toLowerCase().includes(q)
        )
      })
  }, [subscriptionRequests, tenants, search, statusFilter])

  const totalPages = Math.max(1, Math.ceil(rows.length / PAGE_SIZE))
  const safePage = Math.min(page, totalPages)
  const paged = rows.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE)

  const openProformaModal = (req, tenant) => {
    setProformaTarget({ req, tenant })
  }

  const handleRejectSubmit = (e) => {
    e.preventDefault()
    if (!rejectTarget) return
    const res = dispatch(rejectSubscriptionRequest(rejectTarget.id, rejectReason))
    if (!res.ok) {
      setRejectError(res.error)
      return
    }
    setRejectTarget(null)
    setRejectReason('')
    setRejectError('')
  }

  if (proformaTarget) {
    const { req, tenant } = proformaTarget
    const companySettings = loadCompanyProformaSettings()
    return (
      <ProformaBuilderPage
        companySettings={companySettings}
        tenants={tenants}
        initialProforma={{
          id: `pi-${req.id}`,
          proformaNumber: `ASK/PI/${new Date().getFullYear()}/${String(Date.now()).slice(-3)}`,
          date: new Date().toISOString().slice(0, 10),
          heading: req.requestType || 'SUBSCRIPTION',
          projectTenantId: tenant?.id || '',
          customerName: tenant?.name || req.tenantId,
          billingAddress: tenant?.location || tenant?.ownerEmail || '',
          items: [
            {
              description: `${req.requestedPlanName} (${req.cycle})`,
              amount: Number(req.amount || 0),
            },
          ],
          discount: 0,
          taxName: 'GST',
          taxPercent: 18,
          note: req.notes || '',
          status: 'Draft',
          companyOverride: { ...companySettings },
        }}
        onBack={() => setProformaTarget(null)}
        onSendProforma={(sentDoc) => {
          dispatch(generateAndSendPlanInvoice(req.id, {
            invoiceNumber: sentDoc.proformaNumber,
            amount: Number(sentDoc.taxable ?? sentDoc.subtotal ?? req.amount ?? 0),
            taxRate: Number(sentDoc.taxPercent ?? 18),
            dueDate: new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10),
            notes: sentDoc.note || '',
          }))
          setProformaTarget(null)
        }}
      />
    )
  }

  return (
    <div className="stack-lg">
      <div>
        <div className="text-small text-muted mb-1">
          Super Admin <span className="text-pale dot-separator">/</span> Billing &amp; Subscriptions{' '}
          <span className="text-pale dot-separator">/</span>{' '}
          <span className="medium text-title">Subscription Approvals</span>
        </div>
        <h1 className="page-title">
          Subscription Approvals
        </h1>
        <p className="text-body text-muted mt-0-5">
          Review trial conversions, plan upgrades, renewals, and plan change requests
        </p>
      </div>

      {/* Table Card with Inline Search & Filter Toolbar */}
      <div className="table-card">
        <div className="row border-bottom gap-3 p-4 wrap">
          <div className="relative-full-width subscription-approvals-block">
            <Search className="icon-md text-faint pointer-events-none absolute-left-3 top-2-5" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value)
                setPage(1)
              }}
              placeholder="Search business, owner, or requested plan..."
              className="input input-sm full-width-pl-9"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value)
              setPage(1)
            }}
            className="input input-sm"
          >
            <option value="all">All Statuses</option>
            <option value="pending">Pending Invoice</option>
            <option value="invoice_sent">Invoice Sent</option>
            <option value="proof_submitted">Proof Submitted</option>
            <option value="approved">Approved</option>
            <option value="rejected">Rejected</option>
          </select>
        </div>

        <div className="table-scroll">
          <table className="data-table">
            <thead>
              <tr className="text-small-semibold-body-2 askeva-table-head">
                <th className="data-cell">Business &amp; Owner</th>
                <th className="data-cell">Request Type</th>
                <th className="data-cell">Current &rarr; Requested Plan</th>
                <th className="data-cell">Request Date</th>
                <th className="data-cell">Payment Status</th>
                <th className="data-cell">Approval Status</th>
                <th className="text-right data-cell">Actions</th>
              </tr>
            </thead>
            <tbody className="divided-list text-small">
              {paged.length === 0 ? (
                <tr>
                  <td colSpan={7} className="text-center-muted pt-10-pb-10">
                    No subscription requests found.
                  </td>
                </tr>
              ) : (
                paged.map(({ req, tenant }) => (
                  <tr key={req.id} className="hover-bg-surface-muted-70 smooth">
                    <td className="data-cell">
                      <div className="card-title-soft">{tenant?.name || req.tenantId}</div>
                      <div className="text-muted">{tenant?.ownerName || '—'}</div>
                    </td>
                    <td className="medium data-cell text-title">
                      {req.requestType || 'Plan Change'}
                    </td>
                    <td className="data-cell">
                      <div className="text-muted">{req.currentPlanName || tenant?.plan} &rarr;</div>
                      <div className="text-semibold text-success-700">
                        {req.requestedPlanName} ({req.cycle} · {formatINR(req.amount)})
                      </div>
                    </td>
                    <td className="nowrap data-cell-secondary">
                      {formatDate(req.submittedAt)}
                    </td>
                    <td className="nowrap data-cell">
                      <Badge tone={req.paymentStatus === 'Verified' ? 'emerald' : 'amber'}>
                        {req.paymentStatus || 'Pending'}
                      </Badge>
                    </td>
                    <td className="nowrap data-cell">
                      <Badge
                        tone={
                          req.status === 'approved'
                            ? 'emerald'
                            : req.status === 'rejected'
                            ? 'rose'
                            : req.status === 'proof_submitted'
                            ? 'sky'
                            : 'amber'
                        }
                      >
                        {req.status === 'pending'
                          ? 'Pending Invoice'
                          : req.status === 'invoice_sent'
                          ? 'Invoice Sent'
                          : req.status === 'proof_submitted'
                          ? 'Proof Submitted'
                          : req.status}
                      </Badge>
                      {req.invoiceId && (
                        <div className="text-11px text-muted mt-0-5 code-text">
                          {req.invoiceId}
                        </div>
                      )}
                    </td>
                    <td className="text-right nowrap data-cell">
                      <Dropdown
                        trigger={
                          <button
                            type="button"
                            className="p-1-5-rounded-2 text-muted clickable hover-bg-surface-subtle hover-strong"
                          >
                            <MoreVertical className="icon-md" />
                          </button>
                        }
                        items={[
                          {
                            label: 'View Request',
                            icon: <Eye className="icon-md" />,
                            onClick: () => setViewReq({ req, tenant }),
                          },
                          (req.proofImageUrl || req.transactionRef) && {
                            label: 'View Proof',
                            icon: <ShieldCheck className="icon-md" />,
                            onClick: () => setProofReq({ req, tenant }),
                          },
                          req.status === 'pending' && {
                            label: 'Generate & Send Invoice',
                            icon: <FileText className="icon-md" />,
                            onClick: () => openProformaModal(req, tenant),
                          },
                          ['proof_submitted', 'invoice_sent'].includes(req.status) && {
                            label:
                              req.requestType === 'Integration Add-on'
                                ? 'Approve & Activate Integration'
                                : 'Approve & Activate Plan',
                            icon: <CheckCircle2 className="icon-md" />,
                            onClick: () => setApproveTarget(req),
                          },
                          !['approved', 'rejected'].includes(req.status) && {
                            label: 'Reject Request',
                            icon: <XCircle className="icon-md" />,
                            danger: true,
                            onClick: () => {
                              setRejectError('')
                              setRejectReason('')
                              setRejectTarget(req)
                            },
                          },
                        ].filter(Boolean)}
                      />
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="row text-small text-muted between p-3x5 table-footer">
          <span>Showing {paged.length} of {rows.length} request(s)</span>
          <div className="row gap-2">
            <Button variant="secondary" size="sm" disabled={safePage <= 1} onClick={() => setPage((p) => p - 1)}>
              Previous
            </Button>
            <span className="medium text-body-2">Page {safePage} of {totalPages}</span>
            <Button variant="secondary" size="sm" disabled={safePage >= totalPages} onClick={() => setPage((p) => p + 1)}>
              Next
            </Button>
          </div>
        </div>
      </div>

      {/* View Request Modal */}
      <Modal
        open={Boolean(viewReq)}
        onClose={() => setViewReq(null)}
        title="Subscription Request Details"
        size="md"
      >
        {viewReq && (
          <div className="stack-md text-small">
            <div className="grid-1 rounded-3-border gap-3 p-4 bg-surface-muted-70 subscription-approvals-transaction-ref-panel">
              <div>
                <div className="text-tiny-faint medium">Business</div>
                <div className="mt-0-5 text-semibold text-strong-2">{viewReq.tenant?.name || '—'}</div>
              </div>
              <div>
                <div className="text-tiny-faint medium">Request Type</div>
                <div className="mt-0-5 text-semibold text-strong-2">{viewReq.req.requestType}</div>
              </div>
              <div>
                <div className="text-tiny-faint medium">Requested Plan</div>
                <div className="mt-0-5 text-semibold text-strong-2">
                  {viewReq.req.requestedPlanName} ({viewReq.req.cycle})
                </div>
              </div>
              <div>
                <div className="text-tiny-faint medium">Amount</div>
                <div className="mt-0-5 text-semibold text-strong-2">{formatINR(viewReq.req.amount)}</div>
              </div>
              <div>
                <div className="text-tiny-faint medium">Invoice #</div>
                <div className="mt-0-5 text-semibold mono-strong">
                  {viewReq.req.invoiceId || 'Not generated yet'}
                </div>
              </div>
              <div>
                <div className="text-tiny-faint medium">Status</div>
                <div className="mt-0-5">
                  <Badge
                    tone={
                      viewReq.req.status === 'approved'
                        ? 'emerald'
                        : viewReq.req.status === 'rejected'
                        ? 'rose'
                        : viewReq.req.status === 'proof_submitted'
                        ? 'sky'
                        : 'amber'
                    }
                  >
                    {viewReq.req.status}
                  </Badge>
                </div>
              </div>
              {viewReq.req.transactionRef && (
                <div className="subscription-approvals-transaction-utr-ref-block">
                  <div className="text-tiny-faint medium">Transaction / UTR Ref</div>
                  <div className="mt-0-5 text-semibold mono-strong">{viewReq.req.transactionRef}</div>
                </div>
              )}
            </div>
            {viewReq.req.proofImageUrl && (
              <div className="field-stack rounded-3-border p-3">
                <span className="text-tiny-faint block medium">
                  Payment Proof ({viewReq.req.proofName || 'receipt'})
                </span>
                <img
                  src={viewReq.req.proofImageUrl}
                  alt="Payment proof"
                  className="rounded-2-border fit-contain subscription-approvals-image"
                />
              </div>
            )}
            {viewReq.req.rejectionReason && (
              <div className="bg-danger-50 text-danger-700 rounded-3 p-3-border-danger-200">
                <span className="text-semibold">Rejection Reason:</span> {viewReq.req.rejectionReason}
              </div>
            )}
            <div className="rounded-3-border p-3">
              <div className="text-tiny-faint medium">Notes</div>
              <p className="leading-1-625 mt-1-body">{viewReq.req.notes || '—'}</p>
            </div>
          </div>
        )}
      </Modal>

      {/* View Payment Proof Modal */}
      <Modal
        open={Boolean(proofReq)}
        onClose={() => setProofReq(null)}
        title="Payment Proof Verification"
        description="Inspect the uploaded payment proof and activate the subscription or integration."
      >
        {proofReq && (
          <div className="stack-md text-small">
            <div className="field-stack rounded-3-border p-3-5 bg-surface-muted">
              <div className="between flex">
                <span className="text-muted">Business:</span>
                <strong className="text-strong">{proofReq.tenant?.name}</strong>
              </div>
              <div className="between flex">
                <span className="text-muted">Requested:</span>
                <strong className="text-strong">
                  {proofReq.req.requestedPlanName} ({proofReq.req.cycle})
                </strong>
              </div>
              <div className="between flex">
                <span className="text-muted">Invoice #:</span>
                <strong className="mono-strong">{proofReq.req.invoiceId || '—'}</strong>
              </div>
              <div className="between flex">
                <span className="text-muted">Transaction / UTR Ref:</span>
                <strong className="mono-strong">{proofReq.req.transactionRef || '—'}</strong>
              </div>
              <div className="between flex">
                <span className="text-muted">Amount:</span>
                <strong className="text-28a735">{formatINR(proofReq.req.amount)}</strong>
              </div>
            </div>
            {proofReq.req.proofImageUrl ? (
              <div className="rounded-3-border p-3-bg-surface text-center">
                <img
                  src={proofReq.req.proofImageUrl}
                  alt="Uploaded payment proof"
                  className="rounded-2 push-right-mr-auto fit-contain subscription-approvals-image-2"
                />
                <div className="text-11px text-muted mt-1-5">{proofReq.req.proofName}</div>
              </div>
            ) : (
              <div className="text-center-muted border-border p-6 rounded-3 outlined subscription-approvals-image-attached-panel">
                No image attached ({proofReq.req.proofName || 'reference only'})
              </div>
            )}
            <div className="justify-end flex-gap-2 pt-2-border-top-light">
              <Button variant="secondary" type="button" onClick={() => setProofReq(null)}>
                Close
              </Button>
              {['proof_submitted', 'invoice_sent'].includes(proofReq.req.status) && (
                <Button
                  type="button"
                  onClick={() => {
                    dispatch(approveSubscriptionRequest(proofReq.req.id))
                    setProofReq(null)
                  }}
                >
                  {proofReq.req.requestType === 'Integration Add-on'
                    ? 'Approve & Activate Integration'
                    : 'Approve & Activate Plan'}
                </Button>
              )}
            </div>
          </div>
        )}
      </Modal>

      {/* Approve Confirmation */}
      <ConfirmDialog
        open={Boolean(approveTarget)}
        onClose={() => setApproveTarget(null)}
        onConfirm={() => {
          if (approveTarget) dispatch(approveSubscriptionRequest(approveTarget.id))
          setApproveTarget(null)
        }}
        title="Approve Subscription Request?"
        description={`This will activate the ${approveTarget?.requestedPlanName} plan and notify the Business Owner.`}
        confirmLabel="Approve"
        variant="primary"
      />

      {/* Reject with Mandatory Reason */}
      <Modal
        open={Boolean(rejectTarget)}
        onClose={() => setRejectTarget(null)}
        title="Reject Subscription Request"
      >
        <form onSubmit={handleRejectSubmit} className="stack-md">
          {rejectError && (
            <div className="text-small p-2-5 bg-danger-50 text-danger-700 rounded-2">{rejectError}</div>
          )}
          <Textarea
            label="Mandatory Rejection Reason"
            value={rejectReason}
            onChange={(e) => setRejectReason(e.target.value)}
            placeholder="Explain why this subscription request is rejected..."
            rows={3}
            required
          />
          <div className="justify-end flex-gap-2">
            <Button variant="secondary" type="button" onClick={() => setRejectTarget(null)}>
              Cancel
            </Button>
            <Button variant="danger" type="submit">
              Reject Request
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
