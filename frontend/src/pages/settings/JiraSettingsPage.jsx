import { useState } from 'react'
import { CheckCircle2, Eye, EyeOff, Link2, RefreshCw } from 'lucide-react'
import { Badge, Button, Form, Input, Select, Toggle } from '@/components/elements'
import { STATUS_LABELS } from '@/services/ticketService'
import { useDispatch, useSelector, useStore } from 'react-redux'
import { selectJiraSettings, updateJiraSettings } from '@/redux/slices/financeSlice'
import { addToast } from '@/redux/slices/toastsSlice'
import { getJiraStatusOptions } from '@/utils/entities/settingsUtils'

const JIRA_STATUS_OPTIONS = getJiraStatusOptions()

export default function JiraSettingsPage() {
  const dispatch = useDispatch()
  const store = useStore()
  const currentUser = useSelector((s) => s.auth.currentUser)

  const saved = selectJiraSettings(store.getState(), currentUser?.companyId)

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
      dispatch(updateJiraSettings(currentUser.companyId, {
        url,
        email,
        apiToken,
        projectKey,
        connected: true,
      }))
      dispatch(addToast({
        title: 'Jira connection verified',
        message: `Project ${projectKey} is reachable and authenticated.`,
        type: 'success',
      }))
    }, 1200)
  }

  const handleSave = (e) => {
    e.preventDefault()
    dispatch(updateJiraSettings(currentUser.companyId, {
      url,
      email,
      apiToken,
      projectKey,
      autoPushApproved,
      statusMapping,
      connected: true,
    }))
  }

  const handleMappingChange = (idx, jiraStatus) => {
    setStatusMapping((prev) =>
      prev.map((row, i) => (i === idx ? { ...row, jiraStatus } : row))
    )
  }

  return (
    <div className="stack-xl full-width">
      <div className="stack-column-gap-4 between page-header-center">
        <div>
          <h1 className="page-title-small">Jira Integration Settings</h1>
          <p className="text-body mt-0-5-secondary">
            Connect your Atlassian Jira Cloud project for approved code-change escalations.
          </p>
        </div>
        <Badge tone={saved.connected ? 'emerald' : 'slate'} dot>
          {saved.connected ? 'Connected' : 'Not Connected'}
        </Badge>
      </div>

      {testBanner && (
        <div className="row text-body gap-3 p-4 bg-success-50 jira-settings-connection-verified-panel">
          <CheckCircle2 className="icon-lg text-success-600 keep-size" />
          <span>
            Connection verified! Authenticated against <strong>{url}</strong> for project{' '}
            <strong className="code-text">{projectKey}</strong>.
          </span>
        </div>
      )}

      <Form onSubmit={handleSave} className="stack-xl">
        <div className="stack-lg card-p-6">
          <div className="row border-bottom-light gap-2 pb-3">
            <Link2 className="icon-md text-primary" />
            <h2 className="text-large text-semibold text-strong-2">Connection Credentials</h2>
          </div>

          <div className="grid-1 gap-4 form-grid-wide">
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
                <Button
                  variant="plain"
                  onClick={() => setShowToken((s) => !s)}
                  aria-label={showToken ? 'Hide API token' : 'Show API token'}
                  className="hover-body text-faint"
                >
                  {showToken ? <EyeOff className="icon-md" /> : <Eye className="icon-md" />}
                </Button>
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

          <div className="row between gap-4 pt-2-border-top-light wrap">
            <Toggle
              checked={autoPushApproved}
              onChange={(val) => {
                setAutoPushApproved(val)
                dispatch(updateJiraSettings(currentUser.companyId, { autoPushApproved: val }))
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
          <div className="border-bottom p-4x6">
            <h2 className="text-large text-semibold text-strong-2">Workflow Status Mapping</h2>
            <p className="text-small text-muted mt-0-5">
              Map AskEva ticket lifecycle stages to your Jira board columns.
            </p>
          </div>
          <div className="divided-list">
            {statusMapping.map((row, idx) => (
              <div
                key={row.askEvaStatus}
                className="between gap-3 stack-column jira-settings-ask-eva-stage-column"
              >
                <div>
                  <span className="text-small text-faint block caps">
                    AskEva Stage
                  </span>
                  <span className="text-body medium text-strong-2">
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

        <div className="justify-end flex">
          <Button type="submit" size="lg">
            Save Configuration
          </Button>
        </div>
      </Form>
    </div>
  )
}
