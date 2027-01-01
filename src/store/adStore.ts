import AsyncStorage from '@react-native-async-storage/async-storage'
import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'

import { MAX_DAILY_INTERSTITIAL_ADS } from '@/utils/adManager'
import { devLog, devWarn } from '@/utils/security'

export interface AdState {
  todayAdCount: number
  lastAdDate: string | null
  linkOpenCount: number
  homeFeedLoadMoreCount: number
  lastInterstitialAt: number
  lastAppOpenAt: number
  _hasHydrated: boolean
  setHasHydrated: (state: boolean) => void
  recordInterstitialShown: (now?: number) => void
  recordAppOpenShown: (now?: number) => void
  incrementLinkCount: () => number
  incrementHomeFeedLoadMoreCount: () => number
  resetLinkCount: () => void
  resetIfDateChanged: () => void
}

export const useAdStore = create<AdState>()(
  persist(
    (set, get) => ({
      todayAdCount: 0,
      lastAdDate: null,
      linkOpenCount: 0,
      homeFeedLoadMoreCount: 0,
      lastInterstitialAt: 0,
      lastAppOpenAt: 0,
      _hasHydrated: false,

      setHasHydrated: (state) => set({ _hasHydrated: state }),

      recordInterstitialShown: (now = Date.now()) => {
        const current = get().todayAdCount
        set({
          todayAdCount: Math.min(current + 1, MAX_DAILY_INTERSTITIAL_ADS),
          lastInterstitialAt: now,
        })
      },

      recordAppOpenShown: (now = Date.now()) => {
        set({ lastAppOpenAt: now })
      },

      incrementLinkCount: () => {
        const next = get().linkOpenCount + 1
        set({ linkOpenCount: next })
        return next
      },

      incrementHomeFeedLoadMoreCount: () => {
        const next = get().homeFeedLoadMoreCount + 1
        set({ homeFeedLoadMoreCount: next })
        return next
      },

      resetLinkCount: () => set({ linkOpenCount: 0 }),

      resetIfDateChanged: () => {
        try {
          const state = get()
          if (!state._hasHydrated) return

          const today = new Date().toDateString()
          if (state.lastAdDate !== today) {
            set({
              todayAdCount: 0,
              lastAdDate: today,
              homeFeedLoadMoreCount: 0,
            })
          }
        } catch (error) {
          devWarn('[adStore] resetIfDateChanged error:', error)
        }
      },
    }),
    {
      name: 'ad-storage',
      version: 1,
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({
        todayAdCount: state.todayAdCount,
        lastAdDate: state.lastAdDate,
        linkOpenCount: state.linkOpenCount,
        homeFeedLoadMoreCount: state.homeFeedLoadMoreCount,
        lastInterstitialAt: state.lastInterstitialAt,
        lastAppOpenAt: state.lastAppOpenAt,
      }),
      migrate: (persistedState: unknown) => {
        if (!persistedState || typeof persistedState !== 'object') {
          return {
            todayAdCount: 0,
            lastAdDate: null,
            linkOpenCount: 0,
            homeFeedLoadMoreCount: 0,
            lastInterstitialAt: 0,
            lastAppOpenAt: 0,
          }
        }
        const raw = persistedState as Partial<AdState>
        return {
          todayAdCount:
            typeof raw.todayAdCount === 'number' ? raw.todayAdCount : 0,
          lastAdDate:
            typeof raw.lastAdDate === 'string' ? raw.lastAdDate : null,
          linkOpenCount:
            typeof raw.linkOpenCount === 'number' ? raw.linkOpenCount : 0,
          homeFeedLoadMoreCount:
            typeof raw.homeFeedLoadMoreCount === 'number'
              ? raw.homeFeedLoadMoreCount
              : 0,
          lastInterstitialAt:
            typeof raw.lastInterstitialAt === 'number'
              ? raw.lastInterstitialAt
              : 0,
          lastAppOpenAt:
            typeof raw.lastAppOpenAt === 'number' ? raw.lastAppOpenAt : 0,
        }
      },
      onRehydrateStorage: () => (state) => {
        devLog('[adStore] hydration complete')
        state?.setHasHydrated(true)
      },
    }
  )
)
