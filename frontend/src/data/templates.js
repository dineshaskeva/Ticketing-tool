export const TICKETING_TEMPLATE_CATEGORIES = [
  {
    key: 'ticket_created',
    label: 'Ticket Created',
    subTabs: [
      {
        key: 'new_ticket',
        label: 'New ticket confirmation',
        emailSubject: 'Ticket Created · {{ticketId}} · {{subject}}',
        emailBody:
          'Hello {{customerName}},\n\nThank you for contacting support. Your ticket {{ticketId}} has been created and logged with our team.\n\nSubject: {{subject}}\nPriority: {{priority}}\nCurrent Status: {{status}}\nSLA Target: {{slaDeadline}}\n\nYou can track updates anytime in your portal: {{portalLink}}\n\nRegards,\n{{sender}}',
        whatsappBody:
          '*Ticket Created · {{ticketId}}*\n{{subject}}\n\nHi {{customerName}}, we have received your request.\nPriority: {{priority}}\nSLA Target: {{slaDeadline}}\n\nTrack your ticket: {{portalLink}}',
      },
      {
        key: 'auto_ack',
        label: 'Auto-acknowledgement',
        emailSubject: 'We received your request · {{ticketId}}',
        emailBody:
          'Hello {{customerName}},\n\nWe have received your support request ({{ticketId}}). An agent will review it shortly.\n\nSubject: {{subject}}\n\nRegards,\n{{sender}}',
        whatsappBody:
          '*Request Received · {{ticketId}}*\nHi {{customerName}}, our support team is reviewing "{{subject}}" and will respond shortly.',
      },
    ],
  },
  {
    key: 'ticket_assigned',
    label: 'Ticket Assigned',
    subTabs: [
      {
        key: 'assigned_agent',
        label: 'Assigned to agent',
        emailSubject: 'Ticket Assigned · {{ticketId}} · {{assignee}}',
        emailBody:
          'Hello {{customerName}},\n\nYour ticket {{ticketId}} ({{subject}}) has been assigned to {{assignee}}.\n\nCurrent Status: {{status}}\nPriority: {{priority}}\n\nTrack progress: {{portalLink}}\n\nRegards,\n{{sender}}',
        whatsappBody:
          '*Ticket Assigned · {{ticketId}}*\nHi {{customerName}}, {{assignee}} is now handling your ticket "{{subject}}".\nStatus: {{status}}',
      },
      {
        key: 'escalated_l1',
        label: 'Escalated to L1',
        emailSubject: 'Priority Escalation · {{ticketId}}',
        emailBody:
          'Hello {{customerName}},\n\nYour ticket {{ticketId}} ({{subject}}) has been escalated to our senior L1 specialist team for faster resolution.\n\nAssigned Specialist: {{assignee}}\nSLA Target: {{slaDeadline}}\n\nRegards,\n{{sender}}',
        whatsappBody:
          '*Ticket Escalated · {{ticketId}}*\nYour ticket "{{subject}}" has been escalated to L1 Specialist {{assignee}}.',
      },
    ],
  },
  {
    key: 'status_update',
    label: 'Status Update',
    subTabs: [
      {
        key: 'in_progress',
        label: 'In progress',
        emailSubject: 'Ticket Update · {{ticketId}} is now {{status}}',
        emailBody:
          'Hello {{customerName}},\n\nThere is a status update on your ticket {{ticketId}}.\n\nSubject: {{subject}}\nNew Status: {{status}}\nAssigned Agent: {{assignee}}\n\nTrack updates: {{portalLink}}\n\nRegards,\n{{sender}}',
        whatsappBody:
          '*Status Update · {{ticketId}}*\n{{subject}}\nNew Status: *{{status}}*\nHandled by: {{assignee}}',
      },
      {
        key: 'pending_customer',
        label: 'Pending customer',
        emailSubject: 'Action Required · {{ticketId}} · {{subject}}',
        emailBody:
          'Hello {{customerName}},\n\nWe need a quick response from you to continue investigating {{ticketId}} ({{subject}}).\n\nPlease reply on the ticket portal: {{portalLink}}\n\nRegards,\n{{sender}}',
        whatsappBody:
          '*Action Required · {{ticketId}}*\nHi {{customerName}}, please share your reply for "{{subject}}" so we can proceed.\nPortal: {{portalLink}}',
      },
    ],
  },
  {
    key: 'sla_alert',
    label: 'SLA Alert',
    subTabs: [
      {
        key: 'sla_warning',
        label: 'SLA warning',
        emailSubject: 'SLA Warning · {{ticketId}} approaching deadline',
        emailBody:
          'Attention {{assignee}},\n\nTicket {{ticketId}} ({{subject}}) is approaching its SLA deadline ({{slaDeadline}}).\n\nPriority: {{priority}}\nCustomer: {{customerName}}\n\nPlease prioritize this ticket immediately.\n\nRegards,\n{{sender}}',
        whatsappBody:
          '*SLA Warning · {{ticketId}}*\n{{subject}} is nearing SLA deadline ({{slaDeadline}}). Priority: {{priority}}.',
      },
      {
        key: 'sla_breached',
        label: 'SLA breached',
        emailSubject: 'URGENT: SLA Breached · {{ticketId}}',
        emailBody:
          'Attention {{assignee}},\n\nTicket {{ticketId}} ({{subject}}) has breached its SLA deadline ({{slaDeadline}}).\n\nCustomer: {{customerName}}\nPriority: {{priority}}\n\nImmediate action is required.\n\nRegards,\n{{sender}}',
        whatsappBody:
          '*SLA Breached · {{ticketId}}*\nURGENT: "{{subject}}" for {{customerName}} has exceeded SLA ({{slaDeadline}}).',
      },
    ],
  },
  {
    key: 'ticket_resolved',
    label: 'Ticket Resolved',
    subTabs: [
      {
        key: 'resolved_csat',
        label: 'Resolution & CSAT',
        emailSubject: 'Ticket Resolved · {{ticketId}} · {{subject}}',
        emailBody:
          'Hello {{customerName}},\n\nWe are pleased to inform you that your ticket {{ticketId}} ({{subject}}) has been resolved.\n\nHandled by: {{assignee}}\n\nPlease confirm the resolution and share your feedback rating on your portal: {{portalLink}}\n\nRegards,\n{{sender}}',
        whatsappBody:
          '*Ticket Resolved · {{ticketId}}*\n{{subject}}\n\nHi {{customerName}}, your issue has been resolved by {{assignee}}. Please rate your experience: {{portalLink}}',
      },
      {
        key: 'ticket_closed',
        label: 'Ticket closed',
        emailSubject: 'Ticket Closed · {{ticketId}}',
        emailBody:
          'Hello {{customerName}},\n\nYour ticket {{ticketId}} ({{subject}}) is now closed. Thank you for working with us.\n\nRegards,\n{{sender}}',
        whatsappBody:
          '*Ticket Closed · {{ticketId}}*\nHi {{customerName}}, ticket "{{subject}}" is now closed. Thank you!',
      },
    ],
  },
  {
    key: 'followup',
    label: 'Follow-up',
    subTabs: [
      {
        key: 'followup_reminder',
        label: 'Follow-up reminder',
        emailSubject: 'Follow-up · {{ticketId}} · {{subject}}',
        emailBody:
          'Hello {{customerName}},\n\nWe are following up regarding your ticket {{ticketId}} ({{subject}}). Please let us know if you need any further assistance.\n\nPortal: {{portalLink}}\n\nRegards,\n{{sender}}',
        whatsappBody:
          '*Follow-up · {{ticketId}}*\nHi {{customerName}}, checking in on "{{subject}}". Reply anytime if you need help!',
      },
      {
        key: 'ticket_reopened',
        label: 'Ticket reopened',
        emailSubject: 'Ticket Reopened · {{ticketId}}',
        emailBody:
          'Hello {{customerName}},\n\nYour ticket {{ticketId}} ({{subject}}) has been reopened and assigned back to {{assignee}}.\n\nRegards,\n{{sender}}',
        whatsappBody:
          '*Ticket Reopened · {{ticketId}}*\n"{{subject}}" has been reopened and routed to {{assignee}}.',
      },
    ],
  },
]

export const TICKETING_PLACEHOLDERS = [
  '{{ticketId}}',
  '{{customerName}}',
  '{{subject}}',
  '{{status}}',
  '{{priority}}',
  '{{assignee}}',
  '{{slaDeadline}}',
  '{{portalLink}}',
  '{{sender}}',
]

export const TICKETING_PREVIEW_SAMPLE = {
  '{{ticketId}}': 'ASK-2026-044',
  '{{customerName}}': 'Neha Kapoor',
  '{{subject}}': 'UPI Webhook 502 Timeout on Checkout',
  '{{status}}': 'In Progress',
  '{{priority}}': 'HIGH',
  '{{assignee}}': 'Aarav Mehta',
  '{{slaDeadline}}': '30 Dec 2026, 05:30 PM',
  '{{portalLink}}': 'https://askeva-ticketing.app/customer/track',
  '{{sender}}': 'AskEva Support Team',
}
