import { useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { X } from 'lucide-react'
import { IconButton } from '../../components/ui/IconButton'
import { Button } from '../../components/ui/Button'
import { Tick } from '../../components/ui/CheckCircle'
import { amountOf } from './GroceryItemRow'
import { storeLabel } from './storeTheme'

const byOrder = (a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0)

// Full-screen list for one store at a time, with big rows. Checking is the
// same check-off as on the page: the item leaves the list a few seconds later.
// `cart` remembers what was checked here so the count keeps its total and the
// row stays in view after that.
export function ShoppingView({ items, stores, initialStore, onCheck, onPutBack, onClose }) {
  const [store, setStore] = useState(initialStore)
  const [cart, setCart] = useState(() => new Map())
  const panelRef = useRef(null)
  const onCloseRef = useRef(onClose)
  onCloseRef.current = onClose

  useEffect(() => {
    const opener = document.activeElement
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    panelRef.current?.focus()
    const onKey = (e) => { if (e.key === 'Escape') onCloseRef.current() }
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = prevOverflow
      opener?.focus?.()
    }
  }, [])

  const live = useMemo(() => new Set(items.map(i => i.id)), [items])
  const all = [...items, ...[...cart.values()].filter(i => !live.has(i.id)).map(i => ({ ...i, checked: true, gone: true }))]
  const names = [...new Set([...stores, ...all.map(i => storeLabel(i.store))])]
  const rows = all.filter(i => storeLabel(i.store) === store).sort(byOrder)
  const done = rows.filter(i => i.checked).length

  const toggle = (item) => {
    if (item.checked) {
      setCart(prev => { const next = new Map(prev); next.delete(item.id); return next })
      if (item.gone) {
        const { gone, id, created_at, checked_at, ...row } = item
        onPutBack(row)
      } else onCheck(item)
      return
    }
    setCart(prev => new Map(prev).set(item.id, item))
    onCheck(item)
  }

  return createPortal(
    <div
      ref={panelRef}
      tabIndex={-1}
      role="dialog"
      aria-modal="true"
      aria-label={`Shopping at ${store}`}
      className="fixed inset-0 z-[55] flex flex-col bg-olive text-white outline-none animate-fade-in"
    >
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain pt-[max(env(safe-area-inset-top,0px),1rem)]">
        <div className="mx-auto max-w-md px-5 pb-5">
          <div className="mb-[18px] flex items-center gap-3">
            <IconButton label="Stop shopping" variant="dark" size={46} onClick={onClose}><X size={21} aria-hidden="true" /></IconButton>
            <div role="group" aria-label="Store" className="flex min-w-0 flex-1 gap-1.5 overflow-x-auto no-scrollbar">
              {names.map((s, i) => (
                <button
                  key={s}
                  type="button"
                  aria-pressed={s === store}
                  onClick={() => setStore(s)}
                  className={`h-11 shrink-0 whitespace-nowrap rounded-full px-3.5 text-sm font-semibold ${i === 0 ? 'ml-auto' : ''} ${s === store ? 'bg-butter text-ink' : 'bg-olive-dark text-white'}`}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
          <h1 className="font-heading text-[46px] font-extrabold leading-none tracking-[-0.04em]">{store}</h1>
          <p role="status" className="mb-3.5 mt-2 text-[17px] text-olive-pale">{done} of {rows.length} in the cart</p>
          <div aria-hidden="true" className="mb-5 h-2.5 overflow-hidden rounded-full bg-olive-dark">
            <div className="h-full rounded-full bg-butter transition-[width]" style={{ width: `${rows.length ? (done / rows.length) * 100 : 0}%` }} />
          </div>
          <div className="flex flex-col gap-2.5">
            {rows.map(item => (
              <button
                key={item.id}
                type="button"
                role="checkbox"
                aria-checked={!!item.checked}
                aria-label={item.name}
                onClick={() => toggle(item)}
                className={`flex min-h-[78px] w-full items-center gap-4 rounded-[24px] bg-surface px-5 py-3 text-left text-ink transition-opacity ${item.checked ? 'opacity-60' : ''}`}
              >
                <Tick checked={!!item.checked} size={34} />
                <span className="min-w-0 flex-1">
                  <span className={`block font-heading text-[22px] font-bold leading-[1.15] tracking-[-0.02em] ${item.checked ? 'line-through' : ''}`}>{item.name}</span>
                  <span className="block text-[15px] text-ink-2">{[amountOf(item), item.notes].filter(Boolean).join(', ')}</span>
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>
      <div className="mx-auto w-full max-w-md px-5 pt-2.5 pb-[max(env(safe-area-inset-bottom,0px),1.5rem)]">
        <Button variant="butter" className="w-full" onClick={onClose}>Done shopping</Button>
      </div>
    </div>,
    document.body
  )
}
