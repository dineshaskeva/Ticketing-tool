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

export const JIRA_STATUS_OPTIONS = [
  'Backlog',
  'Ready for Dev',
  'In Development',
  'Code Review',
  'QA Verified',
  'Done / Deployed',
]

export const COLOR_PRESETS = [
  {
    id: 'emerald',
    name: 'Emerald Green',
    primaryColor: '#16A34A',
    sidebarBgColor: '#15803D',
    sidebarTextColor: '#FFFFFF',
    sidebarActiveColor: '#22C55E',
    sidebarHoverColor: 'rgba(255,255,255,0.12)',
  },
  {
    id: 'ocean',
    name: 'Ocean Blue',
    primaryColor: '#0284C7',
    sidebarBgColor: '#0369A1',
    sidebarTextColor: '#FFFFFF',
    sidebarActiveColor: '#0EA5E9',
    sidebarHoverColor: 'rgba(255,255,255,0.12)',
  },
  {
    id: 'purple',
    name: 'Royal Purple',
    primaryColor: '#7C3AED',
    sidebarBgColor: '#5B21B6',
    sidebarTextColor: '#FFFFFF',
    sidebarActiveColor: '#8B5CF6',
    sidebarHoverColor: 'rgba(255,255,255,0.12)',
  },
  {
    id: 'sunset',
    name: 'Sunset Orange',
    primaryColor: '#EA580C',
    sidebarBgColor: '#C2410C',
    sidebarTextColor: '#FFFFFF',
    sidebarActiveColor: '#F97316',
    sidebarHoverColor: 'rgba(255,255,255,0.12)',
  },
  {
    id: 'slate',
    name: 'Slate Dark',
    primaryColor: '#10B981',
    sidebarBgColor: '#0F172A',
    sidebarTextColor: '#E2E8F0',
    sidebarActiveColor: '#1E293B',
    sidebarHoverColor: 'rgba(255,255,255,0.08)',
  },
  {
    id: 'light',
    name: 'Classic Light',
    primaryColor: '#16A34A',
    sidebarBgColor: '#FFFFFF',
    sidebarTextColor: '#1E293B',
    sidebarActiveColor: '#DCFCE7',
    sidebarHoverColor: '#F1F5F9',
  },
]

export const ADDRESS_SUGGESTIONS = [
  {
    label: '100 Feet Road, Indiranagar, Bengaluru, Karnataka 560038',
    address: '100 Feet Road, Indiranagar',
    city: 'Bengaluru',
    state: 'Karnataka',
    postalCode: '560038',
  },
  {
    label: 'Bandra Kurla Complex, Mumbai, Maharashtra 400051',
    address: 'G Block, Bandra Kurla Complex',
    city: 'Mumbai',
    state: 'Maharashtra',
    postalCode: '400051',
  },
  {
    label: 'Cyber City, DLF Phase 2, Gurugram, Haryana 122002',
    address: 'Building 10, DLF Cyber City',
    city: 'Gurugram',
    state: 'Haryana',
    postalCode: '122002',
  },
  {
    label: 'Tidel Park, Taramani, Chennai, Tamil Nadu 600113',
    address: '4 Rajiv Gandhi Salai, Taramani',
    city: 'Chennai',
    state: 'Tamil Nadu',
    postalCode: '600113',
  },
  {
    label: 'HITEC City, Madhapur, Hyderabad, Telangana 500081',
    address: 'Cyber Towers, HITEC City, Madhapur',
    city: 'Hyderabad',
    state: 'Telangana',
    postalCode: '500081',
  },
]

export const GST_STATE_CODES = {
  '07': 'Delhi (07)',
  '27': 'Maharashtra (27)',
  '29': 'Karnataka (29)',
  '33': 'Tamil Nadu (33)',
  '36': 'Telangana (36)',
  '06': 'Haryana (06)',
}

