import { useMemo, useState } from 'react'
import { Clock, DollarSign, Download, Eye, FileText, Plus, Search, Settings, Trash2, TrendingUp } from 'lucide-react'
import { TaxInvoiceModal } from '@/components/common/TaxInvoiceModal'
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
import { exportToCsv, formatINR } from '@/utils/formatters'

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
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <div className="text-xs text-slate-500 mb-1">
            Super Admin <span className="mx-1.5 text-slate-300">/</span> Billing &amp; Subscriptions{' '}
            <span className="mx-1.5 text-slate-300">/</span>{' '}
            <span className="text-slate-800 font-medium">Billing &amp; Payments</span>
          </div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            ASKEVA Billing &amp; Payments
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            ASKEVA platform revenue, verified subscription invoices, and payment ledger
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="secondary"
            size="sm"
            leftIcon={<Settings className="w-4 h-4" />}
            onClick={() => setCompanySettingsOpen(true)}
          >
            Company Settings
          </Button>
          <Button
            size="sm"
            leftIcon={<Plus className="w-4 h-4" />}
            onClick={() => {
              setEditingProforma(null)
              setProformaOpen(true)
            }}
          >
            New Proforma
          </Button>
          <Button variant="secondary" size="sm" leftIcon={<Download className="w-4 h-4" />} onClick={handleExport}>
            Export CSV
          </Button>
        </div>
      </div>

      {/* 4 Revenue Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-5 space-y-2">
          <div className="flex items-start justify-between">
            <span className="text-xs font-semibold text-slate-600">Current MRR</span>
            <span className="w-9 h-9 rounded-xl bg-emerald-50 border border-emerald-100 text-emerald-600 flex items-center justify-center">
              <DollarSign className="w-4 h-4" />
            </span>
          </div>
          <div className="text-2xl font-bold text-slate-900 tabular-nums">{formatINR(stats.mrr)}</div>
          <div className="text-xs text-slate-500">Active recurring revenue</div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-5 space-y-2">
          <div className="flex items-start justify-between">
            <span className="text-xs font-semibold text-slate-600">Projected ARR</span>
            <span className="w-9 h-9 rounded-xl bg-sky-50 border border-sky-100 text-sky-600 flex items-center justify-center">
              <TrendingUp className="w-4 h-4" />
            </span>
          </div>
          <div className="text-2xl font-bold text-slate-900 tabular-nums">{formatINR(stats.arr)}</div>
          <div className="text-xs text-slate-500">Annualized run rate</div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-5 space-y-2">
          <div className="flex items-start justify-between">
            <span className="text-xs font-semibold text-slate-600">Collected Revenue</span>
            <span className="w-9 h-9 rounded-xl bg-emerald-50 border border-emerald-100 text-emerald-600 flex items-center justify-center">
              <FileText className="w-4 h-4" />
            </span>
          </div>
          <div className="text-2xl font-bold text-slate-900 tabular-nums">{formatINR(stats.collected)}</div>
          <div className="text-xs text-slate-500">{stats.paidCount} paid invoices</div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-5 space-y-2">
          <div className="flex items-start justify-between">
            <span className="text-xs font-semibold text-slate-600">Proforma / Pending</span>
            <span className="w-9 h-9 rounded-xl bg-amber-50 border border-amber-100 text-amber-600 flex items-center justify-center">
              <Clock className="w-4 h-4" />
            </span>
          </div>
          <div className="text-2xl font-bold text-slate-900 tabular-nums">
            {formatINR(stats.proformaPendingAmount)}
          </div>
          <div className="text-xs text-slate-500">{stats.pendingCount} awaiting payment</div>
        </div>
      </div>

      {/* Tabs: Subscription Invoices vs Proforma Invoices */}
      <div className="flex items-center gap-6 border-b border-slate-200">
        <button
          type="button"
          onClick={() => setActiveTab('invoices')}
          className={`pb-3 text-sm font-semibold border-b-2 transition-colors cursor-pointer ${
            activeTab === 'invoices'
              ? 'border-brand-600 text-brand-700'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          Subscription Invoices ({filtered.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('proformas')}
          className={`pb-3 text-sm font-semibold border-b-2 transition-colors cursor-pointer ${
            activeTab === 'proformas'
              ? 'border-brand-600 text-brand-700'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          Proforma Invoices ({proformas.length})
        </button>
      </div>

      {activeTab === 'proformas' ? (
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="askeva-table-head text-xs font-semibold text-white border-b border-brand-700/20">
                  <th className="py-3.5 px-4">Proforma #</th>
                  <th className="py-3.5 px-4">Customer</th>
                  <th className="py-3.5 px-4">Heading</th>
                  <th className="py-3.5 px-4">Date</th>
                  <th className="py-3.5 px-4">Total</th>
                  <th className="py-3.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {proformas.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-10 text-center text-slate-500">
                      No proforma invoices saved yet. Click <strong>+ New Proforma</strong> to create one.
                    </td>
                  </tr>
                ) : (
                  proformas.map((pf) => (
                    <tr key={pf.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3.5 px-4 font-semibold text-slate-900">{pf.proformaNumber}</td>
                      <td className="py-3.5 px-4 font-medium text-slate-800">{pf.customerName || '—'}</td>
                      <td className="py-3.5 px-4 text-slate-600">{pf.heading || 'Standard'}</td>
                      <td className="py-3.5 px-4 text-slate-600">{pf.date}</td>
                      <td className="py-3.5 px-4 font-bold text-slate-900">{formatINR(pf.total || 0)}</td>
                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <Button
                            variant="secondary"
                            size="sm"
                            leftIcon={<Eye className="w-3.5 h-3.5" />}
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
                            className="p-1.5 rounded-lg border border-rose-200 text-rose-500 hover:bg-rose-50 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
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
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-3.5 flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value)
              setPage(1)
            }}
            placeholder="Search invoice, business, plan, or transaction ref..."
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
          <option value="Paid">Paid</option>
          <option value="Pending">Pending</option>
        </select>
      </div>

      {/* Invoices Table */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="askeva-table-head text-xs font-semibold text-slate-700 border-b border-slate-200">
                <th className="py-3.5 px-4">Invoice #</th>
                <th className="py-3.5 px-4">Business</th>
                <th className="py-3.5 px-4">Plan &amp; Cycle</th>
                <th className="py-3.5 px-4">Amount</th>
                <th className="py-3.5 px-4">Payment / Due Date</th>
                <th className="py-3.5 px-4">Transaction Ref</th>
                <th className="py-3.5 px-4">Proforma Invoice</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {paged.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-10 text-center text-slate-500">
                    No billing records found.
                  </td>
                </tr>
              ) : (
                paged.map((inv) => {
                  const linkedProforma = proformas.find(
                    (p) => p.linkedInvoiceId === inv.id || p.customerName === inv.business
                  )
                  return (
                  <tr key={inv.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3.5 px-4 font-semibold text-slate-900 whitespace-nowrap">{inv.id}</td>
                    <td className="py-3.5 px-4 font-medium text-slate-800">{inv.business}</td>
                    <td className="py-3.5 px-4 whitespace-nowrap">{inv.plan} ({inv.cycle})</td>
                    <td className="py-3.5 px-4 font-bold text-slate-900 tabular-nums whitespace-nowrap">
                      {formatINR(inv.amount)}
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap text-slate-600">
                      <div>Paid: {inv.date}</div>
                      {inv.dueDate && <div className="text-slate-400">Due: {inv.dueDate}</div>}
                    </td>
                    <td className="py-3.5 px-4 font-mono text-slate-600 whitespace-nowrap">
                      {inv.transactionRef || '—'}
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      {linkedProforma ? (
                        <button
                          type="button"
                          onClick={() => {
                            setEditingProforma(linkedProforma)
                            setProformaOpen(true)
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-brand-50 text-brand-700 border border-brand-200 font-semibold hover:bg-brand-100 cursor-pointer"
                        >
                          <FileText className="w-3 h-3" /> {linkedProforma.proformaNumber}
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            setEditingProforma({
                              id: `pi-${inv.id}-${Date.now()}`,
                              linkedInvoiceId: inv.id,
                              proformaNumber: `ASK/PI/${new Date().getFullYear()}/${String(proformas.length + 1).padStart(3, '0')}`,
                              date: new Date().toISOString().slice(0, 10),
                              heading: `${inv.plan.toUpperCase()} SUBSCRIPTION`,
                              projectTenantId: inv.tenantId || '',
                              customerName: inv.business,
                              billingAddress: '',
                              items: [{ description: `${inv.plan} Plan (${inv.cycle})`, amount: Number(inv.amount) || 0 }],
                              discount: 0,
                              taxName: 'GST',
                              taxPercent: 0,
                              note: inv.transactionRef ? `Ref: ${inv.transactionRef}` : '',
                              status: 'Draft',
                              companyOverride: { ...companySettings },
                            })
                            setProformaOpen(true)
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-dashed border-brand-300 text-brand-700 font-semibold hover:bg-brand-50 cursor-pointer"
                        >
                          <Plus className="w-3 h-3" /> Create Proforma
                        </button>
                      )}
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <Badge tone={inv.status === 'Paid' ? 'emerald' : inv.status === 'Trial' ? 'sky' : 'amber'}>
                        {inv.status}
                      </Badge>
                    </td>
                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      <Button
                        variant="secondary"
                        size="sm"
                        leftIcon={<Eye className="w-3.5 h-3.5" />}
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

        <div className="px-5 py-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
          <span>Showing {paged.length} of {filtered.length} invoice(s)</span>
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
