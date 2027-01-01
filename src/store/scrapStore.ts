import AsyncStorage from '@react-native-async-storage/async-storage'
import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'

import { Notice } from '@/types/notice.type'

export interface Scrap {
  notice: Notice
  scrapedAt?: number
}

export interface ScrapState {
  scraps: Scrap[]
  sortPreference: 'latest' | 'oldest'
  addScrap: (scrap: Scrap) => void
  removeScrap: (scrap: Scrap) => void
  setSortPreference: (sort: 'latest' | 'oldest') => void
  clearScraps: () => void
}

export const useScrapStore = create<ScrapState>()(
  persist(
    (set) => ({
      scraps: [],
      sortPreference: 'latest',
      addScrap: (scrap: Scrap) =>
        set((state) => {
          const exists = state.scraps.some(
            (s) => s.notice.content_hash === scrap.notice.content_hash
          )
          if (exists) return state
          return {
            scraps: [
              {
                notice: scrap.notice,
                scrapedAt: scrap.scrapedAt ?? Date.now(),
              },
              ...state.scraps,
            ],
          }
        }),
      removeScrap: (scrap: Scrap) =>
        set((state) => ({
          scraps: state.scraps.filter(
            (s) => s.notice.content_hash !== scrap.notice.content_hash
          ),
        })),
      setSortPreference: (sort) => set({ sortPreference: sort }),
      clearScraps: () => set({ scraps: [], sortPreference: 'latest' }),
    }),
    {
      name: 'scraps',
      version: 1,
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({
        scraps: state.scraps,
        sortPreference: state.sortPreference,
      }),
      migrate: (persistedState: unknown) => {
        if (!persistedState || typeof persistedState !== 'object') {
          return { scraps: [], sortPreference: 'latest' as const }
        }
        const raw = persistedState as Partial<ScrapState>
        return {
          scraps: Array.isArray(raw.scraps) ? raw.scraps : [],
          sortPreference:
            raw.sortPreference === 'oldest' ? 'oldest' : ('latest' as const),
        }
      },
    }
  )
)
