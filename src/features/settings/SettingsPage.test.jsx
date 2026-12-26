import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent, act } from '@testing-library/react'
import { MemoryRouter } from 'react-router'

const signOut = vi.fn()
vi.mock('../../hooks/useAuth', () => ({ useAuth: () => ({ user: { id: 'u1' }, profile: { household_id: 'hh' }, signOut }) }))
const push = { supported: true, permission: 'granted', subscribed: true, requestPermission: vi.fn(async () => true), turnOff: vi.fn(async () => true) }
vi.mock('../../hooks/usePushNotifications', () => ({ usePushNotifications: () => push }))
vi.mock('../../lib/recovery', () => ({ loadNewestVersion: vi.fn() }))

import { loadNewestVersion } from '../../lib/recovery'
import { SyncStatusProvider } from '../../components/SyncStatus'
import SettingsPage from './SettingsPage'

const synced = { isOnline: true, pendingCount: 0, syncing: false, syncNow: vi.fn() }
const renderPage = (sync = synced) => render(<MemoryRouter><SyncStatusProvider value={sync}><SettingsPage /></SyncStatusProvider></MemoryRouter>)

beforeEach(() => {
  vi.clearAllMocks()
  Object.assign(push, { supported: true, permission: 'granted', subscribed: true })
})

describe('SettingsPage', () => {
  it('the nudges switch turns this phone off, and on again', async () => {
    const { unmount } = renderPage()
    const on = screen.getByRole('switch', { name: 'List nudges' })
    expect(on).toHaveAttribute('aria-checked', 'true')
    await act(async () => { fireEvent.click(on) })
    expect(push.turnOff).toHaveBeenCalledTimes(1)
    unmount()
    push.subscribed = false
    renderPage()
    await act(async () => { fireEvent.click(screen.getByRole('switch', { name: 'List nudges' })) })
    expect(push.requestPermission).toHaveBeenCalledTimes(1)
  })

  it('says why nudges cannot be turned on when the phone blocks them', () => {
    Object.assign(push, { permission: 'denied', subscribed: false })
    renderPage()
    expect(screen.getByRole('switch', { name: 'List nudges' })).toBeDisabled()
    expect(screen.getByText("Blocked in this phone's settings")).toBeInTheDocument()
  })

  it('signs out at once when everything is saved', () => {
    renderPage()
    expect(screen.getByText('Everything is saved')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Sign out' }))
    expect(signOut).toHaveBeenCalledTimes(1)
  })

  it('asks before signing out would lose changes that never reached the server', () => {
    renderPage({ ...synced, isOnline: false, pendingCount: 2 })
    expect(screen.getByText('2 changes waiting')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Sign out' }))
    expect(signOut).not.toHaveBeenCalled()
    expect(screen.getByRole('alert')).toHaveTextContent('Signing out loses them')
    fireEvent.click(screen.getByRole('button', { name: 'Sign out anyway' }))
    expect(signOut).toHaveBeenCalledTimes(1)
  })

  it('checks for a new version', () => {
    renderPage()
    fireEvent.click(screen.getByRole('button', { name: /Check for a new version/ }))
    expect(loadNewestVersion).toHaveBeenCalledTimes(1)
  })
})
