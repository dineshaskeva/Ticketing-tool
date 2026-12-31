import { Steps } from 'antd'

export function Stepper({ steps = [], currentStep = 0, className = '' }) {
  return (
    <Steps
      current={currentStep}
      titlePlacement="vertical"
      className={className}
      items={steps.map((step) => ({ title: step.label, content: step.sublabel }))}
    />
  )
}
