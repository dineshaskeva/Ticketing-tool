import { CreditCard, Globe, Mail, MessageCircle, Plug, Slack, Smartphone, Target, Video } from 'lucide-react'
import { DetailIcon } from './DetailPanel'

const ICONS = {
  'int-gmail': [Mail, 'rose'],
  'int-whatsapp': [MessageCircle, 'green'],
  'int-sms': [Smartphone, 'amber'],
  'int-biz-razorpay': [CreditCard, 'indigo'],
  'int-slack': [Slack, 'purple'],
  'int-gmeet': [Video, 'sky'],
  'int-web-lead': [Globe, 'sky'],
  'int-meta-lead': [Target, 'indigo'],
  'int-whatsapp-leads': [MessageCircle, 'green'],
  'int-razorpay': [CreditCard, 'indigo'],
}

/** The coloured icon of an integration. Ones added later get a plug. */
export function IntegrationIcon({ id }) {
  const [icon, tone] = ICONS[id] || [Plug, 'green']
  return <DetailIcon icon={icon} tone={tone} />
}
