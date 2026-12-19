import { useEffect, useMemo, useState } from 'react'
import {
  Area,
  AreaChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip as RechartsTooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { ArrowDownRight, ArrowUpRight, Download, Plus, TrendingUp, Wallet } from 'lucide-react'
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
import { useFinanceStore } from '@/store/financeStore'
import { exportToCsv, formatDate, formatINR } from '@/utils/formatters'

const DONUT_COLORS = ['#16A34A', '#0EA5E9', '#F59E0B', '#10B981']

export default function PlatformFinancePage() {
  const platformFinance = useFinanceStore((s) => s.platformFinance)
  const addPlatformExpense = useFinanceStore((s) => s.addPlatformExpense)

  const [loading, setLoading] = useState(true)
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [desc, setDesc] = useState('')
  const [category, setCategory] = useState('Cloud & Infra')
  const [amount, setAmount] = useState('')

  useEffect(() => {
    const timer = setTimeout(() => setLoading(false), 400)
    return () => clearTimeout(timer)
  }, [])

  const kpis = useMemo(() => {
    const totalRev = platformFinance.monthly.reduce((s, m) => s + m.revenue, 0)
    const totalExp = platformFinance.monthly.reduce((s, m) => s + m.expenses, 0)
    const netProfit = totalRev - totalExp
    const latestRev = platformFinance.monthly[platformFinance.monthly.length - 1]?.revenue || 0
    return { totalRev, totalExp, netProfit, arr: latestRev * 12 }
  }, [platformFinance.monthly])

  const handleAddExpense = (e) => {
    e.preventDefault()
    if (!desc.trim() || !amount || Number(amount) <= 0) return
    addPlatformExpense({ description: desc, category, amount: Number(amount) })
    setDrawerOpen(false)
    setDesc('')
    setAmount('')
  }

  const handleExport = () => {
    exportToCsv(
      'askeva-platform-finance.csv',
      platformFinance.transactions.map((t) => ({
        ID: t.id,
        Date: formatDate(t.date),
        Description: t.description,
        Category: t.category,
        Type: t.type,
        Status: t.status,
        AmountINR: t.amount,
      }))
    )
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
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold text-slate-900">Platform Finance</h1>
          <p className="text-sm text-slate-600 mt-0.5">
            AskEva SaaS subscription revenue, infrastructure costs, and operating cashflow.
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <Button variant="secondary" leftIcon={<Download className="w-4 h-4" />} onClick={handleExport}>
            Export CSV
          </Button>
          <Button leftIcon={<Plus className="w-4 h-4" />} onClick={() => setDrawerOpen(true)}>
            Add Expense
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Annual Revenue (12M)"
          value={kpis.totalRev}
          formatter={formatINR}
          icon={<ArrowUpRight className="w-5 h-5" />}
          tone="emerald"
          index={0}
        />
        <StatCard
          title="Operating Expenses"
          value={kpis.totalExp}
          formatter={formatINR}
          icon={<ArrowDownRight className="w-5 h-5" />}
          tone="rose"
          index={1}
        />
        <StatCard
          title="Platform Net Profit"
          value={kpis.netProfit}
          formatter={formatINR}
          icon={<Wallet className="w-5 h-5" />}
          tone="indigo"
          index={2}
        />
        <StatCard
          title="Run-rate ARR"
          value={kpis.arr}
          formatter={formatINR}
          icon={<TrendingUp className="w-5 h-5" />}
          tone="sky"
          index={3}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 bg-white rounded-xl border border-slate-200 shadow-sm p-6">
          <h2 className="text-base font-semibold text-slate-900">Monthly Revenue vs Expense</h2>
          <p className="text-xs text-slate-500 mb-4">12-month SaaS platform trend (INR)</p>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={platformFinance.monthly} margin={{ top: 8, right: 12, left: 6, bottom: 0 }}>
                <defs>
                  <linearGradient id="platRev" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10B981" stopOpacity={0.22} />
                    <stop offset="95%" stopColor="#10B981" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="platExp" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#F43F5E" stopOpacity={0.18} />
                    <stop offset="95%" stopColor="#F43F5E" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#64748B' }} tickLine={false} axisLine={false} />
                <YAxis
                  tick={{ fontSize: 11, fill: '#64748B' }}
                  tickLine={false}
                  axisLine={false}
                  tickFormatter={(v) => `₹${Math.round(v / 100000)}L`}
                />
                <RechartsTooltip
                  formatter={(v, name) => [formatINR(v), name]}
                  contentStyle={{ borderRadius: '10px', border: '1px solid #E2E8F0', fontSize: '12px' }}
                />
                <Area type="monotone" dataKey="revenue" name="Revenue" stroke="#10B981" strokeWidth={2} fill="url(#platRev)" />
                <Area type="monotone" dataKey="expenses" name="Expenses" stroke="#F43F5E" strokeWidth={2} fill="url(#platExp)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-4 bg-white rounded-xl border border-slate-200 shadow-sm p-6 flex flex-col">
          <h2 className="text-base font-semibold text-slate-900">Expense Breakdown</h2>
          <p className="text-xs text-slate-500 mb-2">Monthly cost allocation</p>
          <div className="h-52 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={platformFinance.expenseCategories}
                  dataKey="value"
                  nameKey="name"
                  innerRadius={50}
                  outerRadius={76}
                  paddingAngle={3}
                >
                  {platformFinance.expenseCategories.map((c, idx) => (
                    <Cell key={c.name} fill={DONUT_COLORS[idx % DONUT_COLORS.length]} />
                  ))}
                </Pie>
                <RechartsTooltip
                  formatter={(v) => formatINR(v)}
                  contentStyle={{ borderRadius: '10px', border: '1px solid #E2E8F0', fontSize: '12px' }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="space-y-1.5 mt-auto pt-2">
            {platformFinance.expenseCategories.map((c, idx) => (
              <div key={c.name} className="flex items-center justify-between text-xs">
                <span className="flex items-center gap-2 text-slate-600">
                  <span
                    className="w-2.5 h-2.5 rounded-full"
                    style={{ backgroundColor: DONUT_COLORS[idx % DONUT_COLORS.length] }}
                  />
                  {c.name}
                </span>
                <span className="font-semibold text-slate-900 tabular-nums">{formatINR(c.value)}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <DataTable
        data={platformFinance.transactions}
        searchKeys={['description', 'category', 'type']}
        searchPlaceholder="Search platform ledger..."
        columns={[
          {
            key: 'date',
            label: 'Date',
            sortable: true,
            render: (t) => <span className="text-xs text-slate-500">{formatDate(t.date)}</span>,
          },
          { key: 'description', label: 'Description', sortable: true, className: 'font-medium text-slate-900' },
          { key: 'category', label: 'Category', sortable: true },
          {
            key: 'type',
            label: 'Type',
            render: (t) => (
              <Badge tone={t.type === 'income' ? 'emerald' : 'rose'}>
                {t.type === 'income' ? 'Subscription' : 'Expense'}
              </Badge>
            ),
          },
          {
            key: 'status',
            label: 'Status',
            render: (t) => (
              <Badge tone={t.status === 'completed' ? 'sky' : 'amber'} dot>
                {t.status}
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

      <Drawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        title="Add Platform Expense"
        subtitle="Record AskEva infrastructure, payroll, or compliance expenditure"
        size="md"
        footer={
          <>
            <Button variant="secondary" onClick={() => setDrawerOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" form="add-plat-exp-form">
              Save Expense
            </Button>
          </>
        }
      >
        <form id="add-plat-exp-form" onSubmit={handleAddExpense} className="space-y-4">
          <Input
            label="Description"
            placeholder="e.g., Cloudflare Enterprise WAF"
            value={desc}
            onChange={(e) => setDesc(e.target.value)}
            required
          />
          <Select
            label="Category"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            options={['Cloud & Infra', 'Engineering Payroll', 'Sales & Marketing', 'SaaS & Compliance']}
          />
          <Input
            label="Amount (INR)"
            type="number"
            min="1"
            placeholder="25000"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            required
          />
        </form>
      </Drawer>
    </div>
  )
}
