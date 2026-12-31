import { Button, Form, Input, Modal, Select } from '@/components/elements'
import { ChevronDown, Eye, EyeOff, Plus } from 'lucide-react'
import { addIndustry } from '@/redux/slices/platformSlice'
import { formatINR } from '@/utils/helpers/formatters'

export function CreateBusinessModal({
  dispatch,
  plans,
  industries,
  onboardOpen,
  setOnboardOpen,
  onboardError,
  name,
  setName,
  industry,
  setIndustry,
  industryDropdownOpen,
  setIndustryDropdownOpen,
  newIndustry,
  setNewIndustry,
  contactPerson,
  setContactPerson,
  contactEmail,
  setContactEmail,
  phone,
  setPhone,
  ownerName,
  setOwnerName,
  ownerEmail,
  setOwnerEmail,
  ownerPassword,
  setOwnerPassword,
  confirmPassword,
  setConfirmPassword,
  showPassword,
  setShowPassword,
  initialSelection,
  setInitialSelection,
  handleOnboard,
}) {
  return (
    <Modal
      open={onboardOpen}
      onClose={() => setOnboardOpen(false)}
      title="Create Business / Tenant"
      size="lg"
    >
      <Form onSubmit={handleOnboard} className="stack-lg">
        {onboardError && (
          <div className="text-small medium bg-danger-50 text-danger-700 rounded-3 companies-onboard-error-panel">
            {onboardError}
          </div>
        )}

        <div className="stack-sm">
          <div className="text-small text-muted bold caps">
            Business Information
          </div>
          <div className="grid-1 gap-3 form-grid">
            <Input
              label="Office Name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Acme Tech Pvt Ltd"
              required
            />
            <div className="field-stack anchor">
              <label className="text-small block text-semibold text-body-2">Industry</label>
              <Button
                variant="plain"
                onClick={() => setIndustryDropdownOpen((o) => !o)}
                className="row text-body rounded-3-border between full-width companies-industry-dropdown-open-button"
              >
                <span className="ellipsis">{industry || 'Select industry'}</span>
                <ChevronDown
                  className={`companies-chevron-down-icon ${
                    industryDropdownOpen ? 'flipped' : ''
                  }`}
                />
              </Button>
              {industryDropdownOpen && (
                <div className="rounded-4-border overflow-hidden mt-1-5 bg-surface absolute companies-add-box">
                  <div className="stack-0-5 overflow-y-auto max-h-56 p-1-5">
                    {industries.map((item) => {
                      const selected = item === industry
                      return (
                        <Button
                          key={item}
                          variant="plain"
                          onClick={() => {
                            setIndustry(item)
                            setIndustryDropdownOpen(false)
                          }}
                          className={`companies-item-button ${
                            selected
                              ? 'companies-item-button-selected'
                              : 'menu-idle'
                          }`}
                        >
                          {item}
                        </Button>
                      )
                    })}
                  </div>
                  <div className="row bg-surface-muted-70 gap-2 border-top-light p-2">
                    <Input
                      bare
                      size="small"
                      value={newIndustry}
                      onChange={(e) => setNewIndustry(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault()
                          const trimmed = newIndustry.trim()
                          if (!trimmed) return
                          dispatch(addIndustry(trimmed))
                          setIndustry(trimmed)
                          setNewIndustry('')
                          setIndustryDropdownOpen(false)
                        }
                      }}
                      placeholder="Enter new item"
                      className="fill-space"
                    />
                    <Button
                      disabled={!newIndustry.trim()}
                      onClick={() => {
                        const trimmed = newIndustry.trim()
                        if (!trimmed) return
                        dispatch(addIndustry(trimmed))
                        setIndustry(trimmed)
                        setNewIndustry('')
                        setIndustryDropdownOpen(false)
                      }}
                      variant="secondary"
                      size="sm"
                      className="keep-size"
                      leftIcon={<Plus className="icon-sm" />}
                    >
                      Add
                    </Button>
                  </div>
                </div>
              )}
            </div>
          </div>
          <div className="grid-1 gap-3 three-column-grid-tight">
            <Input
              label="GST IN"
              value={contactPerson}
              onChange={(e) => setContactPerson(e.target.value)}
              placeholder="27AAACR5055K1Z7 "
              required
            />
            <Input
              label="Office Email"
              type="email"
              value={contactEmail}
              onChange={(e) => setContactEmail(e.target.value)}
              placeholder="contact@company.in"
              required
            />
            <Input
              label="Office Number"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+91 98450 22101"
              required
            />
          </div>
        </div>

        <div className="stack-sm pt-2-border-top-light">
          <div className="text-small text-muted bold caps">
            Business Owner Account
          </div>
          <div className="grid-1 gap-3 form-grid">
            <Input
              label="Owner Name"
              value={ownerName}
              onChange={(e) => setOwnerName(e.target.value)}
              placeholder="Priya Sharma"
              required
            />
            <Input
              label="Login Email"
              type="email"
              value={ownerEmail}
              onChange={(e) => setOwnerEmail(e.target.value)}
              placeholder="owner@company.in"
              required
            />
          </div>
          <div className="grid-1 gap-3 form-grid">
            <div className="anchor">
              <Input
                label="Create Password"
                type={showPassword ? 'text' : 'password'}
                value={ownerPassword}
                onChange={(e) => setOwnerPassword(e.target.value)}
                placeholder="Min 6 characters"
                required
              />
              <Button
                variant="plain"
                onClick={() => setShowPassword((s) => !s)}
                aria-label="Toggle password visibility"
                className="hover-body text-faint clickable absolute companies-toggle-password-visibility-button"
              >
                {showPassword ? <EyeOff className="icon-md" /> : <Eye className="icon-md" />}
              </Button>
            </div>
            <Input
              label="Confirm Password"
              type={showPassword ? 'text' : 'password'}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Re-enter password"
              required
            />
          </div>
        </div>

        <div className="stack-sm pt-2-border-top-light">
          <Select
            label="Initial Plan"
            value={initialSelection}
            onChange={(e) => setInitialSelection(e.target.value)}
            options={[
              { value: 'trial', label: '14 Days Free Trial (Full Eligible Access)' },
              ...plans.map((p) => ({
                value: p.id,
                label: `${p.name} (${formatINR(p.monthlyPrice)}/mo)`,
              })),
            ]}
          />
        </div>

        <div className="justify-end flex-gap-2 pt-2">
          <Button variant="secondary" type="button" onClick={() => setOnboardOpen(false)}>
            Cancel
          </Button>
          <Button variant="primary" type="submit">
            Create Business &amp; Owner Account
          </Button>
        </div>
      </Form>
    </Modal>
  )
}
