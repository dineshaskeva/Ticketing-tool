import { useMemo, useState } from 'react'
import { DollarSign, Download, Eye, FileText, Search, TrendingUp } from 'lucide-react'
import { Badge, Button, Modal } from '@/components/ui'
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

  const stats = useMemo(() => {
    const active = tenants.filter((t) => t.status === 'active')
    const mrr = active.reduce((sum, t) => {
      const p = plans.find((x) => x.id === t.planId)
      return sum + (p?.monthlyPrice || 0)
    }, 0)
    const collected = invoices
      .filter((i) => i.status === 'Paid')
      .reduce((sum, i) => sum + (Number(i.amount) || 0), 0)
    return { mrr, arr: mrr * 12, collected }
  }, [tenants, plans, invoices])

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return invoices.filter((inv) => {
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

        <Button variant="secondary" size="sm" leftIcon={<Download className="w-4 h-4" />} onClick={handleExport}>
          Export CSV
        </Button>
      </div>

      {/* 3 Revenue Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-5 space-y-2">
          <div className="flex items-start justify-between">
            <span className="text-xs font-semibold text-slate-600">Current MRR</span>
            <span className="w-9 h-9 rounded-xl bg-emerald-50 border border-emerald-100 text-emerald-600 flex items-center justify-center">
              <DollarSign className="w-4 h-4" />
            </span>
          </div>
          <div className="text-2xl font-bold text-slate-900 tabular-nums">{formatINR(stats.mrr)}</div>
          <div className="text-xs text-slate-500">Active paid subscriptions</div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-5 space-y-2">
          <div className="flex items-start justify-between">
            <span className="text-xs font-semibold text-slate-600">Projected ARR</span>
            <span className="w-9 h-9 rounded-xl bg-sky-50 border border-sky-100 text-sky-600 flex items-center justify-center">
              <TrendingUp className="w-4 h-4" />
            </span>
          </div>
          <div className="text-2xl font-bold text-slate-900 tabular-nums">{formatINR(stats.arr)}</div>
          <div className="text-xs text-slate-500">Annualized recurring revenue</div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-5 space-y-2">
          <div className="flex items-start justify-between">
            <span className="text-xs font-semibold text-slate-600">Verified Revenue Collected</span>
            <span className="w-9 h-9 rounded-xl bg-emerald-50 border border-emerald-100 text-emerald-600 flex items-center justify-center">
              <FileText className="w-4 h-4" />
            </span>
          </div>
          <div className="text-2xl font-bold text-slate-900 tabular-nums">{formatINR(stats.collected)}</div>
          <div className="text-xs text-slate-500">From verified paid invoices</div>
        </div>
      </div>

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
          <option value="Trial">Trial</option>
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
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {paged.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-10 text-center text-slate-500">
                    No billing records found.
                  </td>
                </tr>
              ) : (
                paged.map((inv) => (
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
                ))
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

      {/* View Invoice Modal */}
      <Modal
        open={Boolean(viewInvoice)}
        onClose={() => setViewInvoice(null)}
        title={viewInvoice ? `Invoice ${viewInvoice.id}` : ''}
      >
        {viewInvoice && (
          <div className="space-y-3 text-xs">
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
              <div className="flex justify-between"><span className="text-slate-500">Business:</span><strong>{viewInvoice.business}</strong></div>
              <div className="flex justify-between"><span className="text-slate-500">Plan:</span><strong>{viewInvoice.plan} ({viewInvoice.cycle})</strong></div>
              <div className="flex justify-between"><span className="text-slate-500">Amount:</span><strong>{formatINR(viewInvoice.amount)}</strong></div>
              <div className="flex justify-between"><span className="text-slate-500">Payment Date:</span><strong>{viewInvoice.date}</strong></div>
              <div className="flex justify-between"><span className="text-slate-500">Due Date:</span><strong>{viewInvoice.dueDate || '—'}</strong></div>
              <div className="flex justify-between"><span className="text-slate-500">Transaction Ref:</span><strong className="font-mono">{viewInvoice.transactionRef || '—'}</strong></div>
              <div className="flex justify-between"><span className="text-slate-500">Status:</span><Badge tone={viewInvoice.status === 'Paid' ? 'emerald' : 'sky'}>{viewInvoice.status}</Badge></div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  )
}
