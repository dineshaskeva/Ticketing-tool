/** A bordered group of fields with a heading. `columns` puts the fields in two columns on wider screens. */
export function FormSection({ title, columns = true, children }) {
  return (
    <section className="form-section">
      <h3 className="form-section-title">{title}</h3>
      {columns ? <div className="grid-1 gap-4 form-grid">{children}</div> : children}
    </section>
  )
}
