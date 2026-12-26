import { useState } from 'react'
import { useLocation, useNavigate } from 'react-router'
import { Bell, CircleCheck, CloudOff, LogOut, RefreshCw } from 'lucide-react'
import { useAuth } from '../../hooks/useAuth'
import { usePushNotifications } from '../../hooks/usePushNotifications'
import { useSyncStatus } from '../../components/SyncStatus'
import { Logo } from '../../components/Logo'
import { SubPageHeader } from '../../components/ui/BackButton'
import { Button } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { Switch } from '../../components/ui/Switch'
import { toast } from '../../components/ui/Toast'
import { BUILD_ID } from '../../lib/buildId'
import { loadNewestVersion } from '../../lib/recovery'

const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`

function RowText({ title, hint }) {
  return (
    <span className="min-w-0 flex-1">
      <span className="block font-semibold">{title}</span>
      <span className="block text-sm text-ink-2">{hint}</span>
    </span>
  )
}

function syncText({ isOnline, pendingCount, syncing }) {
  if (syncing) return { title: 'Saving', hint: `Sending ${plural(pendingCount, 'change')}` }
  if (pendingCount > 0) return { title: `${plural(pendingCount, 'change')} waiting`, hint: isOnline ? 'Tap to send now' : 'Sends when you are back online' }
  return isOnline
    ? { title: 'Everything is saved', hint: 'Both phones see the same lists' }
    : { title: 'You are offline', hint: 'Changes save on this phone and send later' }
}

function NudgesRow({ userId, householdId }) {
  const { supported, permission, subscribed, requestPermission, turnOff } = usePushNotifications(userId, householdId)
  const [busy, setBusy] = useState(false)
  const blocked = supported && permission === 'denied'

  const change = async (on) => {
    setBusy(true)
    const ok = on ? await requestPermission() : await turnOff()
    setBusy(false)
    if (!ok) toast({ message: on ? "Couldn't turn nudges on" : "Couldn't turn nudges off", tone: 'error' })
  }

  const hint = !supported
    ? 'Add the app to your home screen to use these'
    : blocked ? "Blocked in this phone's settings" : 'When the other phone changes the grocery list'

  return (
    <div className="flex min-h-[72px] items-center gap-3.5 py-2">
      <Bell size={21} aria-hidden="true" className="shrink-0" />
      <RowText title="List nudges" hint={hint} />
      <Switch label="List nudges" checked={subscribed} disabled={busy || !supported || blocked} onChange={change} />
    </div>
  )
}

export default function SettingsPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const { user, profile, signOut } = useAuth()
  const sync = useSyncStatus()
  const [checking, setChecking] = useState(false)
  const [confirmLeave, setConfirmLeave] = useState(false)
  const { title, hint } = syncText(sync)
  const SyncIcon = sync.isOnline ? CircleCheck : CloudOff

  // 'default' is the first entry of this visit, so there is nothing to go back to.
  const back = () => (location.key === 'default' ? navigate('/grocery') : navigate(-1))

  // Signing out drops changes that never reached the server, so ask first.
  const handleSignOut = () => {
    if (sync.pendingCount > 0 && !confirmLeave) { setConfirmLeave(true); return }
    signOut()
  }

  return (
    <div className="flex flex-col gap-3.5 px-5">
      <div className="mb-1.5"><SubPageHeader title="Settings" label="Back" onClick={back} /></div>

      <div className="flex items-center gap-4 rounded-hero bg-olive p-[18px] text-white">
        <Logo size={64} className="bg-olive-dark" />
        <div>
          <p className="font-heading text-[21px] font-bold leading-[1.1]">Caputo Home</p>
          <p className="mt-1 text-[15px] text-olive-pale">One shared sign-in for both phones</p>
        </div>
      </div>

      <Card className="px-4 py-1">
        <NudgesRow userId={user?.id} householdId={profile?.household_id} />
        <button type="button" disabled={!sync.pendingCount || !sync.isOnline || sync.syncing} onClick={sync.syncNow} className="flex min-h-[64px] w-full items-center gap-3.5 border-t border-hairline py-2 text-left">
          <SyncIcon size={21} aria-hidden="true" className="shrink-0" />
          <RowText title={title} hint={hint} />
        </button>
        <button type="button" disabled={checking} onClick={() => { setChecking(true); loadNewestVersion() }} className="flex min-h-[64px] w-full items-center gap-3.5 border-t border-hairline py-2 text-left">
          <RefreshCw size={21} aria-hidden="true" className={`shrink-0 ${checking ? 'animate-spin' : ''}`} />
          <RowText title="Check for a new version" hint={`Version ${BUILD_ID}`} />
        </button>
      </Card>

      {confirmLeave && (
        <p role="alert" className="rounded-row bg-danger-tile px-4 py-3 text-sm font-semibold text-danger-ink">
          {plural(sync.pendingCount, 'change')} on this phone not sent yet. Signing out loses {sync.pendingCount === 1 ? 'it' : 'them'}.
        </p>
      )}
      <Button variant={confirmLeave ? 'danger' : 'secondary'} onClick={handleSignOut}>
        <LogOut size={19} aria-hidden="true" />{confirmLeave ? 'Sign out anyway' : 'Sign out'}
      </Button>
    </div>
  )
}
