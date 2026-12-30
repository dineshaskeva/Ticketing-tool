import { useEffect, useMemo, useState } from 'react'
import {
  Bar,
  CartesianGrid,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Tooltip as RechartsTooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { ArrowDownRight, ArrowUpRight, Clock, Download, Plus, Wallet } from 'lucide-react'
import {
  Badge,
  Button,
  DataTable,
  Drawer,
  Input,
  Select,
  SkeletonCard,
  StatCard,
} from '@/components/ui'
import { useAuthStore } from '@/store/authStore'
import { useFinanceStore } from '@/store/financeStore'
import { exportToCsv, formatDate, formatINR } from '@/utils/helpers/formatters'

export default function CompanyFinancePage() {
  const currentUser = useAuthStore((s) => s.currentUser)
  const companyFinanceMap = useFinanceStore((s) => s.companyFinance)
  const addCompanyTransaction = useFinanceStore((s) => s.addCompanyTransaction)

  const [loading, setLoading] = useState(true)
  const [period, setPeriod] = useState('12M')
  const [typeFilter, setTypeFilter] = useState('')
  const [drawerOpen, setDrawerOpen] = useState(false)

  // Add transaction form
  const [txType, setTxType] = useState('income')
  const [txDesc, setTxDesc] = useState('')
  const [txCategory, setTxCategory] = useState('Client Retainer')
  const [txAmount, setTxAmount] = useState('')
  const [txStatus, setTxStatus] = useState('completed')

  useEffect(() => {
    const timer = setTimeout(() => setLoading(false), 400)
    return () => clearTimeout(timer)
  }, [])

  const financeData = useMemo(() => {
    const fallback = {
      monthly: companyFinanceMap['comp-nexora']?.monthly || [],
      transactions: [],
    }
    return companyFinanceMap[currentUser?.companyId] || fallback
  }, [companyFinanceMap, currentUser?.companyId])

  const chartData = useMemo(() => {
    const sliceCount = period === '6M' ? 6 : 12
    return financeData.monthly.slice(-sliceCount).map((m) => ({
      ...m,
      net: m.income - m.expense,
    }))
  }, [financeData.monthly, period])

  const kpis = useMemo(() => {
    const totalIncome = chartData.reduce((sum, m) => sum + m.income, 0)
    const totalExpense = chartData.reduce((sum, m) => sum + m.expense, 0)
    const netProfit = totalIncome - totalExpense
    const pending = financeData.transactions
      .filter((t) => t.status === 'pending')
      .reduce((sum, t) => sum + t.amount, 0)
    return { totalIncome, totalExpense, netProfit, pending }
  }, [chartData, financeData.transactions])

  const filteredTransactions = useMemo(() => {
    if (!typeFilter) return financeData.transactions
    if (typeFilter === 'pending') {
      return financeData.transactions.filter((t) => t.status === 'pending')
    }
    return financeData.transactions.filter((t) => t.type === typeFilter)
  }, [financeData.transactions, typeFilter])

  const handleAddTx = (e) => {
    e.preventDefault()
    if (!txDesc.trim() || !txAmount || Number(txAmount) <= 0) return
    addCompanyTransaction(currentUser.companyId, {
      description: txDesc,
      type: txType,
      category: txCategory,
      amount: Number(txAmount),
      status: txStatus,
    })
    setDrawerOpen(false)
    setTxDesc('')
    setTxAmount('')
  }

  const handleExportCsv = () => {
    const rows = filteredTransactions.map((t) => ({
      ID: t.id,
      Date: formatDate(t.date),
      Description: t.description,
      Category: t.category,
      Type: t.type,
      Status: t.status,
      AmountINR: t.amount,
    }))
    exportToCsv('company-finance-transactions.csv', rows)
  }

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <SkeletonCard />
          <SkeletonCard />
          <SkeletonCard />
          <SkeletonCard />
        </div>
        <div className="h-80 bg-white rounded-xl border border-slate-200 animate-pulse" />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold text-slate-900">Company Finance</h1>
          <p className="text-sm text-slate-600 mt-0.5">
            Track your organization's support retainers, operational expenses, and net cashflow.
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <Button
            variant="secondary"
            leftIcon={<Download className="w-4 h-4" />}
            onClick={handleExportCsv}
          >
            Export CSV
          </Button>
          <Button leftIcon={<Plus className="w-4 h-4" />} onClick={() => setDrawerOpen(true)}>
            Add Transaction
          </Button>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title={`Income (${period})`}
          value={kpis.totalIncome}
          formatter={formatINR}
          icon={<ArrowUpRight className="w-5 h-5" />}
          tone="emerald"
          index={0}
        />
        <StatCard
          title={`Expense (${period})`}
          value={kpis.totalExpense}
          formatter={formatINR}
          icon={<ArrowDownRight className="w-5 h-5" />}
          tone="rose"
          index={1}
        />
        <StatCard
          title="Net Profit"
          value={kpis.netProfit}
          formatter={formatINR}
          icon={<Wallet className="w-5 h-5" />}
          tone="indigo"
          index={2}
        />
        <StatCard
          title="Pending Settlements"
          value={kpis.pending}
          formatter={formatINR}
          icon={<Clock className="w-5 h-5" />}
          tone="amber"
          index={3}
        />
      </div>

      {/* Bar + Line Chart */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Income, Expense & Net Profit
            </h2>
            <p className="text-xs text-slate-500">Monthly cashflow breakdown in INR</p>
          </div>
          <Select
            className="w-32 h-9 text-xs"
            value={period}
            onChange={(e) => setPeriod(e.target.value)}
            options={[
              { value: '6M', label: 'Last 6 Months' },
              { value: '12M', label: 'Last 12 Months' },
            ]}
          />
        </div>

        <div className="h-80 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={chartData} margin={{ top: 10, right: 12, left: 10, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
              <XAxis dataKey="month" tick={{ fontSize: 12, fill: '#64748B' }} tickLine={false} axisLine={false} />
              <YAxis
                tick={{ fontSize: 11, fill: '#64748B' }}
                tickLine={false}
                axisLine={false}
                tickFormatter={(v) => `₹${Math.round(v / 100000)}L`}
              />
              <RechartsTooltip
                formatter={(value, name) => [formatINR(value), name]}
                contentStyle={{
                  borderRadius: '10px',
                  border: '1px solid #E2E8F0',
                  fontSize: '12px',
                }}
              />
              <Bar dataKey="income" name="Income" fill="#10B981" radius={[6, 6, 0, 0]} maxBarSize={26} />
              <Bar dataKey="expense" name="Expense" fill="#F43F5E" radius={[6, 6, 0, 0]} maxBarSize={26} />
              <Line
                type="monotone"
                dataKey="net"
                name="Net Profit"
                stroke="#16A34A"
                strokeWidth={2.5}
                dot={{ r: 3, fill: '#16A34A' }}
              />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Transactions Table */}
      <DataTable
        data={filteredTransactions}
        searchKeys={['description', 'category', 'type']}
        searchPlaceholder="Search transactions..."
        filtersSlot={
          <Select
            className="w-40 h-9 text-xs"
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            placeholder="All Types"
            options={[
              { value: 'income', label: 'Income' },
              { value: 'expense', label: 'Expense' },
              { value: 'pending', label: 'Pending Only' },
            ]}
          />
        }
        columns={[
          {
            key: 'date',
            label: 'Date',
            sortable: true,
            render: (t) => <span className="text-xs text-slate-500">{formatDate(t.date)}</span>,
          },
          {
            key: 'description',
            label: 'Description',
            sortable: true,
            className: 'font-medium text-slate-900',
          },
          { key: 'category', label: 'Category', sortable: true },
          {
            key: 'type',
            label: 'Type',
            render: (t) => (
              <Badge tone={t.type === 'income' ? 'emerald' : 'rose'}>
                {t.type === 'income' ? 'Income' : 'Expense'}
              </Badge>
            ),
          },
          {
            key: 'status',
            label: 'Status',
            render: (t) => (
              <Badge tone={t.status === 'completed' ? 'sky' : 'amber'} dot>
                {t.status === 'completed' ? 'Completed' : 'Pending'}
              </Badge>
            ),
          },
          {
            key: 'amount',
            label: 'Amount',
            sortable: true,
            render: (t) => (
              <span
                className={`font-semibold tabular-nums ${
                  t.type === 'income' ? 'text-emerald-700' : 'text-rose-700'
                }`}
              >
                {t.type === 'income' ? '+' : '-'}
                {formatINR(t.amount)}
              </span>
            ),
          },
        ]}
      />

      {/* Add Transaction Drawer */}
      <Drawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        title="Add Company Transaction"
        subtitle="Record client retainer income or operational expenditure"
        size="md"
        footer={
          <>
            <Button variant="secondary" onClick={() => setDrawerOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" form="add-tx-form">
              Save Transaction
            </Button>
          </>
        }
      >
        <form id="add-tx-form" onSubmit={handleAddTx} className="space-y-4">
          <Select
            label="Transaction Type"
            value={txType}
            onChange={(e) => setTxType(e.target.value)}
            options={[
              { value: 'income', label: 'Income' },
              { value: 'expense', label: 'Expense' },
            ]}
          />
          <Input
            label="Description"
            placeholder="e.g., BrightRetail Monthly Support Retainer"
            value={txDesc}
            onChange={(e) => setTxDesc(e.target.value)}
            required
          />
          <Select
            label="Category"
            value={txCategory}
            onChange={(e) => setTxCategory(e.target.value)}
            options={[
              'Client Retainer',
              'Project Fee',
              'Consulting',
              'Operations',
              'Infrastructure',
              'Facilities',
              'Telecom & API',
              'Software Tools',
            ]}
          />
          <Input
            label="Amount (INR)"
            type="number"
            min="1"
            placeholder="50000"
            value={txAmount}
            onChange={(e) => setTxAmount(e.target.value)}
            required
          />
          <Select
            label="Settlement Status"
            value={txStatus}
            onChange={(e) => setTxStatus(e.target.value)}
            options={[
              { value: 'completed', label: 'Completed' },
              { value: 'pending', label: 'Pending' },
            ]}
          />
        </form>
      </Drawer>
    </div>
  )
}
