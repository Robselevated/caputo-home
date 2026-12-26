import { CloudOff, RefreshCw } from 'lucide-react'

export default function OfflineIndicator({ isOnline, pendingCount, syncing, onSync }) {
  if (isOnline && pendingCount === 0) return null
  const changes = `${pendingCount} change${pendingCount !== 1 ? 's' : ''} to sync`
  return (
    <div className="mx-5 mb-4 flex min-h-[60px] items-center justify-between gap-3 rounded-bar bg-butter py-2 pl-3.5 pr-2 text-sm font-semibold text-ink">
      <span className="flex items-center gap-2.5">
        {isOnline ? <RefreshCw size={20} aria-hidden="true" /> : <CloudOff size={20} aria-hidden="true" />}
        {isOnline ? changes : `Offline${pendingCount > 0 ? `, ${changes}` : ''}`}
      </span>
      {isOnline && pendingCount > 0 && (
        <button type="button" onClick={onSync} disabled={syncing} className="h-11 rounded-full bg-ink px-4 text-sm font-semibold text-white disabled:opacity-50">
          {syncing ? 'Syncing' : 'Sync now'}
        </button>
      )}
    </div>
  )
}
