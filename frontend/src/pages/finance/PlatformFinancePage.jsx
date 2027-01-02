import { useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import {
  CheckCircle2,
  Clock,
  DollarSign,
  Download,
  Eye,
  FileText,
  Plus,
  Send,
  Settings,
  Trash2,
  TrendingUp,
  Wallet,
  XCircle,
} from 'lucide-react'
import { CompanySettingsModal } from '@/components/modals/finance/CompanySettingsModal'
import {
  loadCompanyProformaSettings,
  loadSavedProformas,
  ProformaBuilderPage,
  saveCompanyProformaSettings,
  saveProformasList,
} from '@/components/tabs/ProformaInvoiceStudio'
import { Button, RowActions, StatCard, Table, Tabs } from '@/components/elements'
import { RecordPaymentModal } from '@/components/modals/subscriptionmanagement/RecordPaymentModal'
import { RejectReasonModal } from '@/components/modals/subscriptionmanagement/RejectReasonModal'
import { ViewInvoiceModal } from '@/components/modals/subscriptionmanagement/ViewInvoiceModal'
import { ViewPaymentModal } from '@/components/modals/subscriptionmanagement/ViewPaymentModal'
import { BILLING_COLUMNS, BillingTable, INVOICE_PAYMENT_COLUMN } from '@/components/tabs/BillingTable'
import { usePlatformBilling } from '@/hooks/useCompanyBilling'
import { useDispatch, useSelector } from 'react-redux'
import {
  approvePaymentVerification,
  generateAndSendPlanInvoice,
  rejectPaymentVerification,
} from '@/redux/slices/platformSlice'
import { addToast } from '@/redux/slices/toastsSlice'
import { getNextInvoiceNumber } from '@/utils/entities/billingUtils'
import { exportToCsv, formatDate, formatINR } from '@/utils/helpers/formatters'

const TAB_KEYS = ['ready', 'invoices', 'payments', 'proformas']
const ACTION_CELL = { headerClassName: 'text-right data-cell', className: 'text-right nowrap data-cell' }

export default function PlatformFinancePage() {
  const dispatch = useDispatch()
  const tenants = useSelector((s) => s.platform.tenants)
  const plans = useSelector((s) => s.platform.plans)
  const invoices = useSelector((s) => s.platform.invoices)

  const billing = usePlatformBilling()
  const readyRequests = billing.requests.filter((req) => req.state === 'invoice_ready')
  const paymentsToReview = billing.payments.filter((payment) => payment.needsReview).length

  const [params, setParams] = useSearchParams()
  const activeTab = TAB_KEYS.includes(params.get('tab')) ? params.get('tab') : 'invoices'
  const setActiveTab = (tab) => setParams({ tab }, { replace: true })
  const [viewInvoice, setViewInvoice] = useState(null)
  const [invoiceRequest, setInvoiceRequest] = useState(null)
  const [recordTarget, setRecordTarget] = useState(null)
  const [viewedPayment, setViewedPayment] = useState(null)
  const [rejectTarget, setRejectTarget] = useState(null)
  const [companySettingsOpen, setCompanySettingsOpen] = useState(false)
  const [companySettings, setCompanySettings] = useState(() => loadCompanyProformaSettings())
  const [proformas, setProformas] = useState(() => loadSavedProformas())
  const [editingProforma, setEditingProforma] = useState(null)
  const [proformaOpen, setProformaOpen] = useState(false)

  const stats = useMemo(() => {
    const active = tenants.filter((t) => t.status === 'active')
    const mrr = active.reduce((sum, t) => {
      const p = plans.find((x) => x.id === t.planId)
      return sum + (p?.monthlyPrice || 0)
    }, 0)
    const paidList = invoices.filter((i) => i.status === 'Paid')
    const collected = paidList.reduce((sum, i) => sum + (Number(i.amount) || 0), 0)
    const pendingList = billing.invoices.filter((i) => i.canPay || i.status === 'Under Verification')
    const pendingAmount = pendingList.reduce((sum, i) => sum + (Number(i.amount) || 0), 0)
    const proformaTotal = proformas.reduce((sum, p) => sum + (Number(p.total) || 0), 0)
    return {
      mrr,
      arr: mrr * 12,
      collected,
      paidCount: paidList.length,
      pendingCount: pendingList.length,
      proformaPendingAmount: pendingAmount + proformaTotal,
    }
  }, [tenants, plans, invoices, billing, proformas])

  const handleExport = () => {
    exportToCsv(
      'askeva-platform-billing.csv',
      billing.invoices.map((i) => ({
        InvoiceNumber: i.number,
        Business: i.business,
        Plan: i.plan,
        Cycle: i.cycle,
        Amount: i.amount,
        IssuedDate: formatDate(i.date),
        DueDate: formatDate(i.dueDate),
        TransactionRef: i.payment?.reference || '—',
        PaymentDate: formatDate(i.payment?.date),
        Status: i.status,
      }))
    )
    dispatch(addToast({ title: 'Exported CSV', message: `${billing.invoices.length} invoice(s) downloaded.`, type: 'success' }))
  }

  const verifyPayment = (payment) => {
    const res = dispatch(approvePaymentVerification(payment.id))
    if (res.ok) setViewedPayment(null)
    else dispatch(addToast({ title: 'Payment not verified', message: res.error, type: 'error' }))
  }
  const rejectPayment = (payment) => {
    setViewedPayment(null)
    setRejectTarget(payment)
  }

  const sendInvoice = (doc) => {
    const res = dispatch(generateAndSendPlanInvoice(invoiceRequest.id, {
      invoiceNumber: doc.proformaNumber,
      amount: Number(doc.taxable),
      taxRate: Number(doc.taxPercent) || 0,
      dueDate: doc.dueDate,
      notes: doc.note || '',
      document: {
        date: doc.date,
        heading: doc.heading,
        customerName: doc.customerName,
        attention: doc.attention,
        billingAddress: doc.billingAddress,
        items: doc.items,
        discount: doc.discount,
        taxName: doc.taxName,
        taxPercent: doc.taxPercent,
        companyOverride: doc.companyOverride,
      },
    }))
    if (!res.ok) {
      dispatch(addToast({ title: 'Invoice not sent', message: res.error, type: 'error' }))
      return false
    }
    setInvoiceRequest(null)
    setActiveTab('invoices')
  }

  const nextNumber = getNextInvoiceNumber([...invoices, ...proformas.map((saved) => ({ id: saved.proformaNumber }))])

  if (invoiceRequest) {
    const tenant = tenants.find((t) => t.id === invoiceRequest.tenantId)
    return (
      <ProformaBuilderPage
        companySettings={companySettings}
        tenants={tenants}
        initialProforma={
          proformas.find((saved) => saved.id === `pi-${invoiceRequest.id}`) || {
            id: `pi-${invoiceRequest.id}`,
            proformaNumber: nextNumber,
            heading: invoiceRequest.type,
            projectTenantId: invoiceRequest.tenantId,
            customerName: invoiceRequest.business,
            attention: invoiceRequest.owner,
            customerEmail: tenant?.ownerEmail || '',
            billingAddress: tenant?.location || '',
            items: [{ description: `${invoiceRequest.plan} plan (${invoiceRequest.cycle})`, amount: invoiceRequest.amount }],
            note: invoiceRequest.notes || '',
            status: 'Draft',
          }
        }
        onBack={() => setInvoiceRequest(null)}
        onSaved={(nextList) => setProformas(nextList)}
        onSendProforma={sendInvoice}
      />
    )
  }

  if (proformaOpen) {
    return (
      <ProformaBuilderPage
        companySettings={companySettings}
        tenants={tenants}
        initialProforma={editingProforma}
        nextNumber={nextNumber}
        onBack={() => {
          setProformaOpen(false)
          setEditingProforma(null)
        }}
        onSaved={(nextList) => setProformas(nextList)}
      />
    )
  }

  return (
    <div className="stack-xl">
      <div className="stack-column-gap-4 between page-header">
        <div>
          <h1 className="page-title">
            Invoices &amp; Payments
          </h1>
          <p className="text-body text-muted mt-0-5">
            Generate invoices for approved plans and renewals, then verify or record their payments
          </p>
        </div>

        <div className="row wrap-gap-2">
          <Button
            variant="secondary"
            size="sm"
            leftIcon={<Settings className="icon-md" />}
            onClick={() => setCompanySettingsOpen(true)}
          >
            Company Settings
          </Button>
          <Button
            size="sm"
            leftIcon={<Plus className="icon-md" />}
            onClick={() => {
              setEditingProforma(null)
              setProformaOpen(true)
            }}
          >
            New Proforma
          </Button>
          <Button variant="secondary" size="sm" leftIcon={<Download className="icon-md" />} onClick={handleExport}>
            Export CSV
          </Button>
        </div>
      </div>

      {/* 4 Revenue Summary Cards */}
      <div className="grid-1 gap-4 stat-grid">
        <StatCard title="Current MRR" value={stats.mrr} icon={<DollarSign className="icon-lg" />} tone="emerald" subtitle="Active recurring revenue" formatter={formatINR} />
        <StatCard title="Projected ARR" value={stats.arr} icon={<TrendingUp className="icon-lg" />} tone="sky" subtitle="Annualized run rate" index={1} formatter={formatINR} />
        <StatCard title="Collected Revenue" value={stats.collected} icon={<FileText className="icon-lg" />} tone="green" subtitle={`${stats.paidCount} paid invoices`} index={2} formatter={formatINR} />
        <StatCard title="Proforma / Pending" value={stats.proformaPendingAmount} icon={<Clock className="icon-lg" />} tone="amber" subtitle={`${stats.pendingCount} awaiting payment`} index={3} formatter={formatINR} />
      </div>

      <Tabs
        activeTab={activeTab}
        onChange={setActiveTab}
        tabs={[
          { key: 'ready', label: 'Ready to Invoice', count: readyRequests.length },
          { key: 'invoices', label: 'Invoices', count: billing.invoices.length },
          { key: 'payments', label: paymentsToReview ? `Payments (${paymentsToReview} to verify)` : 'Payments', count: billing.payments.length },
          { key: 'proformas', label: 'Saved Proformas', count: proformas.length },
        ]}
      />

      {activeTab === 'ready' && (
        <BillingTable
          key="ready"
          rows={readyRequests}
          searchKeys={['business', 'owner', 'plan']}
          searchPlaceholder="Search business, owner or plan"
          emptyText="Nothing to invoice. Approved plan requests you move here and plan renewals are listed here."
          columns={[
            BILLING_COLUMNS.business,
            { key: 'type', label: 'Request Type', headerClassName: 'data-cell', className: 'data-cell' },
            BILLING_COLUMNS.plan,
            BILLING_COLUMNS.cycle,
            BILLING_COLUMNS.amount,
            { ...BILLING_COLUMNS.date, key: 'approvedAt', label: 'Approved On', render: (row) => formatDate(row.approvedAt) },
            BILLING_COLUMNS.status,
            {
              ...ACTION_CELL,
              key: 'action',
              label: 'Action',
              render: (row) => (
                <Button size="sm" leftIcon={<Send className="icon-sm" />} onClick={() => setInvoiceRequest(row)}>
                  Generate Invoice
                </Button>
              ),
            },
          ]}
        />
      )}

      {activeTab === 'invoices' && (
        <BillingTable
          key="invoices"
          rows={billing.invoices}
          searchKeys={['number', 'business', 'plan']}
          searchPlaceholder="Search invoice, business or plan"
          emptyText="No invoices yet."
          columns={[
            { ...BILLING_COLUMNS.invoiceNumber, key: 'number', render: (row) => row.number },
            BILLING_COLUMNS.business,
            BILLING_COLUMNS.plan,
            BILLING_COLUMNS.cycle,
            BILLING_COLUMNS.amount,
            { ...BILLING_COLUMNS.date, label: 'Issued' },
            { ...BILLING_COLUMNS.date, key: 'dueDate', label: 'Due', render: (row) => formatDate(row.dueDate) },
            INVOICE_PAYMENT_COLUMN,
            BILLING_COLUMNS.status,
            {
              ...ACTION_CELL,
              key: 'action',
              label: 'Actions',
              render: (row) => (
                <RowActions
                  name={row.number}
                  actions={[
                    {
                      label: 'View Invoice',
                      icon: Eye,
                      tone: 'sky',
                      onClick: () => setViewInvoice(row),
                    },
                    row.payment?.needsReview && {
                      label: 'Verify Payment',
                      icon: CheckCircle2,
                      onClick: () => setViewedPayment(row.payment),
                    },
                    row.canPay && {
                      label: 'Record Payment',
                      icon: Wallet,
                      tone: 'amber',
                      onClick: () => setRecordTarget(row),
                    },
                  ]}
                />
              ),
            },
          ]}
        />
      )}

      {activeTab === 'payments' && (
        <BillingTable
          key="payments"
          rows={[...billing.payments].sort((a, b) => b.needsReview - a.needsReview)}
          searchKeys={['reference', 'business', 'invoiceNumber', 'plan']}
          searchPlaceholder="Search reference, business or invoice"
          emptyText="No payments yet."
          columns={[
            {
              key: 'reference',
              label: 'Transaction Ref',
              headerClassName: 'data-cell',
              className: 'mono-strong data-cell nowrap',
              render: (row) => row.reference || <span className="text-faint">—</span>,
            },
            BILLING_COLUMNS.business,
            BILLING_COLUMNS.invoiceNumber,
            BILLING_COLUMNS.plan,
            BILLING_COLUMNS.cycle,
            BILLING_COLUMNS.amount,
            { ...BILLING_COLUMNS.date, label: 'Paid On' },
            BILLING_COLUMNS.status,
            {
              ...ACTION_CELL,
              key: 'action',
              label: 'Actions',
              render: (row) => (
                <RowActions
                  name={row.reference || row.business}
                  actions={[
                    { label: 'View Payment', icon: Eye, tone: 'sky', onClick: () => setViewedPayment(row) },
                    row.needsReview && { label: 'Verify & Activate', icon: CheckCircle2, onClick: () => verifyPayment(row) },
                    row.needsReview && { label: 'Reject Payment', icon: XCircle, tone: 'rose', onClick: () => rejectPayment(row) },
                  ]}
                />
              ),
            },
          ]}
        />
      )}

      {activeTab === 'proformas' && (
        <div className="table-card">
          <div className="table-scroll">
            <Table
              columns={[
                {
                  key: 'proforma',
                  label: 'Proforma #',
                  headerClassName: 'data-cell',
                  className: 'text-semibold data-cell text-strong-2',
                  render: (pf) => pf.proformaNumber,
                },
                {
                  key: 'customer',
                  label: 'Customer',
                  headerClassName: 'data-cell',
                  className: 'medium data-cell text-title',
                  render: (pf) => pf.customerName || '—',
                },
                {
                  key: 'heading',
                  label: 'Heading',
                  headerClassName: 'data-cell',
                  className: 'data-cell-secondary',
                  render: (pf) => pf.heading || 'Standard',
                },
                {
                  key: 'date',
                  label: 'Date',
                  headerClassName: 'data-cell',
                  className: 'data-cell-secondary',
                  render: (pf) => pf.date,
                },
                {
                  key: 'total',
                  label: 'Total',
                  headerClassName: 'data-cell',
                  className: 'bold data-cell text-strong-2',
                  render: (pf) => formatINR(pf.total || 0),
                },
                {
                  key: 'actions',
                  label: 'Actions',
                  headerClassName: 'text-right data-cell',
                  className: 'text-right nowrap data-cell',
                  render: (pf) => (
                    <div className="inline-row gap-1-5">
                      <Button
                        variant="secondary"
                        size="sm"
                        leftIcon={<Eye className="icon-sm" />}
                        onClick={() => {
                          setEditingProforma(pf)
                          setProformaOpen(true)
                        }}
                      >
                        Open
                      </Button>
                      <Button
                        variant="plain"
                        onClick={() => {
                          const next = proformas.filter((x) => x.id !== pf.id)
                          setProformas(next)
                          saveProformasList(next)
                        }}
                        aria-label={`Delete ${pf.proformaNumber}`}
                        className="p-1-5-rounded-2 hover-bg-danger-50 required-mark clickable platform-finance-button"
                      >
                        <Trash2 className="icon-sm" />
                      </Button>
                    </div>
                  ),
                },
              ]}
              data={proformas}
              rowKey="id"
              emptyText={<>No proforma invoices saved yet. Click <strong>+ New Proforma</strong> to create one.</>}
              headerRowClassName="text-small-semibold-white askeva-table-head"
              className="text-small"
            />
          </div>
        </div>
      )}

      {/* Company Settings Modal */}
      <CompanySettingsModal
        open={companySettingsOpen}
        onClose={() => setCompanySettingsOpen(false)}
        settings={companySettings}
        onSave={(next) => {
          setCompanySettings(next)
          saveCompanyProformaSettings(next)
        }}
      />

      <RecordPaymentModal invoice={recordTarget} onClose={() => setRecordTarget(null)} />
      <ViewPaymentModal
        payment={viewedPayment}
        showBusiness
        onClose={() => setViewedPayment(null)}
        actions={
          viewedPayment?.needsReview && (
            <>
              <Button variant="danger-outline" onClick={() => rejectPayment(viewedPayment)}>Reject</Button>
              <Button onClick={() => verifyPayment(viewedPayment)}>Verify &amp; Activate</Button>
            </>
          )
        }
      />
      <RejectReasonModal
        open={Boolean(rejectTarget)}
        title="Reject Payment"
        confirmLabel="Reject Payment"
        placeholder="e.g., The reference does not match the bank statement"
        onReject={(reason) => dispatch(rejectPaymentVerification(rejectTarget.id, reason))}
        onClose={() => setRejectTarget(null)}
      />

      <ViewInvoiceModal invoice={viewInvoice} onClose={() => setViewInvoice(null)} />
    </div>
  )
}
