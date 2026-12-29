import AsyncStorage from '@react-native-async-storage/async-storage'
import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'

const MAX_READ_HISTORY = 500

interface ReadNoticeState {
  readHashes: string[]
  markRead: (contentHash: string) => void
  clearReadHistory: () => void
}

export const useReadNoticeStore = create<ReadNoticeState>()(
  persist(
    (set) => ({
      readHashes: [],
      markRead: (contentHash) => {
        if (!contentHash) return
        set((state) => {
          if (state.readHashes.includes(contentHash)) return state
          const next = [contentHash, ...state.readHashes]
          if (next.length > MAX_READ_HISTORY) {
            next.length = MAX_READ_HISTORY
          }
          return { readHashes: next }
        })
      },
      clearReadHistory: () => set({ readHashes: [] }),
    }),
    {
      name: 'read-notices-v1',
      version: 1,
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({ readHashes: state.readHashes }),
    }
  )
)
