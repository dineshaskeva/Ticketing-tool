import { useMemo, useState } from 'react'
import { Clock, DollarSign, Download, Eye, FileText, Plus, Search, Settings, Trash2, TrendingUp } from 'lucide-react'
import { CompanySettingsModal } from '@/components/modals/finance/CompanySettingsModal'
import { TaxInvoiceModal } from '@/components/modals/finance/TaxInvoiceModal'
import {
  loadCompanyProformaSettings,
  loadSavedProformas,
  ProformaBuilderPage,
  saveCompanyProformaSettings,
  saveProformasList,
} from '@/components/tabs/ProformaInvoiceStudio'
import { Badge, Button, Input, Select, Table } from '@/components/elements'
import { useDispatch, useSelector } from 'react-redux'
import { addToast } from '@/redux/slices/toastsSlice'
import { exportToCsv, formatINR } from '@/utils/helpers/formatters'

const PAGE_SIZE = 6

export default function PlatformFinancePage() {
  const dispatch = useDispatch()
  const tenants = useSelector((s) => s.platform.tenants)
  const plans = useSelector((s) => s.platform.plans)
  const invoices = useSelector((s) => s.platform.invoices)

  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [page, setPage] = useState(1)
  const [viewInvoice, setViewInvoice] = useState(null)
  const [activeTab, setActiveTab] = useState('invoices') // 'invoices' | 'proformas'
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
    const pendingList = invoices.filter((i) => i.status === 'Pending')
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
  }, [tenants, plans, invoices, proformas])

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return invoices.filter((inv) => {
      if (
        inv.status === 'Trial' ||
        inv.cycle === '14-Day Trial' ||
        String(inv.id || '').startsWith('TRIAL-')
      ) {
        return false
      }
      if (statusFilter !== 'all' && inv.status !== statusFilter) return false
      if (!q) return true
      return (
        inv.id.toLowerCase().includes(q) ||
        inv.business.toLowerCase().includes(q) ||
        inv.plan.toLowerCase().includes(q) ||
        (inv.transactionRef || '').toLowerCase().includes(q)
      )
    })
  }, [invoices, search, statusFilter])

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const safePage = Math.min(page, totalPages)
  const paged = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE)

  const handleExport = () => {
    exportToCsv(
      'askeva-platform-billing.csv',
      filtered.map((i) => ({
        InvoiceNumber: i.id,
        Business: i.business,
        Plan: i.plan,
        Cycle: i.cycle,
        Amount: i.amount,
        PaymentDate: i.date,
        DueDate: i.dueDate || '—',
        TransactionRef: i.transactionRef || '—',
        Status: i.status,
      }))
    )
    dispatch(addToast({ title: 'Exported CSV', message: `${filtered.length} invoice(s) downloaded.`, type: 'success' }))
  }

  if (proformaOpen) {
    return (
      <ProformaBuilderPage
        companySettings={companySettings}
        tenants={tenants}
        initialProforma={editingProforma}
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
          <div className="text-small text-muted mb-1">
            Super Admin <span className="text-pale dot-separator">/</span> Billing &amp; Subscriptions{' '}
            <span className="text-pale dot-separator">/</span>{' '}
            <span className="medium text-title">Billing &amp; Payments</span>
          </div>
          <h1 className="page-title">
            ASKEVA Billing &amp; Payments
          </h1>
          <p className="text-body text-muted mt-0-5">
            ASKEVA platform revenue, verified subscription invoices, and payment ledger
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
        <div className="stack-xs p-5-bg-surface-shadow rounded-4-border-80">
          <div className="row-top between">
            <span className="text-small text-semibold text-secondary">Current MRR</span>
            <span className="row text-success-600 size-9-justify-center bg-success-50 rounded-3 platform-finance-label">
              <DollarSign className="icon-md" />
            </span>
          </div>
          <div className="bold-tabular-strong text-3xl">{formatINR(stats.mrr)}</div>
          <div className="text-small text-muted">Active recurring revenue</div>
        </div>

        <div className="stack-xs p-5-bg-surface-shadow rounded-4-border-80">
          <div className="row-top between">
            <span className="text-small text-semibold text-secondary">Projected ARR</span>
            <span className="row size-9-justify-center rounded-3 text-sky-600 platform-finance-label-2">
              <TrendingUp className="icon-md" />
            </span>
          </div>
          <div className="bold-tabular-strong text-3xl">{formatINR(stats.arr)}</div>
          <div className="text-small text-muted">Annualized run rate</div>
        </div>

        <div className="stack-xs p-5-bg-surface-shadow rounded-4-border-80">
          <div className="row-top between">
            <span className="text-small text-semibold text-secondary">Collected Revenue</span>
            <span className="row text-success-600 size-9-justify-center bg-success-50 rounded-3 platform-finance-label">
              <FileText className="icon-md" />
            </span>
          </div>
          <div className="bold-tabular-strong text-3xl">{formatINR(stats.collected)}</div>
          <div className="text-small text-muted">{stats.paidCount} paid invoices</div>
        </div>

        <div className="stack-xs p-5-bg-surface-shadow rounded-4-border-80">
          <div className="row-top between">
            <span className="text-small text-semibold text-secondary">Proforma / Pending</span>
            <span className="row size-9-justify-center rounded-3 bg-warning-50 text-warning-600 platform-finance-label-3">
              <Clock className="icon-md" />
            </span>
          </div>
          <div className="bold-tabular-strong text-3xl">
            {formatINR(stats.proformaPendingAmount)}
          </div>
          <div className="text-small text-muted">{stats.pendingCount} awaiting payment</div>
        </div>
      </div>

      {/* Tabs: Subscription Invoices vs Proforma Invoices */}
      <div className="row border-bottom gap-6">
        <Button
          variant="plain"
          onClick={() => setActiveTab('invoices')}
          className={`platform-finance-active-tab-button ${
            activeTab === 'invoices'
              ? 'tab-current'
              : 'tab-idle'
          }`}
        >
          Subscription Invoices ({filtered.length})
        </Button>
        <Button
          variant="plain"
          onClick={() => setActiveTab('proformas')}
          className={`platform-finance-active-tab-button ${
            activeTab === 'proformas'
              ? 'tab-current'
              : 'tab-idle'
          }`}
        >
          Proforma Invoices ({proformas.length})
        </Button>
      </div>

      {activeTab === 'proformas' ? (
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
      ) : (
        <>
          {/* Filters */}
      <div className="row toolbar-box gap-3 wrap">
        <div className="fill-space anchor search-box">
          <Search className="icon-md text-faint pointer-events-none absolute-left-3 top-2-5" />
          <Input
            bare
            size="small"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value)
              setPage(1)
            }}
            placeholder="Search invoice, business, plan, or transaction ref..."
            className="full-width-pl-9"
          />
        </div>
        <Select
          bare
          size="small"
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value)
            setPage(1)
          }}
        >
          <option value="all">All Statuses</option>
          <option value="Paid">Paid</option>
          <option value="Pending">Pending</option>
        </Select>
      </div>

      {/* Invoices Table */}
      <div className="table-card">
        <div className="table-scroll">
          <Table
            columns={[
              {
                key: 'invoice',
                label: 'Invoice #',
                headerClassName: 'data-cell',
                className: 'nowrap text-semibold data-cell text-strong-2',
                render: (inv) => inv.id,
              },
              {
                key: 'business',
                label: 'Business',
                headerClassName: 'data-cell',
                className: 'medium data-cell text-title',
                render: (inv) => inv.business,
              },
              {
                key: 'plan_cycle',
                label: <>Plan &amp; Cycle</>,
                headerClassName: 'data-cell',
                className: 'nowrap data-cell',
                render: (inv) => <>{inv.plan} ({inv.cycle})</>,
              },
              {
                key: 'amount',
                label: 'Amount',
                headerClassName: 'data-cell',
                className: 'bold-tabular-strong nowrap data-cell',
                render: (inv) => formatINR(inv.amount),
              },
              {
                key: 'payment_due_date',
                label: 'Payment / Due Date',
                headerClassName: 'data-cell',
                className: 'nowrap data-cell-secondary',
                render: (inv) => (
                  <><div>Paid: {inv.date}</div>
                  {inv.dueDate && <div className="text-faint">Due: {inv.dueDate}</div>}</>
                ),
              },
              {
                key: 'transaction_ref',
                label: 'Transaction Ref',
                headerClassName: 'data-cell',
                className: 'nowrap data-cell-secondary code-text',
                render: (inv) => inv.transactionRef || '—',
              },
              {
                key: 'status',
                label: 'Status',
                headerClassName: 'data-cell',
                className: 'nowrap data-cell',
                render: (inv) => (
                  <Badge tone={inv.status === 'Paid' ? 'emerald' : inv.status === 'Trial' ? 'sky' : 'amber'}>
                    {inv.status}
                  </Badge>
                ),
              },
              {
                key: 'action',
                label: 'Action',
                headerClassName: 'text-right data-cell',
                className: 'text-right nowrap data-cell',
                render: (inv) => (
                  <Button
                    variant="secondary"
                    size="sm"
                    leftIcon={<Eye className="icon-sm" />}
                    onClick={() => setViewInvoice(inv)}
                  >
                    View Invoice
                  </Button>
                ),
              },
            ]}
            data={paged}
            rowKey="id"
            emptyText="No billing records found."
            headerRowClassName="text-small-semibold-body-2 askeva-table-head"
            className="text-small"
          />
        </div>

        <div className="row text-small text-muted between p-3x5 table-footer">
          <span>Showing {paged.length} of {filtered.length} invoice(s)</span>
          <div className="row gap-2">
            <Button variant="secondary" size="sm" disabled={safePage <= 1} onClick={() => setPage((p) => p - 1)}>
              Previous
            </Button>
            <span className="medium text-body-2">Page {safePage} of {totalPages}</span>
            <Button
              variant="secondary"
              size="sm"
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => p + 1)}
            >
              Next
            </Button>
          </div>
        </div>
      </div>
        </>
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

      {/* View Tax Invoice Modal */}
      <TaxInvoiceModal
        open={Boolean(viewInvoice)}
        onClose={() => setViewInvoice(null)}
        invoice={viewInvoice}
        tenant={
          viewInvoice
            ? tenants.find((t) => t.id === viewInvoice.tenantId || t.name === viewInvoice.business)
            : null
        }
      />
    </div>
  )
}
