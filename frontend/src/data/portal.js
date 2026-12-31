export const SUPPORT_TOPICS = [
  {
    id: 'topic-bug',
    title: 'Production Bug & Error Report',
    category: 'Bug',
    priority: 'high',
    slaLabel: '4h SLA',
    channel: 'portal',
    description: 'Report crashes, payment failures, API timeouts, or unexpected errors.',
  },
  {
    id: 'topic-critical',
    title: 'Critical Outage / System Down',
    category: 'Bug',
    priority: 'critical',
    slaLabel: '2h SLA',
    channel: 'portal',
    description: 'Urgent production outages, login failures, or data sync blockage.',
  },
  {
    id: 'topic-query',
    title: 'General Support & How-To Query',
    category: 'Query',
    priority: 'medium',
    slaLabel: '24h SLA',
    channel: 'whatsapp',
    description: 'Questions about workflows, permissions, SLA rules, or onboarding.',
  },
  {
    id: 'topic-feature',
    title: 'Feature Request & Enhancement',
    category: 'Feature Request',
    priority: 'low',
    slaLabel: '48h SLA',
    channel: 'portal',
    description: 'Suggest new automations, reports, or portal improvements.',
  },
  {
    id: 'topic-billing',
    title: 'Subscription & Account Query',
    category: 'Query',
    priority: 'medium',
    slaLabel: '24h SLA',
    channel: 'whatsapp',
    description: 'Plan upgrades, seat limits, renewals, or account access help.',
  },
  {
    id: 'topic-portal',
    title: 'Portal & Account Access Help',
    category: 'Bug',
    priority: 'medium',
    slaLabel: '24h SLA',
    channel: 'portal',
    description: 'Troubleshoot portal login, ticket tracking, or notification alerts.',
  },
]

export const PORTAL_CATEGORIES = [
  { key: 'All', label: 'All' },
  { key: 'Bug', label: 'Bug' },
  { key: 'Query', label: 'Query' },
  { key: 'Feature Request', label: 'Feature Request' },
]

export const TICKET_PROCESS_STEPS = [
  { key: 'new', label: 'Raised' },
  { key: 'assigned', label: 'To Do' },
  { key: 'in_progress', label: 'In Progress' },
  { key: 'resolved', label: 'Review' },
  { key: 'closed', label: 'Complete' },
]

export const QUICK_KB_GUIDES = [
  {
    id: 'kb-1',
    badge: 'Quick Guide',
    title: 'How SLA Timers & Auto-Escalation Work',
    subtitle: 'Understand Critical (2h), High (4h), Medium (24h), and Low (48h) targets.',
    meta: '3 min read',
  },
  {
    id: 'kb-2',
    badge: 'Self-Service',
    title: 'Verifying Fixes & Reopening Tickets',
    subtitle: 'Approve completed resolutions or request rework with one click.',
    meta: '2 min read',
  },
]

export const SUPPORT_DESKS = [
  {
    name: 'Bengaluru HQ Support Desk',
    address: '748, 100 Feet Road, HAL 2nd Stage, Indiranagar, Bengaluru 560038',
    phone: '+91 80 4123 7890',
  },
  {
    name: 'Remote Escalation & DevOps Hub',
    address: '42, 80 Feet Road, 4th Block, Koramangala, Bengaluru 560034',
    phone: '+91 80 4199 5500',
  },
]

export const ASSISTANT_TRANSLATIONS = {
  en: {
    welcomeTitle: 'Welcome to AskEva Support!',
    welcomeBody: 'How can I help you with your support tickets today?',
    suggestionsHeading: 'Suggestions',
    placeholder: "Find what you're looking for",
    askBtn: 'Ask',
    suggestions: [
      'How do I create a new ticket?',
      'Check my latest ticket status',
      'How do I verify or reopen a ticket?',
    ],
  },
  ta: {
    welcomeTitle: 'AskEva ஆதரவிற்கு வரவேற்கிறோம்!',
    welcomeBody: 'உங்கள் டிக்கெட்டுகள் தொடர்பாக நான் எவ்வாறு உதவ முடியும்?',
    suggestionsHeading: 'பரிந்துரைகள்',
    placeholder: 'உங்கள் கேள்வியை இங்கே உள்ளிடவும்',
    askBtn: 'கேள்',
    suggestions: [
      'How do I create a new ticket?',
      'Check my latest ticket status',
      'How do I verify or reopen a ticket?',
    ],
  },
  hi: {
    welcomeTitle: 'AskEva सपोर्ट में आपका स्वागत है!',
    welcomeBody: 'मैं आपके सपोर्ट टिकट में आज किस तरह मदद कर सकती हूँ?',
    suggestionsHeading: 'सुझाव',
    placeholder: 'अपना प्रश्न यहाँ लिखें',
    askBtn: 'पूछें',
    suggestions: [
      'How do I create a new ticket?',
      'Check my latest ticket status',
      'How do I verify or reopen a ticket?',
    ],
  },
}
