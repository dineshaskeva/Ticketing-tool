const ADD_ON = 'Integration Add-on'
const DAY = 86400000

/**
 * What both logins see for each stored request status. `status` is the decision, `stage` what happens next,
 * `step` the step it is on in the request progress (4 when all are done).
 */
const REQUEST_STATUS = {
  pending: { status: 'Pending Approval', tone: 'amber', stage: 'Waiting for ASKEVA approval', step: 1 },
  accepted: { status: 'Approved', tone: 'emerald', stage: 'Approved, invoice comes next', step: 2 },
  invoice_ready: { status: 'Approved', tone: 'emerald', stage: 'Invoice being prepared', step: 2 },
  invoice_sent: { status: 'Approved', tone: 'emerald', stage: 'Invoice sent, waiting for payment', step: 3 },
  proof_submitted: { status: 'Approved', tone: 'emerald', stage: 'Payment sent, being checked', step: 3 },
  approved: { status: 'Approved', tone: 'emerald', stage: 'Paid and activated', step: 4 },
  rejected: { status: 'Rejected', tone: 'rose', stage: 'Closed', step: 1 },
}

const isPaid = (invoice) => String(invoice.status).toLowerCase() === 'paid'
const byNewest = (a, b) => new Date(b.date) - new Date(a.date)

function getInvoiceStatus(invoice, request, payment) {
  if (isPaid(invoice)) return { status: 'Paid', tone: 'emerald', canPay: false }
  if (request?.status === 'rejected') return { status: 'Cancelled', tone: 'slate', canPay: false }
  if (invoice.status === 'Awaiting Payment') {
    // The due date itself is still on time
    const isOverdue = invoice.dueDate && new Date(invoice.dueDate).getTime() + DAY < Date.now()
    return isOverdue
      ? { status: 'Overdue', tone: 'rose', canPay: true }
      : { status: 'Awaiting Payment', tone: 'amber', canPay: true }
  }
  if (invoice.status === 'Proof Submitted') {
    // A refused payment can be sent again
    return payment?.status === 'rejected'
      ? { status: 'Payment Rejected', tone: 'rose', canPay: true }
      : { status: 'Under Verification', tone: 'sky', canPay: false }
  }
  return { status: invoice.status || 'Pending', tone: 'amber', canPay: false }
}

function getPaymentStatus(payment, request) {
  if (payment.status === 'approved') return { status: 'Verified', tone: 'emerald' }
  if (payment.status === 'rejected' || request?.status === 'rejected') return { status: 'Rejected', tone: 'rose' }
  return { status: 'Under Verification', tone: 'sky' }
}

/**
 * Plan requests, invoices, payments and the combined history, newest first.
 * For one business, or for every business when `companyId` is left out.
 */
