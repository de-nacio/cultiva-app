import { create } from 'zustand'
import { fullSync, isOnline } from '../services/sync.service'
import { getPendingActivities } from '../database/db'

type SyncPhase = 'idle' | 'syncing' | 'success' | 'error' | 'offline'

interface SyncState {
  phase: SyncPhase
  pendingCount: number
  lastSyncAt: string | null
  lastError: string | null
  synced: number
  conflicts: number

  sync: (farmId: string) => Promise<void>
  refreshPendingCount: () => Promise<void>
}

export const useSyncStore = create<SyncState>((set, get) => ({
  phase: 'idle',
  pendingCount: 0,
  lastSyncAt: null,
  lastError: null,
  synced: 0,
  conflicts: 0,

  sync: async (farmId: string) => {
    if (get().phase === 'syncing') return

    const online = await isOnline()
    if (!online) {
      set({ phase: 'offline' })
      return
    }

    set({ phase: 'syncing', lastError: null })
    try {
      const result = await fullSync(farmId)
      set({
        phase: 'success',
        lastSyncAt: result.serverTimestamp,
        synced: result.synced,
        conflicts: result.conflicts,
        pendingCount: 0,
      })
    } catch (e: any) {
      set({ phase: 'error', lastError: e.message ?? 'Erro na sincronização' })
    }
  },

  refreshPendingCount: async () => {
    const pending = await getPendingActivities()
    set({ pendingCount: pending.length })
  },
}))
