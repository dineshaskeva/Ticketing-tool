import { useMemo, useState } from 'react'
import { CheckCircle2, Eye, FileText, MoreVertical, Search, ShieldCheck, XCircle } from 'lucide-react'
import { ProformaBuilderPage, loadCompanyProformaSettings } from '@/components/superadmin/ProformaInvoiceStudio'
import { Badge, Button, ConfirmDialog, Dropdown, Modal, Textarea } from '@/components/ui'
import { usePlatformStore } from '@/store/platformStore'
import { formatDate, formatINR } from '@/utils/helpers/formatters'

const PAGE_SIZE = 6

export default function SubscriptionApprovalsPage() {
  const subscriptionRequests = usePlatformStore((s) => s.subscriptionRequests)
  const tenants = usePlatformStore((s) => s.tenants)
  const generateAndSendPlanInvoice = usePlatformStore((s) => s.generateAndSendPlanInvoice)
  const approveSubscriptionRequest = usePlatformStore((s) => s.approveSubscriptionRequest)
  const rejectSubscriptionRequest = usePlatformStore((s) => s.rejectSubscriptionRequest)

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
    const res = rejectSubscriptionRequest(rejectTarget.id, rejectReason)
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
          generateAndSendPlanInvoice(req.id, {
            invoiceNumber: sentDoc.proformaNumber,
            amount: Number(sentDoc.taxable ?? sentDoc.subtotal ?? req.amount ?? 0),
            taxRate: Number(sentDoc.taxPercent ?? 18),
            dueDate: new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10),
            notes: sentDoc.note || '',
          })
          setProformaTarget(null)
        }}
      />
    )
  }

  return (
    <div className="space-y-5">
      <div>
        <div className="text-xs text-slate-500 mb-1">
          Super Admin <span className="mx-1.5 text-slate-300">/</span> Billing &amp; Subscriptions{' '}
          <span className="mx-1.5 text-slate-300">/</span>{' '}
          <span className="text-slate-800 font-medium">Subscription Approvals</span>
        </div>
        <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
          Subscription Approvals
        </h1>
        <p className="text-sm text-slate-500 mt-0.5">
          Review trial conversions, plan upgrades, renewals, and plan change requests
        </p>
      </div>

      {/* Table Card with Inline Search & Filter Toolbar */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
        <div className="p-4 border-b border-slate-200 flex flex-wrap items-center gap-3">
          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value)
                setPage(1)
              }}
              placeholder="Search business, owner, or requested plan..."
              className="w-full h-9 pl-9 pr-3 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-brand-500"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value)
              setPage(1)
            }}
            className="h-9 px-3 rounded-xl border border-slate-200 text-xs bg-white"
          >
            <option value="all">All Statuses</option>
            <option value="pending">Pending Invoice</option>
            <option value="invoice_sent">Invoice Sent</option>
            <option value="proof_submitted">Proof Submitted</option>
            <option value="approved">Approved</option>
            <option value="rejected">Rejected</option>
          </select>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="askeva-table-head text-xs font-semibold text-slate-700 border-b border-slate-200">
                <th className="py-3.5 px-4">Business &amp; Owner</th>
                <th className="py-3.5 px-4">Request Type</th>
                <th className="py-3.5 px-4">Current &rarr; Requested Plan</th>
                <th className="py-3.5 px-4">Request Date</th>
                <th className="py-3.5 px-4">Payment Status</th>
                <th className="py-3.5 px-4">Approval Status</th>
                <th className="py-3.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {paged.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-slate-500">
                    No subscription requests found.
                  </td>
                </tr>
              ) : (
                paged.map(({ req, tenant }) => (
                  <tr key={req.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3.5 px-4">
                      <div className="font-semibold text-slate-900 text-sm">{tenant?.name || req.tenantId}</div>
                      <div className="text-slate-500">{tenant?.ownerName || '—'}</div>
                    </td>
                    <td className="py-3.5 px-4 font-medium text-slate-800">
                      {req.requestType || 'Plan Change'}
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="text-slate-500">{req.currentPlanName || tenant?.plan} &rarr;</div>
                      <div className="font-semibold text-emerald-700">
                        {req.requestedPlanName} ({req.cycle} · {formatINR(req.amount)})
                      </div>
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap text-slate-600">
                      {formatDate(req.submittedAt)}
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <Badge tone={req.paymentStatus === 'Verified' ? 'emerald' : 'amber'}>
                        {req.paymentStatus || 'Pending'}
                      </Badge>
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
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
                        <div className="text-[11px] font-mono text-slate-500 mt-0.5">
                          {req.invoiceId}
                        </div>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      <Dropdown
                        trigger={
                          <button
                            type="button"
                            className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500 hover:text-slate-900 cursor-pointer"
                          >
                            <MoreVertical className="w-4 h-4" />
                          </button>
                        }
                        items={[
                          {
                            label: 'View Request',
                            icon: <Eye className="w-4 h-4" />,
                            onClick: () => setViewReq({ req, tenant }),
                          },
                          (req.proofImageUrl || req.transactionRef) && {
                            label: 'View Proof',
                            icon: <ShieldCheck className="w-4 h-4" />,
                            onClick: () => setProofReq({ req, tenant }),
                          },
                          req.status === 'pending' && {
                            label: 'Generate & Send Invoice',
                            icon: <FileText className="w-4 h-4" />,
                            onClick: () => openProformaModal(req, tenant),
                          },
                          ['proof_submitted', 'invoice_sent'].includes(req.status) && {
                            label:
                              req.requestType === 'Integration Add-on'
                                ? 'Approve & Activate Integration'
                                : 'Approve & Activate Plan',
                            icon: <CheckCircle2 className="w-4 h-4" />,
                            onClick: () => setApproveTarget(req),
                          },
                          !['approved', 'rejected'].includes(req.status) && {
                            label: 'Reject Request',
                            icon: <XCircle className="w-4 h-4" />,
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

        <div className="px-5 py-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
          <span>Showing {paged.length} of {rows.length} request(s)</span>
          <div className="flex items-center gap-2">
            <Button variant="secondary" size="sm" disabled={safePage <= 1} onClick={() => setPage((p) => p - 1)}>
              Previous
            </Button>
            <span className="font-medium text-slate-700">Page {safePage} of {totalPages}</span>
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
          <div className="space-y-4 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-4">
              <div>
                <div className="text-[11px] font-medium text-slate-400">Business</div>
                <div className="font-semibold text-slate-900 mt-0.5">{viewReq.tenant?.name || '—'}</div>
              </div>
              <div>
                <div className="text-[11px] font-medium text-slate-400">Request Type</div>
                <div className="font-semibold text-slate-900 mt-0.5">{viewReq.req.requestType}</div>
              </div>
              <div>
                <div className="text-[11px] font-medium text-slate-400">Requested Plan</div>
                <div className="font-semibold text-slate-900 mt-0.5">
                  {viewReq.req.requestedPlanName} ({viewReq.req.cycle})
                </div>
              </div>
              <div>
                <div className="text-[11px] font-medium text-slate-400">Amount</div>
                <div className="font-semibold text-slate-900 mt-0.5">{formatINR(viewReq.req.amount)}</div>
              </div>
              <div>
                <div className="text-[11px] font-medium text-slate-400">Invoice #</div>
                <div className="font-mono font-semibold text-slate-900 mt-0.5">
                  {viewReq.req.invoiceId || 'Not generated yet'}
                </div>
              </div>
              <div>
                <div className="text-[11px] font-medium text-slate-400">Status</div>
                <div className="mt-0.5">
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
                <div className="sm:col-span-2">
                  <div className="text-[11px] font-medium text-slate-400">Transaction / UTR Ref</div>
                  <div className="font-mono font-semibold text-slate-900 mt-0.5">{viewReq.req.transactionRef}</div>
                </div>
              )}
            </div>
            {viewReq.req.proofImageUrl && (
              <div className="rounded-xl border border-slate-200 p-3 space-y-1.5">
                <span className="text-[11px] font-medium text-slate-400 block">
                  Payment Proof ({viewReq.req.proofName || 'receipt'})
                </span>
                <img
                  src={viewReq.req.proofImageUrl}
                  alt="Payment proof"
                  className="max-h-44 rounded-lg border border-slate-200 object-contain"
                />
              </div>
            )}
            {viewReq.req.rejectionReason && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700">
                <span className="font-semibold">Rejection Reason:</span> {viewReq.req.rejectionReason}
              </div>
            )}
            <div className="rounded-xl border border-slate-200 p-3">
              <div className="text-[11px] font-medium text-slate-400">Notes</div>
              <p className="mt-1 text-slate-700 leading-relaxed">{viewReq.req.notes || '—'}</p>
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
          <div className="space-y-4 text-xs">
            <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5 space-y-1.5">
              <div className="flex justify-between">
                <span className="text-slate-500">Business:</span>
                <strong className="text-slate-900">{proofReq.tenant?.name}</strong>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Requested:</span>
                <strong className="text-slate-900">
                  {proofReq.req.requestedPlanName} ({proofReq.req.cycle})
                </strong>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Invoice #:</span>
                <strong className="font-mono text-slate-900">{proofReq.req.invoiceId || '—'}</strong>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Transaction / UTR Ref:</span>
                <strong className="font-mono text-slate-900">{proofReq.req.transactionRef || '—'}</strong>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Amount:</span>
                <strong className="text-[#28a735]">{formatINR(proofReq.req.amount)}</strong>
              </div>
            </div>
            {proofReq.req.proofImageUrl ? (
              <div className="rounded-xl border border-slate-200 p-3 bg-white text-center">
                <img
                  src={proofReq.req.proofImageUrl}
                  alt="Uploaded payment proof"
                  className="max-h-64 mx-auto rounded-lg object-contain"
                />
                <div className="text-[11px] text-slate-500 mt-1.5">{proofReq.req.proofName}</div>
              </div>
            ) : (
              <div className="p-6 text-center rounded-xl border border-dashed border-slate-200 text-slate-500">
                No image attached ({proofReq.req.proofName || 'reference only'})
              </div>
            )}
            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
              <Button variant="secondary" type="button" onClick={() => setProofReq(null)}>
                Close
              </Button>
              {['proof_submitted', 'invoice_sent'].includes(proofReq.req.status) && (
                <Button
                  type="button"
                  onClick={() => {
                    approveSubscriptionRequest(proofReq.req.id)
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
          if (approveTarget) approveSubscriptionRequest(approveTarget.id)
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
        <form onSubmit={handleRejectSubmit} className="space-y-4">
          {rejectError && (
            <div className="p-2.5 rounded-lg bg-rose-50 text-xs text-rose-700">{rejectError}</div>
          )}
          <Textarea
            label="Mandatory Rejection Reason"
            value={rejectReason}
            onChange={(e) => setRejectReason(e.target.value)}
            placeholder="Explain why this subscription request is rejected..."
            rows={3}
            required
          />
          <div className="flex justify-end gap-2">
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
