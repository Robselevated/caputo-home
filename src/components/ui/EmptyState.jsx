export function EmptyState({ icon: Icon, title, hint, action, className = '' }) {
  return (
    <div className={`flex flex-col items-center px-6 pb-8 pt-11 text-center ${className}`}>
      {Icon && (
        <span aria-hidden="true" className="mb-4 flex h-28 w-28 items-center justify-center rounded-full bg-butter text-olive-dark">
          <Icon size={52} strokeWidth={1.8} />
        </span>
      )}
      <p className="font-heading text-[21px] font-bold leading-tight tracking-[-0.02em] text-olive-dark">{title}</p>
      {hint && <p className="mt-1.5 text-pretty text-[15px] text-ink-2">{hint}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  )
}
