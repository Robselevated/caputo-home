import { useRef, useState } from 'react'
import { Plus } from 'lucide-react'

// Quick add: type, Enter or Add. Suggestions come from the household's item
// history; tapping one adds it straight away.
export function GroceryAddBar({ onAdd, getSuggestions }) {
  const [name, setName] = useState('')
  const [open, setOpen] = useState(false)
  const blurTimer = useRef(null)
  const query = name.trim()
  const suggestions = open && query ? getSuggestions(query).filter(s => s.toLowerCase() !== query.toLowerCase()) : []

  const add = (value) => {
    const clean = value.trim()
    if (!clean) return
    setName('')
    setOpen(false)
    onAdd(clean)
  }

  const submit = (e) => {
    e.preventDefault()
    add(name)
  }

  return (
    <form aria-label="Add to list" onSubmit={submit}>
      <div className="flex items-center gap-2.5 rounded-bar border border-hairline bg-surface py-[5px] pl-4 pr-1.5 focus-within:border-olive">
        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          onFocus={() => { clearTimeout(blurTimer.current); setOpen(true) }}
          onBlur={() => { blurTimer.current = setTimeout(() => setOpen(false), 150) }}
          placeholder="Add to list"
          aria-label="Add to list"
          enterKeyHint="done"
          autoComplete="off"
          autoCapitalize="sentences"
          className="h-[46px] min-w-0 flex-1 bg-transparent text-base text-ink outline-none placeholder:text-ink-2"
        />
        <button type="submit" className="h-11 shrink-0 rounded-sm2 bg-olive px-5 text-[15px] font-semibold text-white active:bg-olive-dark">Add</button>
      </div>
      {suggestions.length > 0 && (
        <ul aria-label="Suggestions" className="-mx-5 mt-3 flex gap-2 overflow-x-auto px-5 no-scrollbar">
          {suggestions.map((s) => (
            <li key={s} className="shrink-0">
              <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => add(s)} className="flex h-11 items-center gap-1.5 whitespace-nowrap rounded-full bg-butter pl-3 pr-4 text-sm font-semibold text-ink">
                <Plus size={16} aria-hidden="true" />{s}
              </button>
            </li>
          ))}
        </ul>
      )}
    </form>
  )
}
