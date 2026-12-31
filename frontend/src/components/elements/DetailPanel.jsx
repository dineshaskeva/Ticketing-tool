/** A card with an icon title bar, used on the view pages. */
export function DetailPanel({ icon: Icon, title, children }) {
  return (
    <section className="detail-panel">
      <h2 className="detail-panel-title">
        <Icon className="detail-panel-title-icon" aria-hidden="true" />
        {title}
      </h2>
      <div className="detail-panel-body">{children}</div>
    </section>
  )
}

/** A coloured icon square. `tone`: green, sky, amber, rose, purple or indigo. */
export function DetailIcon({ icon: Icon, tone = 'green' }) {
  return (
    <span className={`detail-tile-icon detail-tone-${tone}`} aria-hidden="true">
      <Icon className="detail-tile-icon-svg" />
    </span>
  )
}

/** A tile with a coloured icon, a label and its value. Use it inside a <dl>. */
export function DetailTile({ icon, tone, label, children }) {
  return (
    <div className="detail-tile">
      <DetailIcon icon={icon} tone={tone} />
      <div className="can-shrink">
        <dt className="text-small text-muted">{label}</dt>
        <dd className="detail-tile-value">
          {children || <span className="detail-empty">Not provided</span>}
        </dd>
      </div>
    </div>
  )
}
