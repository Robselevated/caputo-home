import { useState } from 'react'
import { ChevronRight } from 'lucide-react'
import { Sheet } from '../../components/ui/Sheet'
import { Button } from '../../components/ui/Button'
import { shortDate, weekNights } from '../../lib/week'
import { DEFAULT_SECTIONS, resolveSection } from '../../lib/mealSections'
import { CookPicker } from './CookPicker'

function NightList({ section: initial, planned, onPick, onKeep, onClose }) {
  const [section, setSection] = useState(initial)
  const [busy, setBusy] = useState(false)

  const run = async (action) => {
    setBusy(true)
    const res = await action()
    setBusy(false)
    if (!res?.error) onClose()
  }

  return (
    <div className="flex flex-col gap-4 pb-2">
      <CookPicker value={section} onChange={setSection} />
      <div>
        {weekNights().map(night => {
          const taken = planned.get(night.key)
          return (
            <button
              key={night.key}
              type="button"
              disabled={busy}
              onClick={() => run(() => onPick(night, section))}
              className="flex min-h-[60px] w-full items-center gap-3 border-t border-hairline text-left disabled:opacity-40"
            >
              <span className="min-w-0 flex-1">
                <span className="block font-semibold text-ink">{night.label}</span>
                <span className="block truncate text-sm text-ink-2">{taken ? `${taken.name} goes back to ${resolveSection(taken.section)}` : 'Open'}</span>
              </span>
              <span className="text-sm text-ink-2">{shortDate(night.date)}</span>
              <ChevronRight size={18} aria-hidden="true" />
            </button>
          )
        })}
      </div>
      {onKeep && <Button variant="secondary" disabled={busy} onClick={() => run(() => onKeep(section))}>No night yet, save it as a pick</Button>}
    </div>
  )
}

// Choose who cooks and which of the next seven nights. `planned` maps
// 'YYYY-MM-DD' to that night's meal; `onKeep`, when given, saves without a night.
export function PickNightSheet({ open, section = DEFAULT_SECTIONS[0], planned, onPick, onKeep, onClose }) {
  return (
    <Sheet open={open} onClose={onClose} title="Pick a night">
      {open && <NightList section={section} planned={planned} onPick={onPick} onKeep={onKeep} onClose={onClose} />}
    </Sheet>
  )
}
