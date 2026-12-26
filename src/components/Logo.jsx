import { House } from 'lucide-react'

// The app's mark: a house on a butter circle in an olive tile. index.html
// carries an inline copy for the splash; keep the two alike.
export function Logo({ size = 96, className = 'bg-olive' }) {
  return (
    <span aria-hidden="true" style={{ width: size, height: size, borderRadius: size * 0.28 }} className={`flex shrink-0 items-center justify-center ${className}`}>
      <span className="flex h-[72%] w-[72%] items-center justify-center rounded-full bg-butter text-olive-dark">
        <House size={size * 0.4} strokeWidth={2.1} />
      </span>
    </span>
  )
}
