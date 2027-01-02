import { Steps } from 'antd'

/** `status="error"` marks the current step as failed. */
export function Stepper({ steps = [], currentStep = 0, status, className = '' }) {
  return (
    <Steps
      current={currentStep}
      status={status}
      titlePlacement="vertical"
      className={className}
      items={steps.map((step) => ({ title: step.label, content: step.sublabel }))}
    />
  )
}
