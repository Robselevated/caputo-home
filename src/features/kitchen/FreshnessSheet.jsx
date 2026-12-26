import { CircleCheck } from 'lucide-react'
import { Sheet } from '../../components/ui/Sheet'
import { Button } from '../../components/ui/Button'
import { SectionTitle } from '../../components/ui/Card'
import { EmptyState } from '../../components/ui/EmptyState'
import { LOCATION_LABELS, inPlace } from './locations'

const ORDER = ['fridge', 'freezer', 'pantry', 'home_goods']

function groupByLocation(suspects) {
  const map = new Map()
  for (const s of suspects) {
    const loc = s.item.location
    if (!map.has(loc)) map.set(loc, [])
    map.get(loc).push(s)
  }
  return ORDER.filter(l => map.has(l)).map(l => [l, map.get(l)])
}

// Full-screen review: one sand tile per location, Still good or Toss it per item.
export function FreshnessSheet({ open, suspects, onKeep, onToss, onKeepAll, onClose }) {
  const groups = groupByLocation(suspects)
  const footer = suspects.length > 0
    ? <Button variant="secondary" className="w-full" onClick={onKeepAll}>Keep all</Button>
    : <Button className="w-full" onClick={onClose}>Close</Button>

  return (
    <Sheet open={open} size="full" onClose={onClose} title="Still have these?" footer={footer}>
      {suspects.length === 0 ? (
        <EmptyState icon={CircleCheck} title="All checked" hint="Nothing else looks past its usual shelf life." />
      ) : (
        <div className="flex flex-col gap-3.5 pb-2">
          <p className="text-[15px] text-ink-2">Based on typical shelf life. Tap Still good if it is fine.</p>
          {groups.map(([loc, rows]) => (
            <section key={loc} className="rounded-[24px] bg-control p-1.5">
              <SectionTitle className="px-3 pb-2.5 pt-2">{LOCATION_LABELS[loc] || loc}</SectionTitle>
              <div className="flex flex-col gap-1.5">
                {rows.map(({ item, ageDays, limitDays }) => (
                  <div key={item.id} className="rounded-[19px] bg-surface px-3.5 py-3">
                    <p className="font-semibold text-ink">{item.name}</p>
                    <p className="mb-2.5 text-sm text-ink-2">{ageDays} days in {inPlace(loc)}, usually {limitDays}</p>
                    <div className="flex gap-2">
                      <Button size="sm" variant="secondary" className="flex-1" aria-label={`${item.name} is still good`} onClick={() => onKeep(item)}>Still good</Button>
                      <Button size="sm" variant="danger" className="flex-1" aria-label={`Toss ${item.name}`} onClick={() => onToss(item)}>Toss it</Button>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          ))}
        </div>
      )}
    </Sheet>
  )
}
