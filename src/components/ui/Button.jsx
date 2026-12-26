// Text button: a full pill, 50px tall (44px small).
const VARIANTS = {
  primary: 'bg-olive text-white active:bg-olive-dark',
  secondary: 'bg-control text-ink active:bg-track',
  ghost: 'bg-transparent text-ink-2',
  danger: 'bg-danger-tile text-danger-ink',
  butter: 'bg-butter text-ink',
  dark: 'bg-olive-dark text-white',
}

export function Button({ variant = 'primary', size = 'md', className = '', type = 'button', children, ...rest }) {
  const box = size === 'sm' ? 'min-h-[44px] px-4 text-sm font-semibold' : 'min-h-[50px] px-5 text-[15px] font-bold'
  return (
    <button
      type={type}
      className={`inline-flex items-center justify-center gap-2 rounded-full text-center transition-[transform,opacity,background-color] active:scale-[0.98] disabled:opacity-40 disabled:active:scale-100 ${box} ${VARIANTS[variant]} ${className}`}
      {...rest}
    >
      {children}
    </button>
  )
}
