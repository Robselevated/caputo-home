// White card with a hairline; the base surface for lists and panels.
export function Card({ as: As = 'div', className = '', children, ...rest }) {
  return <As className={`rounded-tile border border-hairline bg-surface ${className}`} {...rest}>{children}</As>
}

// Section title inside a page or card.
export function SectionTitle({ as: As = 'h2', className = '', children }) {
  return <As className={`font-heading text-[19px] font-bold leading-tight tracking-[-0.02em] text-olive-dark ${className}`}>{children}</As>
}

const TONES = { sand: 'bg-control text-ink', butter: 'bg-butter text-ink', danger: 'bg-danger-tile text-danger-ink', surface: 'bg-surface text-ink' }

// Small label: a tag, a count or a status.
export function Tag({ tone = 'sand', className = '', children }) {
  return <span className={`shrink-0 rounded-full px-2.5 py-[3px] text-[13px] font-semibold ${TONES[tone]} ${className}`}>{children}</span>
}

// Three figures side by side on an olive panel.
export function StatRow({ stats, className = '' }) {
  return (
    <div className={`flex text-white ${className}`}>
      {stats.map(({ value, label }, i) => (
        <div key={label} className={`flex-1 px-1 text-center ${i ? 'border-l border-white/20' : ''}`}>
          <p className="font-heading text-[22px] font-bold leading-[1.1] tracking-[-0.02em]">{value}</p>
          <p className="mt-[3px] text-[13px] text-olive-pale">{label}</p>
        </div>
      ))}
    </div>
  )
}