export const SIDEBAR_STYLES = [
  { id: 'dark', name: 'Dark Sidebar', bg: '#0F172A', text: '#F8FAFC', desc: 'High-contrast dark navigation rail' },
  { id: 'light', name: 'Light Sidebar', bg: '#FFFFFF', text: '#0F172A', desc: 'Clean white rail with subtle borders' },
  { id: 'compact', name: 'Compact Sidebar', bg: '#15803D', text: '#FFFFFF', desc: 'Dense spacing for power users' },
  { id: 'modern', name: 'Modern Sidebar', bg: '#166534', text: '#FFFFFF', desc: 'Rounded pill highlights & brand tint' },
]

export const CANCELLATION_STATUS_OPTIONS = [
  { key: 'new', label: 'New' },
  { key: 'assigned', label: 'To Do / Assigned' },
  { key: 'on_hold', label: 'On Hold / Waiting for Customer' },
]

export const TICKET_SETTINGS_SECTIONS = [
  {
    title: 'General',
    keys: ['departments', 'ticket_form', 'business_hours'],
  },
  {
    title: 'Automation & Workflow',
    keys: ['sla_policies', 'assignment_rules', 'workflow_settings'],
  },
  {
    title: 'Notification',
    keys: ['alerts', 'webhook'],
  },
  {
    title: 'Communication',
    keys: ['quick_reply', 'video_note'],
  },
]

export const FORM_FIELD_CATEGORIES = {
  text: {
    label: 'Text Answer',
    types: [
      { value: 'textinput', label: 'Text Input', desc: 'Single-line short text input' },
      { value: 'textarea', label: 'Text Area', desc: 'Multi-line descriptive text box' },
      { value: 'number', label: 'Number', desc: 'Numeric value input' },
      { value: 'email', label: 'Email', desc: 'Email address input with validation' },
    ],
  },
  selections: {
    label: 'Selections',
    types: [
      { value: 'single_choice', label: 'Single Choice', desc: 'Single choice selection (radio options)' },
      { value: 'multiple_choice', label: 'Multiple Choice', desc: 'Multiple choice selection (checkboxes)' },
      { value: 'dropdown', label: 'Dropdown', desc: 'Dropdown list selection' },
    ],
  },
  special: {
    label: 'Special',
    types: [
      { value: 'document', label: 'Document Upload', desc: 'File / attachment upload field' },
      { value: 'date', label: 'Date', desc: 'Calendar date picker' },
    ],
  },
}

export const DEFAULT_FORM_FIELDS = [
  {
    id: 'fld-description',
    label: 'Description',
    type: 'textarea',
    category: 'text',
    placeholder: 'Enter Description',
    required: true,
    showInForm: true,
    isStatic: true,
    options: [],
  },
  {
    id: 'fld-subject',
    label: 'Subject',
    type: 'textinput',
    category: 'text',
    placeholder: 'Enter Subject',
    required: true,
    showInForm: true,
    isStatic: true,
    options: [],
  },
  {
    id: 'fld-document',
    label: 'Document',
    type: 'document',
    category: 'special',
    placeholder: 'Document Upload',
    fileTypes: 'pdf, doc, docx, jpg, jpeg, png',
    maxFileSize: '100MB',
    required: false,
    showInForm: true,
    isStatic: true,
    options: [],
  },
  {
    id: 'fld-department',
    label: 'Department',
    type: 'dropdown',
    category: 'selections',
    placeholder: 'Select department',
    required: true,
    showInForm: true,
    isStatic: true,
    options: ['OH', 'OP', 'Bug', 'Query', 'Feature Request', 'Billing'],
  },
]

export const SAMPLE_WEBHOOK_PAYLOAD = `{
  "event": "ticket_created",
  "timestamp": "2026-12-28T09:41:22.594Z",
  "userId": "user_123",
  "data": {
    "ticket_id": "ASK-101",
    "subject": "Unable to login to my account",
    "description": "Getting an authentication error on login.",
    "priority": "high",
    "status": "new",
    "customer": {
      "name": "John Doe",
      "email": "john.doe@example.com",
      "phone": "+919876543210"
    },
    "department": "Technical Support",
    "assignedTo": "agent@example.com",
    "source": "web",
    "dueDate": "2026-12-30T09:41:22.594Z"
  }
}`
