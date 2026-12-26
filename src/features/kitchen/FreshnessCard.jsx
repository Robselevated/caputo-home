import { ClockAlert } from 'lucide-react'
import { Button } from '../../components/ui/Button'

// Once-a-day nudge under the Kitchen title.
export function FreshnessCard({ count, namesLine, onReview, onDismiss }) {
  return (
    <section aria-label="Freshness check" className="rounded-[24px] bg-butter p-4">
      <div className="flex items-center gap-3">
        <ClockAlert size={24} aria-hidden="true" className="shrink-0" />
        <div className="min-w-0 flex-1">
          <p className="font-heading text-[17px] font-bold leading-tight tracking-[-0.015em]">
            {count} {count === 1 ? 'thing' : 'things'} might have gone off
          </p>
          <p className="mt-0.5 text-sm text-butter-ink">{namesLine}</p>
        </div>
      </div>
      <div className="mt-3 flex gap-1.5">
        <Button size="sm" variant="dark" className="flex-1" onClick={onReview}>Review</Button>
        <Button size="sm" variant="ghost" className="flex-1 !text-butter-ink" onClick={onDismiss}>Not now</Button>
      </div>
    </section>
  )
}
