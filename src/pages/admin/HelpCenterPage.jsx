import { useMemo, useState } from 'react'
import { BookOpen, Clock, HelpCircle, LifeBuoy, Mail, Shield, Ticket, Wrench } from 'lucide-react'
import { Accordion, Badge, Button, Modal, SearchInput } from '@/components/ui'
import { useToastStore } from '@/store/toastStore'

const CATEGORIES = [
  { title: 'Getting Started', desc: 'Workspace setup, roles & onboarding', icon: BookOpen, tone: 'bg-brand-50 text-brand-600' },
  { title: 'SLA & Routing', desc: 'Priority SLAs and auto-assignment', icon: Ticket, tone: 'bg-sky-50 text-sky-600' },
  { title: 'Jira & Approvals', desc: 'Engineering handoff & code review', icon: Wrench, tone: 'bg-purple-50 text-purple-600' },
  { title: 'Roles & Security', desc: 'Permissions, tenants & audit logs', icon: Shield, tone: 'bg-emerald-50 text-emerald-600' },
]

const GUIDES = [
  {
    id: 'g-1',
    title: 'Configuring SLA Escalations & Queue Auto-Assign',
    readTime: '4 min read',
    category: 'SLA & Routing',
    body: 'High priority tickets carry a 4-hour SLA and route to the Manager/TL pool. Medium (24h) and Low (48h) tickets can be balanced automatically across active agents based on lowest open workload. Whenever remaining SLA drops below 20%, AskEva notifies Managers and TLs automatically.',
  },
  {
    id: 'g-2',
    title: 'Code Change Approvals & Jira Cloud Handoff',
    readTime: '5 min read',
    category: 'Jira & Approvals',
    body: 'When a bug requires a code patch, Agents submit a Code Approval request specifying the module and risk level. Managers or Team Leads review the request, approve or reject with a mandatory reason, and push approved items to Jira to generate an ASK-JRA issue key.',
  },
  {
    id: 'g-3',
    title: 'Managing Multi-Role Teams & Seat Limits',
    readTime: '3 min read',
    category: 'Roles & Security',
    body: 'Admins can provision Managers, Team Leads, Agents, and Customers directly from the Team and Customers directories. Customers never self-signup and receive credentials from your staff. Seat limits are enforced per plan tier.',
  },
]

const FAQS = [
  {
    key: 'faq-1',
    title: 'Why cannot Agents change ticket priority directly?',
    content:
      'To preserve SLA integrity and routing governance, only Managers and Team Leads can alter final priority. Agents can send a "Request change" internal note to alert their Team Lead.',
  },
  {
    key: 'faq-2',
    title: 'Are internal notes ever visible to customers?',
    content:
      'Never. Internal notes are isolated to staff roles (Admin, Manager, TL, Agent) and are highlighted in amber inside the Ticket Drawer. Customers only see Public replies and System status updates.',
  },
  {
    key: 'faq-3',
    title: 'What happens when a customer reopens a resolved ticket?',
    content:
      'Customers must provide a mandatory reason when reopening. The ticket transitions back to Assigned status, resets SLA, logs an audit entry, and notifies the assigned team.',
  },
  {
    key: 'faq-4',
    title: 'How does Auto-assign balance workload?',
    content:
      'Auto-assign distributes selected Medium and Low tickets to active agents with the lowest current open ticket count while keeping High priority tickets in the Manager/TL triage pool.',
  },
]

