import { hoursAgoIso } from '@/utils/helpers/seedDates'

export const SEED_LEADS = [
  {
    id: 'lead-1',
    company: 'NovaHealth Diagnostics',
    contactName: 'Dr. Kavita Rao',
    email: 'kavita@novahealth.in',
    phone: '+91 98455 10293',
    stage: 'Qualified',
    estimatedAgents: 12,
    createdAt: hoursAgoIso(36),
  },
]

export const SEED_PLATFORM_FINANCE = {
  mrrHistory: [
    { month: 'Jul', revenue: 9999, expenses: 3200 },
    { month: 'Aug', revenue: 11498, expenses: 3400 },
    { month: 'Sep', revenue: 11498, expenses: 3500 },
    { month: 'Oct', revenue: 11498, expenses: 3600 },
    { month: 'Nov', revenue: 11498, expenses: 3800 },
    { month: 'Dec', revenue: 15497, expenses: 4100 },
  ],
  invoices: [],
  payoutAccounts: [
    { id: 'po-1', bankName: 'HDFC Bank Corporate', accountMasked: 'XXXX-4821', ifsc: 'HDFC0000240', primary: true },
  ],
}

export const SEED_COMPANY_FINANCE = {
  'comp-abc': {
    monthly: [
      { month: 'Jul', income: 120000, expenses: 42000 },
      { month: 'Aug', income: 135000, expenses: 45000 },
      { month: 'Sep', income: 142000, expenses: 47500 },
      { month: 'Oct', income: 150000, expenses: 49000 },
      { month: 'Nov', income: 158000, expenses: 51000 },
      { month: 'Dec', income: 165000, expenses: 52500 },
    ],
    transactions: [
      { id: 'cfin-1', description: 'Enterprise Retainer — BrightRetail India', category: 'Client Retainer', amount: 85000, type: 'income', status: 'completed', date: hoursAgoIso(72).slice(0, 10) },
      { id: 'cfin-2', description: 'Support Cloud Telephony Credits', category: 'Infrastructure', amount: 4500, type: 'expense', status: 'completed', date: hoursAgoIso(48).slice(0, 10) },
      { id: 'cfin-3', description: 'WhatsApp Business API Top-up', category: 'Channels', amount: 3200, type: 'expense', status: 'completed', date: hoursAgoIso(24).slice(0, 10) },
    ],
  },
  'comp-verve': {
    monthly: [
      { month: 'Jul', income: 210000, expenses: 68000 },
      { month: 'Aug', income: 225000, expenses: 71000 },
      { month: 'Sep', income: 230000, expenses: 72500 },
      { month: 'Oct', income: 245000, expenses: 74000 },
      { month: 'Nov', income: 252000, expenses: 76000 },
      { month: 'Dec', income: 268000, expenses: 79000 },
    ],
    transactions: [
      { id: 'cfin-4', description: 'Fleet Support SLA Retainer — SwiftCargo', category: 'Client Retainer', amount: 140000, type: 'income', status: 'completed', date: '2026-12-05' },
      { id: 'cfin-5', description: 'AskEva Enterprise Monthly License', category: 'SaaS Subscription', amount: 9999, type: 'expense', status: 'completed', date: '2026-12-11' },
    ],
  },
  'comp-zenith': {
    monthly: [
      { month: 'Sep', income: 85000, expenses: 29000 },
      { month: 'Oct', income: 92000, expenses: 31000 },
      { month: 'Nov', income: 98000, expenses: 32500 },
      { month: 'Dec', income: 105000, expenses: 34000 },
    ],
    transactions: [
      { id: 'cfin-6', description: 'AskEva Starter Annual Plan', category: 'SaaS Subscription', amount: 14990, type: 'expense', status: 'completed', date: '2026-12-15' },
    ],
  },
}
