import { useState } from 'react'
import { Pencil, RefreshCw, Trash2 } from 'lucide-react'
import { Sheet } from '../../components/ui/Sheet'
import { Button } from '../../components/ui/Button'

function OptionRow({ icon: Icon, label, onClick, danger = false, disabled = false }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={`flex min-h-[56px] w-full items-center gap-3.5 border-t border-hairline text-left font-semibold disabled:opacity-40 ${danger ? 'text-danger-ink' : ''}`}
    >
      <Icon size={20} aria-hidden="true" />
      {label}
    </button>
  )
}

// Options sheet for the detail page. Deleting a recipe navigates away, which
// would flush an undo window at once, so this one asks first instead. So does
// refreshing: it replaces what someone may have edited by hand.
export function RecipeOptionsSheet({ open, recipe, refreshing, onClose, onEdit, onRefresh, onDelete }) {
  const [confirming, setConfirming] = useState(null) // 'delete' | 'refresh'
  const [deleting, setDeleting] = useState(false)

  const close = () => { setConfirming(null); onClose() }
  const confirmDelete = async () => {
    setDeleting(true)
    await onDelete()
    setDeleting(false)
    close()
  }

  return (
    <>
      <Sheet open={open && !confirming} onClose={close} title="Recipe options">
        <div className="pb-2">
          <OptionRow icon={Pencil} label="Edit recipe" onClick={() => { onClose(); onEdit() }} />
          {recipe.source_url && (
            <OptionRow icon={RefreshCw} label={refreshing ? 'Refreshing' : 'Refresh from link'} disabled={refreshing} onClick={() => setConfirming('refresh')} />
          )}
          <OptionRow icon={Trash2} label="Delete recipe" danger onClick={() => setConfirming('delete')} />
        </div>
      </Sheet>

      <Sheet
        open={open && confirming === 'delete'}
        onClose={close}
        title={`Delete ${recipe.name}?`}
        footer={
          <div className="flex gap-2">
            <Button variant="secondary" className="flex-1" onClick={close}>Keep it</Button>
            <Button variant="danger" className="flex-1" onClick={confirmDelete} disabled={deleting}>Delete recipe</Button>
          </div>
        }
      >
        <p className="pb-2 text-ink-2">This removes the recipe and its ingredients for everyone in the house.</p>
      </Sheet>

      <Sheet
        open={open && confirming === 'refresh'}
        onClose={close}
        title={`Replace ${recipe.name}?`}
        footer={
          <div className="flex gap-2">
            <Button variant="secondary" className="flex-1" onClick={close}>Keep mine</Button>
            <Button className="flex-1" onClick={() => { close(); onRefresh() }}>Replace it</Button>
          </div>
        }
      >
        <p className="pb-2 text-ink-2">
          This reads the original link again and replaces the name, photo, times, tags, steps and ingredients, including any changes you made. Your notes and meal type stay.
        </p>
      </Sheet>
    </>
  )
}
