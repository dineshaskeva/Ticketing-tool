export const SEED_CANNED_REPLIES = [
  {
    id: 'cr-1',
    companyId: 'comp-abc',
    title: 'Initial Investigation Started',
    category: 'General',
    body: 'Hi {{customerName}},\n\nThank you for your patience. We have started investigating {{ticketId}} and will share an update shortly.',
  },
  {
    id: 'cr-2',
    companyId: 'comp-abc',
    title: 'Requesting Console Logs',
    category: 'Bug',
    body: 'Hi {{customerName}},\n\nTo help us pinpoint the issue in {{ticketId}}, could you please share a screenshot of the browser Console/Network tab?',
  },
  {
    id: 'cr-3',
    companyId: 'comp-abc',
    title: 'Resolution & Verification Check',
    category: 'Resolved',
    body: 'Hi {{customerName}},\n\nThe fix for {{ticketId}} is now live. Please verify on your end and approve the fix or reply if anything remains.',
  },
]

export const SEED_KB_ARTICLES = [
  {
    id: 'kb-1',
    companyId: 'comp-abc',
    title: 'Troubleshooting UPI Webhook 502 Timeouts & Retry Policy',
    category: 'Payments & Webhooks',
    readTime: '3 min read',
    tags: ['webhook', '502', 'upi', 'payments', 'timeout'],
    summary: 'Verify SSL handshake and configure exponential retry backoff.',
    body: 'If your UPI payment webhooks return intermittent 502 Bad Gateway responses, verify your endpoint responds within 5 seconds before deferring heavy database work to an async queue.',
  },
  {
    id: 'kb-2',
    companyId: 'comp-abc',
    title: 'Configuring Okta SAML 2.0 SSO Audience URI & Entity ID',
    category: 'Authentication & SSO',
    readTime: '4 min read',
    tags: ['sso', 'saml', 'okta', 'login', 'auth'],
    summary: 'Fix "Invalid Assertion Audience" errors when provisioning new Okta user groups.',
    body: 'Ensure your Okta SAML App Audience URI matches your AskEva tenant slug without a trailing slash.',
  },
  {
    id: 'kb-3',
    companyId: 'comp-abc',
    title: 'Exporting UTF-8 GST & INR CSV Reports for Microsoft Excel',
    category: 'Billing & Exports',
    readTime: '2 min read',
    tags: ['csv', 'excel', 'gst', 'pdf', 'export', 'inr'],
    summary: 'Ensure Indian Rupee symbols and GST line items render cleanly without encoding artifacts.',
    body: 'All AskEva CSV exports include a UTF-8 BOM header by default.',
  },
]

export const SEED_MACROS = [
  {
    id: 'mac-1',
    companyId: 'comp-abc',
    title: 'Acknowledge & Move to In Progress',
    replyBody: 'Hi {{customer_name}}, we have reviewed {{ticket_id}} and actively started troubleshooting. We will keep you posted shortly.',
    targetStatus: 'in_progress',
    addTag: 'triaged',
  },
  {
    id: 'mac-2',
    companyId: 'comp-abc',
    title: 'Request Customer Logs & Put On Hold',
    replyBody: 'Hi {{customer_name}}, could you please share the console/network logs for {{ticket_id}}? Placing this ticket on hold until we hear back.',
    targetStatus: 'on_hold',
    addTag: 'awaiting-logs',
  },
  {
    id: 'mac-3',
    companyId: 'comp-abc',
    title: 'Confirm Fix & Send for Review',
    replyBody: 'Hi {{customer_name}}, the fix for {{ticket_id}} is now deployed! Please verify on your end and approve or reply if anything remains.',
    targetStatus: 'resolved',
    addTag: 'fix-deployed',
  },
]

export const SEED_BUSINESS_HOURS = [
  {
    id: 'bh-1',
    name: 'India Standard Support (Mon–Sat)',
    timezone: 'Asia/Kolkata (IST)',
    isDefault: true,
    days: {
      Mon: [{ start: '09:00', end: '18:30' }],
      Tue: [{ start: '09:00', end: '18:30' }],
      Wed: [{ start: '09:00', end: '18:30' }],
      Thu: [{ start: '09:00', end: '18:30' }],
      Fri: [{ start: '09:00', end: '18:30' }],
      Sat: [{ start: '10:00', end: '14:00' }],
      Sun: [],
    },
  },
]

export const SEED_HOLIDAYS = [
  { id: 'hol-1', name: 'Republic Day', date: '2027-01-26', businessHourId: 'bh-1' },
  { id: 'hol-2', name: 'Independence Day', date: '2027-08-15', businessHourId: 'bh-1' },
  { id: 'hol-3', name: 'Gandhi Jayanti', date: '2027-10-02', businessHourId: 'bh-1' },
]
