import { getGreeting, getTodayLabel } from '@/utils/helpers/greeting'

/** Top bar greeting: date and role on a small line, then "Good morning, NAME". */
export function HeaderGreeting({ name, role }) {
  return (
    <div className="can-shrink">
      <div className="header-greeting-meta ellipsis">
        {getTodayLabel()} · {role}
      </div>
      <h1 className="header-greeting-title ellipsis">
        <span className="header-greeting-phrase">{getGreeting()},</span>{' '}
        <span className="header-greeting-name">{name}</span>
      </h1>
    </div>
  )
}
