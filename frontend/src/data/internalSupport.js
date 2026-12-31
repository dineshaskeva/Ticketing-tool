import { hoursAgoIso as hoursAgo } from '@/utils/helpers/seedDates'

export const INTERNAL_STATUSES = ['New', 'To Do', 'In Progress', 'On Hold', 'Resolved', 'Closed']

export const INTERNAL_PRIORITIES = ['Critical', 'High', 'Medium', 'Low']

export const INTERNAL_SOURCES = ['Website', 'Email', 'Phone', 'WhatsApp']

export const INTERNAL_CATEGORIES = ['Technical Bug', 'Account & Billing', 'Integration', 'Onboarding', 'Feature Query']

export const SEED_INTERNAL_PRODUCTS = [
  {
    id: 'prod-1',
    name: 'AskEva WhatsApp Marketing Suite',
    websiteUrl: 'https://askeva.io/whatsapp',
    description: 'Broadcast campaigns, template approvals, and automated chat flows.',
    assignedTeam: 'ASKEVA Web & WhatsApp',
    status: 'active',
    createdAt: hoursAgo(720),
  },
  {
    id: 'prod-2',
    name: 'AskEva Cloud API & Webhooks',
    websiteUrl: 'https://developers.askeva.io',
    description: 'Developer REST APIs, webhook delivery, and OAuth apps.',
    assignedTeam: 'ASKEVA Cloud & API',
    status: 'active',
    createdAt: hoursAgo(600),
  },
  {
    id: 'prod-3',
    name: 'AskEva CRM & Lead Hub',
    websiteUrl: 'https://crm.askeva.io',
    description: 'Lead capture forms, Meta Lead Ads sync, and pipeline automation.',
    assignedTeam: 'ASKEVA Product Enquiries',
    status: 'active',
    createdAt: hoursAgo(480),
  },
]

export const SEED_INTERNAL_CUSTOMERS = [
  {
    id: 'icus-1',
    name: 'Meenakshi Sundaram',
    email: 'meenakshi@freshmart.in',
    phone: '+91 98400 55101',
    companyName: 'FreshMart Retail',
    productId: 'prod-1',
    status: 'active',
    createdAt: hoursAgo(240),
  },
  {
    id: 'icus-2',
    name: 'Rohan Deshpande',
    email: 'rohan@paygrid.in',
    phone: '+91 98220 66202',
    companyName: 'PayGrid FinTech',
    productId: 'prod-2',
    status: 'active',
    createdAt: hoursAgo(120),
  },
  {
    id: 'icus-3',
    name: 'Kavita Krishnan',
    email: 'kavita@medpluscare.in',
    phone: '+91 98450 77303',
    companyName: 'MedPlus Care',
    productId: 'prod-3',
    status: 'active',
    createdAt: hoursAgo(96),
  },
  {
    id: 'icus-4',
    name: 'Arvind Swaminathan',
    email: 'arvind@eduspark.in',
    phone: '+91 98100 88404',
    companyName: 'EduSpark Academy',
    productId: 'prod-1',
    status: 'active',
    createdAt: hoursAgo(72),
  },
]

export const SEED_INTERNAL_TICKETS = []

export const SEED_INTERNAL_MESSAGES = []

export const SEED_INTERNAL_ESCALATIONS = []

export const SEED_INTERNAL_NOTIFICATIONS = [
  {
    id: 'inotif-1',
    roleTarget: ['INTERNAL_SUPPORT_MANAGER'],
    userId: null,
    ticketId: null,
    title: 'Internal Customer Onboarded',
    message: 'MedPlus Care (AskEva CRM & Lead Hub) added to Internal Support directory.',
    read: false,
    createdAt: hoursAgo(4),
  },
  {
    id: 'inotif-2',
    roleTarget: ['INTERNAL_SUPPORT_L1'],
    userId: 'usr-int-l1-1',
    ticketId: null,
    title: 'Scheduled Customer Follow-up',
    message: 'Follow-up scheduled with MedPlus Care regarding Meta Lead Ads onboarding.',
    read: false,
    createdAt: hoursAgo(7),
  },
  {
    id: 'inotif-3',
    roleTarget: ['INTERNAL_SUPPORT_L2'],
    userId: 'usr-int-l2-1',
    ticketId: null,
    title: 'Product Documentation Updated',
    message: 'AskEva Cloud API & Webhooks sandbox OAuth guide updated.',
    read: false,
    createdAt: hoursAgo(5),
  },
]

export const SEED_INTERNAL_AUDIT = [
  {
    id: 'iaud-1',
    ticketId: null,
    actorName: 'Suresh Menon',
    actorRole: 'INTERNAL_SUPPORT_MANAGER',
    action: 'Onboarded internal customer FreshMart Retail',
    detail: 'Linked to AskEva WhatsApp Marketing Suite',
    createdAt: hoursAgo(12),
  },
  {
    id: 'iaud-2',
    ticketId: null,
    actorName: 'Suresh Menon',
    actorRole: 'INTERNAL_SUPPORT_MANAGER',
    action: 'Configured product AskEva CRM & Lead Hub',
    detail: 'Assigned to ASKEVA Product Enquiries team',
    createdAt: hoursAgo(8),
  },
]

export const SEED_INTERNAL_FOLLOWUPS = [
  {
    id: 'ifup-1',
    customerId: 'icus-3',
    ticketId: null,
    followUpDate: new Date(Date.now() - 86400000).toISOString().slice(0, 10),
    remarks: 'Confirm Meta Lead Ads phone normalization setup with Kavita (MedPlus Care).',
    actorName: 'Divya Nair',
    createdAt: hoursAgo(24),
  },
  {
    id: 'ifup-2',
    customerId: 'icus-1',
    ticketId: null,
    followUpDate: new Date().toISOString().slice(0, 10),
    remarks: 'Walk FreshMart team through recurring broadcast scheduler.',
    actorName: 'Suresh Menon',
    createdAt: hoursAgo(2),
  },
  {
    id: 'ifup-3',
    customerId: 'icus-2',
    ticketId: null,
    followUpDate: new Date(Date.now() + 2 * 86400000).toISOString().slice(0, 10),
    remarks: 'Review sandbox webhook rotation checklist with PayGrid FinTech.',
    actorName: 'Raghav Bhat',
    createdAt: hoursAgo(1),
  },
]