export function getCompanyBilling(platform, companyId) {
  const own = (list) => (list || []).filter((item) => !companyId || item.tenantId === companyId)
  const tenantById = new Map((platform.tenants || []).map((t) => [t.id, t]))
  const allRequests = own(platform.subscriptionRequests)
  // A free trial is kept as an invoice of its own, but there is nothing to bill
  const rawInvoices = own(platform.invoices).filter(
    (inv) => inv.status !== 'Trial' && inv.cycle !== '14-Day Trial' && !String(inv.id).startsWith('TRIAL-')
  )
  const rawPayments = own(platform.paymentVerifications)
  const requestById = new Map(allRequests.map((r) => [r.id, r]))

  const findInvoice = (payment) =>
    rawInvoices.find(
      (inv) => inv.id === payment.invoiceId || (inv.transactionRef && inv.transactionRef === payment.transactionRef)
    )

  const invoiceRows = rawInvoices
    .map((inv) => {
      const request = requestById.get(inv.requestId)
      return {
        id: inv.id,
        business: inv.business,
        number: inv.invoiceNumber || inv.id,
        requestId: inv.requestId || null,
        plan: inv.planName || inv.plan,
        type: inv.requestType || 'Subscription',
        cycle: inv.cycle || 'Monthly',
        subtotal: inv.subtotal,
        taxRate: inv.taxRate ?? 18,
        taxAmount: inv.taxAmount || 0,
        amount: inv.total || inv.amount || 0,
        date: inv.issuedAt || inv.date,
        dueDate: inv.dueDate,
        notes: inv.notes,
        tenantId: inv.tenantId,
        document: inv.document || null,
        ...getInvoiceStatus(inv, request, rawPayments.find((p) => p.invoiceId === inv.id)),
      }
    })
    .sort(byNewest)

  const paidInvoiceIds = new Set(rawPayments.map((p) => findInvoice(p)?.id))
  const payments = [
    ...rawPayments.map((p) => {
      const invoice = findInvoice(p)
      const request = requestById.get(p.requestId)
      return {
        id: p.id,
        business: p.businessName,
        method: p.method || '',
        needsReview: p.status === 'pending',
        invoiceId: invoice?.id || null,
        reference: p.transactionRef,
        invoiceNumber: invoice?.invoiceNumber || invoice?.id || p.invoiceId || null,
        plan: p.planName,
        cycle: p.cycle,
        amount: p.amount,
        date: p.submittedAt,
        proofName: p.proofName,
        proofUrl: p.proofImageUrl,
        reason: p.rejectionReason || request?.rejectionReason || '',
        ...getPaymentStatus(p, request),
      }
    }),
    // Invoices ASKEVA marked as paid when it set up the business have no uploaded proof
    ...rawInvoices
      .filter((inv) => isPaid(inv) && !paidInvoiceIds.has(inv.id))
      .map((inv) => ({
        id: `payment-${inv.id}`,
        business: inv.business,
        invoiceId: inv.id,
        reference: inv.transactionRef || null,
        invoiceNumber: inv.invoiceNumber || inv.id,
        plan: inv.planName || inv.plan,
        cycle: inv.cycle || 'Monthly',
        amount: inv.total || inv.amount || 0,
        date: inv.paidAt || inv.date,
        status: 'Verified',
        tone: 'emerald',
      })),
  ].sort(byNewest)

  // Every invoice carries the payment that settled it, or else its latest one
  const invoices = invoiceRows.map((inv) => {
    const paidBy = payments.filter((p) => p.invoiceId === inv.id)
    return { ...inv, payment: paidBy.find((p) => p.status === 'Verified') || paidBy[0] || null }
  })

  const history = [
    ...payments.map((p) => ({ ...p, activity: 'Payment' })),
    ...invoices.map((inv) => ({ ...inv, invoiceNumber: inv.number, activity: 'Invoice' })),
  ].sort(byNewest)

  const requests = allRequests
    .filter((r) => !companyId || r.requestType !== ADD_ON)
    .map((r) => ({
      id: r.id,
      tenantId: r.tenantId,
      business: tenantById.get(r.tenantId)?.name || r.tenantId,
      owner: tenantById.get(r.tenantId)?.ownerName || '',
      type: r.requestType || 'Plan Change',
      // Renewals skip approval, so the plan request and approval pages leave them out
      isRenewal: r.requestType === 'Renewal',
      // A trial is stored as, for example, "Growth (14-Day Trial)"
      currentPlan: /trial/i.test(r.currentPlanName) ? 'Trial' : r.currentPlanName,
      plan: r.requestedPlanName,
      cycle: r.cycle,
      amount: r.amount,
      date: r.submittedAt,
      approvedAt: r.approvedAt || (r.status === 'approved' ? r.reviewedAt : null),
      invoiceSentAt: r.invoiceSentAt,
      activatedAt: r.status === 'approved' ? r.reviewedAt : null,
      notes: r.notes,
      reason: r.status === 'rejected' ? r.rejectionReason : '',
      remarks: r.adminRemarks,
      state: r.status,
      invoice: invoices.find((inv) => inv.requestId === r.id || inv.id === r.invoiceId) || null,
      ...(REQUEST_STATUS[r.status] || REQUEST_STATUS.pending),
    }))
    .sort(byNewest)

  return { requests, invoices, payments, history }
}

/** The next free invoice number of this year, for example "ASK/PI/2027/004". */
export function getNextInvoiceNumber(invoices) {
  const prefix = `ASK/PI/${new Date().getFullYear()}/`
  const used = (invoices || [])
    .filter((inv) => String(inv.id).startsWith(prefix))
    .map((inv) => Number(inv.id.slice(prefix.length)) || 0)
  return prefix + String(Math.max(0, ...used) + 1).padStart(3, '0')
}
