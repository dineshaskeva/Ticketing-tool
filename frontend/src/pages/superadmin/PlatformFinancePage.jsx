import { useMemo, useState } from 'react'
import { Clock, DollarSign, Download, Eye, FileText, Plus, Search, Settings, Trash2, TrendingUp } from 'lucide-react'
import { TaxInvoiceModal } from '@/components/modals/TaxInvoiceModal'
import {
  CompanySettingsModal,
  loadCompanyProformaSettings,
  loadSavedProformas,
  ProformaBuilderPage,
  saveCompanyProformaSettings,
  saveProformasList,
} from '@/components/superadmin/ProformaInvoiceStudio'
import { Badge, Button } from '@/components/ui'
import { usePlatformStore } from '@/store/platformStore'
import { useToastStore } from '@/store/toastStore'
import { exportToCsv, formatINR } from '@/utils/helpers/formatters'

const PAGE_SIZE = 6

export default function PlatformFinancePage() {
  const tenants = usePlatformStore((s) => s.tenants)
  const plans = usePlatformStore((s) => s.plans)
  const invoices = usePlatformStore((s) => s.invoices)
  const addToast = useToastStore((s) => s.addToast)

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
    addToast({ title: 'Exported CSV', message: `${filtered.length} invoice(s) downloaded.`, type: 'success' })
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
      <div className="page-header">
        <div>
          <div className="stat-label">
            Super Admin <span className="dot-separator">/</span> Billing &amp; Subscriptions{' '}
            <span className="dot-separator">/</span>{' '}
            <span className="text-medium-weight-title">Billing &amp; Payments</span>
          </div>
          <h1 className="page-title">
            ASKEVA Billing &amp; Payments
          </h1>
          <p className="page-subtitle">
            ASKEVA platform revenue, verified subscription invoices, and payment ledger
          </p>
        </div>

        <div className="wrap-row">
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
      <div className="stat-grid">
        <div className="stat-card">
          <div className="platform-finance-current-mrr-bar">
            <span className="text-small-semibold-secondary">Current MRR</span>
            <span className="platform-finance-label">
              <DollarSign className="icon-md" />
            </span>
          </div>
          <div className="stat-number">{formatINR(stats.mrr)}</div>
          <div className="text-small-muted">Active recurring revenue</div>
        </div>

        <div className="stat-card">
          <div className="platform-finance-current-mrr-bar">
            <span className="text-small-semibold-secondary">Projected ARR</span>
            <span className="platform-finance-label-2">
              <TrendingUp className="icon-md" />
            </span>
          </div>
          <div className="stat-number">{formatINR(stats.arr)}</div>
          <div className="text-small-muted">Annualized run rate</div>
        </div>

        <div className="stat-card">
          <div className="platform-finance-current-mrr-bar">
            <span className="text-small-semibold-secondary">Collected Revenue</span>
            <span className="platform-finance-label">
              <FileText className="icon-md" />
            </span>
          </div>
          <div className="stat-number">{formatINR(stats.collected)}</div>
          <div className="text-small-muted">{stats.paidCount} paid invoices</div>
        </div>

        <div className="stat-card">
          <div className="platform-finance-current-mrr-bar">
            <span className="text-small-semibold-secondary">Proforma / Pending</span>
            <span className="platform-finance-label-3">
              <Clock className="icon-md" />
            </span>
          </div>
          <div className="stat-number">
            {formatINR(stats.proformaPendingAmount)}
          </div>
          <div className="text-small-muted">{stats.pendingCount} awaiting payment</div>
        </div>
      </div>

      {/* Tabs: Subscription Invoices vs Proforma Invoices */}
      <div className="tab-bar">
        <button
          type="button"
          onClick={() => setActiveTab('invoices')}
          className={`platform-finance-active-tab-button ${
            activeTab === 'invoices'
              ? 'tab-current'
              : 'tab-idle'
          }`}
        >
          Subscription Invoices ({filtered.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('proformas')}
          className={`platform-finance-active-tab-button ${
            activeTab === 'proformas'
              ? 'tab-current'
              : 'tab-idle'
          }`}
        >
          Proforma Invoices ({proformas.length})
        </button>
      </div>

      {activeTab === 'proformas' ? (
        <div className="table-card">
          <div className="table-scroll">
            <table className="data-table">
              <thead>
                <tr className="text-small-semibold-white askeva-table-head">
                  <th className="data-cell">Proforma #</th>
                  <th className="data-cell">Customer</th>
                  <th className="data-cell">Heading</th>
                  <th className="data-cell">Date</th>
                  <th className="data-cell">Total</th>
                  <th className="data-cell-right">Actions</th>
                </tr>
              </thead>
              <tbody className="table-body">
                {proformas.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="table-empty">
                      No proforma invoices saved yet. Click <strong>+ New Proforma</strong> to create one.
                    </td>
                  </tr>
                ) : (
                  proformas.map((pf) => (
                    <tr key={pf.id} className="data-row">
                      <td className="platform-finance-proforma-number-table-cell">{pf.proformaNumber}</td>
                      <td className="data-cell-strong-title">{pf.customerName || '—'}</td>
                      <td className="data-cell-secondary">{pf.heading || 'Standard'}</td>
                      <td className="data-cell-secondary">{pf.date}</td>
                      <td className="platform-finance-table-cell">{formatINR(pf.total || 0)}</td>
                      <td className="data-cell-right-nowrap">
                        <div className="inline-row">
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
                          <button
                            type="button"
                            onClick={() => {
                              const next = proformas.filter((x) => x.id !== pf.id)
                              setProformas(next)
                              saveProformasList(next)
                            }}
                            aria-label={`Delete ${pf.proformaNumber}`}
                            className="platform-finance-button"
                          >
                            <Trash2 className="icon-sm" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <>
          {/* Filters */}
      <div className="toolbar">
        <div className="search-box">
          <Search className="search-icon" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value)
              setPage(1)
            }}
            placeholder="Search invoice, business, plan, or transaction ref..."
            className="search-input"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value)
            setPage(1)
          }}
          className="filter-select-plain"
        >
          <option value="all">All Statuses</option>
          <option value="Paid">Paid</option>
          <option value="Pending">Pending</option>
        </select>
      </div>

      {/* Invoices Table */}
      <div className="table-card">
        <div className="table-scroll">
          <table className="data-table">
            <thead>
              <tr className="text-small-semibold-body-2 askeva-table-head">
                <th className="data-cell">Invoice #</th>
                <th className="data-cell">Business</th>
                <th className="data-cell">Plan &amp; Cycle</th>
                <th className="data-cell">Amount</th>
                <th className="data-cell">Payment / Due Date</th>
                <th className="data-cell">Transaction Ref</th>
                <th className="data-cell">Status</th>
                <th className="data-cell-right">Action</th>
              </tr>
            </thead>
            <tbody className="table-body">
              {paged.length === 0 ? (
                <tr>
                  <td colSpan={8} className="table-empty">
                    No billing records found.
                  </td>
                </tr>
              ) : (
                paged.map((inv) => {
                  return (
                  <tr key={inv.id} className="data-row">
                    <td className="platform-finance-id-table-cell">{inv.id}</td>
                    <td className="data-cell-strong-title">{inv.business}</td>
                    <td className="data-cell-nowrap">{inv.plan} ({inv.cycle})</td>
                    <td className="platform-finance-table-cell-2">
                      {formatINR(inv.amount)}
                    </td>
                    <td className="data-cell-nowrap-secondary">
                      <div>Paid: {inv.date}</div>
                      {inv.dueDate && <div className="text-faint">Due: {inv.dueDate}</div>}
                    </td>
                    <td className="platform-finance-transaction-ref-table-cell">
                      {inv.transactionRef || '—'}
                    </td>
                    <td className="data-cell-nowrap">
                      <Badge tone={inv.status === 'Paid' ? 'emerald' : inv.status === 'Trial' ? 'sky' : 'amber'}>
                        {inv.status}
                      </Badge>
                    </td>
                    <td className="data-cell-right-nowrap">
                      <Button
                        variant="secondary"
                        size="sm"
                        leftIcon={<Eye className="icon-sm" />}
                        onClick={() => setViewInvoice(inv)}
                      >
                        View Invoice
                      </Button>
                    </td>
                  </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>

        <div className="table-footer">
          <span>Showing {paged.length} of {filtered.length} invoice(s)</span>
          <div className="row">
            <Button variant="secondary" size="sm" disabled={safePage <= 1} onClick={() => setPage((p) => p - 1)}>
              Previous
            </Button>
            <span className="text-medium-weight-body">Page {safePage} of {totalPages}</span>
            <Button variant="secondary" size="sm" disabled={safePage >= totalPages} onClick={() => setPage((p) => p + 1)}>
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
