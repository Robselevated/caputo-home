import { createContext, useContext, useEffect, useState, useCallback, useRef } from 'react'

// Lightweight toast system. `toast()` can be called from anywhere (hooks,
// plain modules); <ToastProvider> renders them.

const listeners = new Set()
let nextId = 1
const MAX_VISIBLE = 2
// Undo toasts are only pushed out once this many are showing: deleting three
// things in a row must not hide the first one's Undo while it still counts.
const MAX_WITH_ACTIONS = 3

// Which toast to drop when there are too many: the oldest plain message first,
// an Undo only when nothing else is left to drop.
export function evictionIndex(list) {
  if (list.length <= MAX_VISIBLE) return -1
  const plain = list.findIndex(t => !t.action)
  if (plain !== -1) return plain
  return list.length > MAX_WITH_ACTIONS ? 0 : -1
}

// `secondaryAction` sits before `action` (e.g. "Add to list" before "Undo").
export function toast({ message, action = null, secondaryAction = null, durationMs = 4000, tone = 'default' }) {
  const id = nextId++
  const entry = { id, message, action, secondaryAction, durationMs, tone }
  for (const listener of listeners) listener({ type: 'add', toast: entry })
  return id
}

toast.dismiss = (id) => {
  for (const listener of listeners) listener({ type: 'dismiss', id })
}

const ToastContext = createContext({ toast, dismiss: toast.dismiss })

export function useToast() {
  return useContext(ToastContext)
}

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([])
  const timers = useRef(new Map())

  const clearTimer = (id) => {
    const t = timers.current.get(id)
    if (t) clearTimeout(t)
    timers.current.delete(id)
  }

  const dismiss = useCallback((id) => {
    clearTimer(id)
    setToasts(prev => (prev.some(t => t.id === id) ? prev.filter(t => t.id !== id) : prev))
  }, [])

  useEffect(() => {
    const handle = (evt) => {
      if (evt.type === 'add') {
        setToasts(prev => {
          const next = [...prev, evt.toast]
          for (let i = evictionIndex(next); i !== -1; i = evictionIndex(next)) clearTimer(next.splice(i, 1)[0].id)
          return next
        })
        if (evt.toast.durationMs > 0) {
          timers.current.set(evt.toast.id, setTimeout(() => dismiss(evt.toast.id), evt.toast.durationMs))
        }
      } else if (evt.type === 'dismiss') {
        dismiss(evt.id)
      }
    }
    listeners.add(handle)
    const pending = timers.current
    return () => {
      listeners.delete(handle)
      for (const t of pending.values()) clearTimeout(t)
      pending.clear()
    }
  }, [dismiss])

  return (
    <ToastContext.Provider value={{ toast, dismiss }}>
      {children}
      <div
        aria-live="polite"
        className="fixed left-0 right-0 z-[70] flex flex-col items-center gap-2 px-5 pointer-events-none bottom-[calc(94px+var(--nav-extra,0px)+env(safe-area-inset-bottom,0px))]"
      >
        {toasts.map(t => (
          <div
            key={t.id}
            role="status"
            className={`pointer-events-auto flex items-center gap-1.5 min-h-[50px] max-w-full rounded-[25px] py-1 pl-5 pr-5 text-[15px] font-semibold text-white shadow-toast animate-slide-down ${
              t.tone === 'error' ? 'bg-danger-ink' : 'bg-ink'
            }`}
          >
            <span className="min-w-0 flex-1 py-1.5">{t.message}</span>
            {t.secondaryAction && (
              <button
                type="button"
                onClick={() => { t.secondaryAction.onClick?.(); dismiss(t.id) }}
                className="shrink-0 h-[42px] pl-3 pr-1 font-bold text-butter active:opacity-70"
              >
                {t.secondaryAction.label}
              </button>
            )}
            {t.action && (
              <button
                type="button"
                onClick={() => { t.action.onClick?.(); dismiss(t.id) }}
                className="shrink-0 h-[42px] pl-3 pr-1 font-bold text-butter active:opacity-70"
              >
                {t.action.label}
              </button>
            )}
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  )
}
