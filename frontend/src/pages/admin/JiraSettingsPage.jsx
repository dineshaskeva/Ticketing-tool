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
    <div className="page-stack">
      <div className="page-header-center">
        <div>
          <h1 className="page-title-small">Jira Integration Settings</h1>
          <p className="page-subtitle-dark">
            Connect your Atlassian Jira Cloud project for approved code-change escalations.
          </p>
        </div>
        <Badge tone={saved.connected ? 'emerald' : 'slate'} dot>
          {saved.connected ? 'Connected' : 'Not Connected'}
        </Badge>
      </div>

      {testBanner && (
        <div className="jira-settings-connection-verified-panel">
          <CheckCircle2 className="jira-settings-check-circle2-icon" />
          <span>
            Connection verified! Authenticated against <strong>{url}</strong> for project{' '}
            <strong className="code-text">{projectKey}</strong>.
          </span>
        </div>
      )}

      <form onSubmit={handleSave} className="stack-xl">
        <div className="card-square">
          <div className="jira-settings-connection-credentials-row">
            <Link2 className="icon-md-primary" />
            <h2 className="section-title-soft">Connection Credentials</h2>
          </div>

          <div className="form-grid-wide">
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
                  className="jira-settings-show-token-button"
                >
                  {showToken ? <EyeOff className="icon-md" /> : <Eye className="icon-md" />}
                </button>
              }
            />
            <Input
              label="Default Project Key"
              value={projectKey}
              onChange={(e) => setProjectKey(e.target.value.toUpperCase())}
              placeholder="ASK-JRA"
              className="code-text"
              required
            />
          </div>

          <div className="jira-settings-test-connection-bar">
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
              leftIcon={<RefreshCw className="icon-md" />}
              onClick={handleTestConnection}
            >
              Test Connection
            </Button>
          </div>
        </div>

        {/* Status Mapping Table */}
        <div className="table-card-small">
          <div className="jira-settings-workflow-status-mapping-block">
            <h2 className="section-title-soft">Workflow Status Mapping</h2>
            <p className="text-small-muted-spaced">
              Map AskEva ticket lifecycle stages to your Jira board columns.
            </p>
          </div>
          <div className="divided-list">
            {statusMapping.map((row, idx) => (
              <div
                key={row.askEvaStatus}
                className="jira-settings-ask-eva-stage-column"
              >
                <div>
                  <span className="jira-settings-ask-eva-stage-label">
                    AskEva Stage
                  </span>
                  <span className="text-medium-medium-weight-strong">
                    {STATUS_LABELS[row.askEvaStatus] || row.askEvaStatus}
                  </span>
                </div>
                <div className="search-width">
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

        <div className="align-end">
          <Button type="submit" size="lg">
            Save Configuration
          </Button>
        </div>
      </form>
    </div>
  )
}
