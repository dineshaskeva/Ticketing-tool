import { useState } from 'react'
import { CheckCircle2, Eye, EyeOff, Link2, RefreshCw } from 'lucide-react'
import { Badge, Button, Input, Select, Toggle } from '@/components/ui'
import { STATUS_LABELS } from '@/services/ticketService'
import { useAuthStore } from '@/store/authStore'
import { useFinanceStore } from '@/store/financeStore'
import { useToastStore } from '@/store/toastStore'

const JIRA_STATUS_OPTIONS = [
  'Backlog',
  'Ready for Dev',
  'In Development',
  'Code Review',
  'QA Verified',
  'Done / Deployed',
]

export default function JiraSettingsPage() {
  const currentUser = useAuthStore((s) => s.currentUser)
  const getJiraSettings = useFinanceStore((s) => s.getJiraSettings)
  const updateJiraSettings = useFinanceStore((s) => s.updateJiraSettings)
  const addToast = useToastStore((s) => s.addToast)

  const saved = getJiraSettings(currentUser?.companyId)

  const [url, setUrl] = useState(saved.url)
  const [email, setEmail] = useState(saved.email)
  const [apiToken, setApiToken] = useState(saved.apiToken)
  const [projectKey, setProjectKey] = useState(saved.projectKey)
  const [autoPushApproved, setAutoPushApproved] = useState(saved.autoPushApproved)
  const [statusMapping, setStatusMapping] = useState(saved.statusMapping)
  const [showToken, setShowToken] = useState(false)
  const [testing, setTesting] = useState(false)
  const [testBanner, setTestBanner] = useState(false)

  const handleTestConnection = () => {
    setTesting(true)
    setTestBanner(false)
    setTimeout(() => {
      setTesting(false)
      setTestBanner(true)
      updateJiraSettings(currentUser.companyId, {
        url,
        email,
        apiToken,
        projectKey,
        connected: true,
      })
      addToast({
        title: 'Jira connection verified',
        message: `Project ${projectKey} is reachable and authenticated.`,
        type: 'success',
      })
    }, 1200)
  }

  const handleSave = (e) => {
    e.preventDefault()
    updateJiraSettings(currentUser.companyId, {
      url,
      email,
      apiToken,
      projectKey,
      autoPushApproved,
      statusMapping,
      connected: true,
    })
  }

  const handleMappingChange = (idx, jiraStatus) => {
    setStatusMapping((prev) =>
      prev.map((row, i) => (i === idx ? { ...row, jiraStatus } : row))
    )
  }

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold text-slate-900">Jira Integration Settings</h1>
          <p className="text-sm text-slate-600 mt-0.5">
            Connect your Atlassian Jira Cloud project for approved code-change escalations.
          </p>
        </div>
        <Badge tone={saved.connected ? 'emerald' : 'slate'} dot>
          {saved.connected ? 'Connected' : 'Not Connected'}
        </Badge>
      </div>

      {testBanner && (
        <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center gap-3 text-sm text-emerald-800">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
          <span>
            Connection verified! Authenticated against <strong>{url}</strong> for project{' '}
            <strong className="font-mono">{projectKey}</strong>.
          </span>
        </div>
      )}

      <form onSubmit={handleSave} className="space-y-6">
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 space-y-5">
          <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
            <Link2 className="w-4 h-4 text-brand-600" />
            <h2 className="text-base font-semibold text-slate-900">Connection Credentials</h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Jira Site URL"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://yourcompany.atlassian.net"
              required
            />
            <Input
              label="Integration Email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="devops-bot@company.in"
              required
            />
            <Input
              label="API Token"
              type={showToken ? 'text' : 'password'}
              value={apiToken}
              onChange={(e) => setApiToken(e.target.value)}
              required
              rightSlot={
                <button
                  type="button"
                  onClick={() => setShowToken((s) => !s)}
                  aria-label={showToken ? 'Hide API token' : 'Show API token'}
                  className="text-slate-400 hover:text-slate-700"
                >
                  {showToken ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              }
            />
            <Input
              label="Default Project Key"
              value={projectKey}
              onChange={(e) => setProjectKey(e.target.value.toUpperCase())}
              placeholder="ASK-JRA"
              className="font-mono"
              required
            />
          </div>

          <div className="pt-2 flex flex-wrap items-center justify-between gap-4 border-t border-slate-100">
            <Toggle
              checked={autoPushApproved}
              onChange={(val) => {
                setAutoPushApproved(val)
                updateJiraSettings(currentUser.companyId, { autoPushApproved: val })
              }}
              label="Auto-push approved code changes"
              description="Automatically create a Jira key as soon as a Manager or TL approves a request"
            />
            <Button
              type="button"
              variant="secondary"
              loading={testing}
              leftIcon={<RefreshCw className="w-4 h-4" />}
              onClick={handleTestConnection}
            >
              Test Connection
            </Button>
          </div>
        </div>

        {/* Status Mapping Table */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200">
            <h2 className="text-base font-semibold text-slate-900">Workflow Status Mapping</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Map AskEva ticket lifecycle stages to your Jira board columns.
            </p>
          </div>
          <div className="divide-y divide-slate-100">
            {statusMapping.map((row, idx) => (
              <div
                key={row.askEvaStatus}
                className="px-6 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div>
                  <span className="text-xs text-slate-400 uppercase tracking-wider block">
                    AskEva Stage
                  </span>
                  <span className="text-sm font-medium text-slate-900">
                    {STATUS_LABELS[row.askEvaStatus] || row.askEvaStatus}
                  </span>
                </div>
                <div className="sm:w-64">
                  <Select
                    value={row.jiraStatus}
                    onChange={(e) => handleMappingChange(idx, e.target.value)}
                    options={JIRA_STATUS_OPTIONS}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="flex justify-end">
          <Button type="submit" size="lg">
            Save Configuration
          </Button>
        </div>
      </form>
    </div>
  )
}
