import { createContext, useContext } from 'react'

// Layout owns the one offline-sync instance; pages that show its state (the
// settings page) read it from here instead of starting a second one.
const SyncStatusContext = createContext({ isOnline: true, pendingCount: 0, syncing: false, syncNow: () => {} })

export const SyncStatusProvider = SyncStatusContext.Provider
export const useSyncStatus = () => useContext(SyncStatusContext)
