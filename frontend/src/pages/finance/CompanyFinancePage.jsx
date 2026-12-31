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
  Form,
  Input,
  Select,
  SkeletonCard,
  StatCard,
} from '@/components/elements'
import { useDispatch, useSelector } from 'react-redux'
import { addCompanyTransaction } from '@/redux/slices/financeSlice'
import { exportToCsv, formatDate, formatINR } from '@/utils/helpers/formatters'

export default function CompanyFinancePage() {
  const dispatch = useDispatch()
  const currentUser = useSelector((s) => s.auth.currentUser)
  const companyFinanceMap = useSelector((s) => s.finance.companyFinance)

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
    dispatch(addCompanyTransaction(currentUser.companyId, {
      description: txDesc,
      type: txType,
      category: txCategory,
      amount: Number(txAmount),
      status: txStatus,
    }))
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
      <div className="stack-xl">
        <div className="grid-1 gap-4 stat-grid">
          <SkeletonCard />
          <SkeletonCard />
          <SkeletonCard />
          <SkeletonCard />
        </div>
        <div className="rounded-3-border bg-surface company-finance-box" />
      </div>
    )
  }

  return (
    <div className="stack-xl">
      {/* Header */}
      <div className="stack-column-gap-4 between page-header-center">
        <div>
          <h1 className="page-title-small">Company Finance</h1>
          <p className="text-body mt-0-5-secondary">
            Track your organization's support retainers, operational expenses, and net cashflow.
          </p>
        </div>
        <div className="row gap-2-5">
          <Button
            variant="secondary"
            leftIcon={<Download className="icon-md" />}
            onClick={handleExportCsv}
          >
            Export CSV
          </Button>
          <Button leftIcon={<Plus className="icon-md" />} onClick={() => setDrawerOpen(true)}>
            Add Transaction
          </Button>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid-1 gap-4 stat-grid">
        <StatCard
          title={`Income (${period})`}
          value={kpis.totalIncome}
          formatter={formatINR}
          icon={<ArrowUpRight className="icon-lg" />}
          tone="emerald"
          index={0}
        />
        <StatCard
          title={`Expense (${period})`}
          value={kpis.totalExpense}
          formatter={formatINR}
          icon={<ArrowDownRight className="icon-lg" />}
          tone="rose"
          index={1}
        />
        <StatCard
          title="Net Profit"
          value={kpis.netProfit}
          formatter={formatINR}
          icon={<Wallet className="icon-lg" />}
          tone="indigo"
          index={2}
        />
        <StatCard
          title="Pending Settlements"
          value={kpis.pending}
          formatter={formatINR}
          icon={<Clock className="icon-lg" />}
          tone="amber"
          index={3}
        />
      </div>

      {/* Bar + Line Chart */}
      <div className="stack-md card-p-6">
        <div className="between gap-3 stack-column page-header-compact">
          <div>
            <h2 className="text-large text-semibold text-strong-2">
              Income, Expense & Net Profit
            </h2>
            <p className="text-small text-muted">Monthly cashflow breakdown in INR</p>
          </div>
          <Select
            className="company-finance-period-select"
            value={period}
            onChange={(e) => setPeriod(e.target.value)}
            options={[
              { value: '6M', label: 'Last 6 Months' },
              { value: '12M', label: 'Last 12 Months' },
            ]}
          />
        </div>

        <div className="full-width company-finance-block">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={chartData} margin={{ top: 10, right: 12, left: 10, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
              <XAxis dataKey="month" tick={{ fontSize: 12, fill: 'var(--text-muted)' }} tickLine={false} axisLine={false} />
              <YAxis
                tick={{ fontSize: 11, fill: 'var(--text-muted)' }}
                tickLine={false}
                axisLine={false}
                tickFormatter={(v) => `₹${Math.round(v / 100000)}L`}
              />
              <RechartsTooltip
                formatter={(value, name) => [formatINR(value), name]}
                contentStyle={{
                  borderRadius: '10px',
                  border: '1px solid var(--border)',
                  fontSize: '12px',
                }}
              />
              <Bar dataKey="income" name="Income" fill="var(--success)" radius={[6, 6, 0, 0]} maxBarSize={26} />
              <Bar dataKey="expense" name="Expense" fill="var(--danger)" radius={[6, 6, 0, 0]} maxBarSize={26} />
              <Line
                type="monotone"
                dataKey="net"
                name="Net Profit"
                stroke="var(--green-600)"
                strokeWidth={2.5}
                dot={{ r: 3, fill: 'var(--green-600)' }}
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
            className="company-finance-types-select"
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
            render: (t) => <span className="text-small text-muted">{formatDate(t.date)}</span>,
          },
          {
            key: 'description',
            label: 'Description',
            sortable: true,
            className: 'text-medium-weight-strong',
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
                className={`company-finance-label ${
                  t.type === 'income' ? 'text-success-dark' : 'text-danger-dark'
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
        <Form id="add-tx-form" onSubmit={handleAddTx} className="stack-md">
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
        </Form>
      </Drawer>
    </div>
  )
}