export default function HelpCenterPage() {
  const addToast = useToastStore((s) => s.addToast)
  const [search, setSearch] = useState('')
  const [activeGuide, setActiveGuide] = useState(null)

  const q = search.trim().toLowerCase()
  const filteredFaqs = useMemo(
    () =>
      q
        ? FAQS.filter(
            (f) => f.title.toLowerCase().includes(q) || f.content.toLowerCase().includes(q)
          )
        : FAQS,
    [q]
  )

  const filteredGuides = useMemo(
    () =>
      q
        ? GUIDES.filter(
            (g) =>
              g.title.toLowerCase().includes(q) ||
              g.category.toLowerCase().includes(q) ||
              g.body.toLowerCase().includes(q)
          )
        : GUIDES,
    [q]
  )

  return (
    <div className="space-y-6 max-w-5xl">
      {/* Hero Search */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 space-y-4">
        <div className="flex items-center gap-2">
          <HelpCircle className="w-5 h-5 text-brand-600" />
          <h1 className="text-xl font-semibold text-slate-900">AskEva Help Center</h1>
        </div>
        <p className="text-sm text-slate-600">
          Browse workflow guides, SLA rules, and troubleshooting FAQs for your support team.
        </p>
        <SearchInput
          value={search}
          onChange={setSearch}
          placeholder="Search guides, SLA policies, Jira setup..."
          className="max-w-md"
        />
      </div>

      {/* Category Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {CATEGORIES.map((cat) => {
          const Icon = cat.icon
          return (
            <button
              key={cat.title}
              type="button"
              onClick={() => setSearch(cat.title.split(' ')[0])}
              className="text-left bg-white rounded-xl border border-slate-200 shadow-sm p-4 hover:border-brand-300 transition-colors cursor-pointer space-y-2.5"
            >
              <div className={`w-9 h-9 rounded-lg flex items-center justify-center ${cat.tone}`}>
                <Icon className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-sm font-semibold text-slate-900">{cat.title}</h2>
                <p className="text-xs text-slate-500 mt-0.5">{cat.desc}</p>
              </div>
            </button>
          )
        })}
      </div>

      {/* Guides */}
      <div className="space-y-3">
        <h2 className="text-sm font-semibold text-slate-900 uppercase tracking-wider">
          Product Guides
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {filteredGuides.map((guide) => (
            <div
              key={guide.id}
              onClick={() => setActiveGuide(guide)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault()
                  setActiveGuide(guide)
                }
              }}
              className="bg-white rounded-xl border border-slate-200 shadow-sm p-5 hover:border-brand-300 transition-colors cursor-pointer flex flex-col justify-between gap-3"
            >
              <div className="space-y-2">
                <Badge tone="indigo">{guide.category}</Badge>
                <h3 className="text-sm font-semibold text-slate-900 leading-snug">
                  {guide.title}
                </h3>
                <p className="text-xs text-slate-500 line-clamp-2">{guide.body}</p>
              </div>
              <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-500">
                <Clock className="w-3.5 h-3.5" />
                <span>{guide.readTime}</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* FAQ + Contact Card */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 space-y-3">
          <h2 className="text-sm font-semibold text-slate-900 uppercase tracking-wider">
            Frequently Asked Questions
          </h2>
          <Accordion items={filteredFaqs} />
        </div>

        <div className="lg:col-span-4">
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 space-y-4">
            <div className="w-10 h-10 rounded-xl bg-brand-50 text-brand-600 flex items-center justify-center">
              <LifeBuoy className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-semibold text-slate-900">Need human assistance?</h3>
              <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                Our AskEva platform specialists are available Mon–Sat, 9:00 AM to 8:00 PM IST.
              </p>
            </div>
            <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-700 flex items-center gap-2">
              <Mail className="w-4 h-4 text-slate-400" />
              <span>support@askeva.in</span>
            </div>
            <Button
              className="w-full"
              variant="secondary"
              onClick={() =>
                addToast({
                  title: 'Support pinged',
                  message: 'An AskEva specialist will email you shortly.',
                  type: 'success',
                })
              }
            >
              Contact AskEva Support
            </Button>
          </div>
        </div>
      </div>

      <Modal
        open={Boolean(activeGuide)}
        onClose={() => setActiveGuide(null)}
        title={activeGuide?.title || 'Guide'}
        description={activeGuide ? `${activeGuide.category} • ${activeGuide.readTime}` : ''}
        size="md"
        footer={
          <Button variant="secondary" onClick={() => setActiveGuide(null)}>
            Close
          </Button>
        }
      >
        <p className="text-sm text-slate-700 leading-relaxed">{activeGuide?.body}</p>
      </Modal>
    </div>
  )
}
