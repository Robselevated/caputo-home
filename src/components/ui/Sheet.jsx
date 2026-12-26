import { useEffect, useId, useRef } from 'react'
import { createPortal } from 'react-dom'
import { X } from 'lucide-react'
import { IconButton } from './IconButton'

const FOCUSABLE = 'a[href], button, input, select, textarea, [tabindex]'
const tabbable = (root) => [...root.querySelectorAll(FOCUSABLE)]
  .filter(el => !el.disabled && el.tabIndex >= 0 && el.getAttribute('aria-hidden') !== 'true')

// Bottom sheet: portal, slide-up, backdrop and Escape close it, body scroll is
// locked while open, and focus goes back to whatever opened it. The panel
// itself takes focus (not its first field) so opening a sheet never pops the
// keyboard; a form that wants the keyboard sets autoFocus on its field. onClose
// is read through a ref so a parent re-render never re-runs the focus dance.
export function Sheet({ open, onClose, title, children, footer, size = 'sheet' }) {
  const titleId = useId()
  const panelRef = useRef(null)
  const onCloseRef = useRef(onClose)
  onCloseRef.current = onClose

  useEffect(() => {
    if (!open) return
    const opener = document.activeElement
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    // Escape closes; Tab and Shift+Tab wrap inside the panel so keyboard and
    // switch-control users cannot land on the page behind the sheet.
    const onKey = (e) => {
      if (e.key === 'Escape') { onCloseRef.current?.(); return }
      if (e.key !== 'Tab' || !panelRef.current) return
      const focusable = tabbable(panelRef.current)
      if (focusable.length === 0) { e.preventDefault(); panelRef.current.focus(); return }
      const first = focusable[0]
      const last = focusable[focusable.length - 1]
      const active = document.activeElement
      if (e.shiftKey && (active === first || active === panelRef.current)) { e.preventDefault(); last.focus() }
      else if (!e.shiftKey && (active === last || !panelRef.current.contains(active))) { e.preventDefault(); first.focus() }
    }
    document.addEventListener('keydown', onKey)
    // Let a field's own autoFocus win if it already ran on mount.
    const panel = panelRef.current
    if (panel && !panel.contains(document.activeElement)) panel.focus()
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = prevOverflow
      opener?.focus?.()
    }
  }, [open])

  if (!open) return null

  return createPortal(
    <div className="fixed inset-0 z-[60] flex items-end justify-center">
      <div
        data-testid="sheet-backdrop"
        className="absolute inset-0 touch-none bg-ink/50 animate-fade-in"
        onClick={() => onCloseRef.current?.()}
      />
      <div
        ref={panelRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className={`relative w-full max-w-md flex flex-col bg-ground shadow-sheet animate-sheet-up outline-none pb-[max(env(safe-area-inset-bottom,0px),1rem)] ${size === 'full' ? 'h-[100dvh] max-h-none pt-[env(safe-area-inset-top,0px)]' : 'max-h-[88dvh] rounded-t-[30px]'}`}
      >
        <div className="flex items-center justify-between gap-3 pb-3 pl-5 pr-4 pt-5">
          <h2 id={titleId} className="min-w-0 flex-1 font-heading text-[25px] font-extrabold leading-[1.08] tracking-[-0.025em] text-olive-dark">{title}</h2>
          <IconButton label="Close" variant="control" onClick={() => onCloseRef.current?.()} data-sheet-close="true">
            <X size={22} aria-hidden="true" />
          </IconButton>
        </div>
        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-5 pb-3 pt-1">{children}</div>
        {footer && <div className="px-5 pt-3">{footer}</div>}
      </div>
    </div>,
    document.body
  )
}
