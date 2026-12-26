// Round icon-only button. `label` is required: it is the accessible name.
// Variants: plain (transparent), control (sand), surface (white, for use over
// a photo), olive.
const VARIANTS = {
  plain: 'bg-transparent text-ink-2 active:bg-control',
  control: 'bg-control text-ink active:bg-track',
  surface: 'bg-surface text-ink active:bg-control',
  olive: 'bg-olive text-white active:bg-olive-dark',
  dark: 'bg-olive-dark text-white active:opacity-90',
}

export const iconButtonClass = (variant) =>
  `inline-flex shrink-0 items-center justify-center rounded-full transition-[background-color,opacity,transform] active:scale-95 disabled:opacity-40 disabled:active:scale-100 ${VARIANTS[variant]}`

export function IconButton({ label, variant = 'plain', size = 44, className = '', type = 'button', children, ...rest }) {
  return (
    <button
      type={type}
      aria-label={label}
      style={{ width: size, height: size }}
      className={`${iconButtonClass(variant)} ${className}`}
      {...rest}
    >
      {children}
    </button>
  )
}
