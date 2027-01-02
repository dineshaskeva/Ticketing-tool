import { images } from '@/assets/assets'
import { getTodayLabel } from '@/utils/helpers/greeting'

/**
 * Welcome strip at the top of every dashboard.
 *   <WelcomeBanner message="here is how your team is doing" stats={[{ label: 'Open', value: 4 }]} />
 */
export function WelcomeBanner({ message, stats = [] }) {
  return (
    <section className="welcome-banner" aria-label="Overview">
      <div className="welcome-banner-pattern" aria-hidden="true" />
      <div className="welcome-banner-intro">
        <img src={images.logo} alt="" className="welcome-banner-logo" />
        <div className="can-shrink">
          <h2 className="welcome-banner-title">AskEva Ticketing Tool</h2>
          <p className="welcome-banner-message">
            {getTodayLabel('long')} · {message}
          </p>
        </div>
      </div>
      {stats.length > 0 && (
        <dl className="welcome-banner-stats">
          {stats.map((stat) => (
            <div key={stat.label} className="welcome-banner-stat">
              <dt className="welcome-banner-stat-label">{stat.label}</dt>
              <dd className="welcome-banner-stat-value">{stat.value}</dd>
            </div>
          ))}
        </dl>
      )}
    </section>
  )
}
