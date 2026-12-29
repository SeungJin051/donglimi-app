import AsyncStorage from '@react-native-async-storage/async-storage'
import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'

import { Subscription } from '@/types/category.type'

interface CategoryStore {
  subscribedCategories: Subscription[]
  setSubscribedCategories: (categories: Subscription[]) => void
}

export const useCategoryStore = create<CategoryStore>()(
  persist(
    (set) => ({
      subscribedCategories: [],
      setSubscribedCategories: (categories) =>
        set({
          subscribedCategories: Array.isArray(categories) ? categories : [],
        }),
    }),
    {
      name: 'category-storage',
      version: 1,
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({
        subscribedCategories: state.subscribedCategories,
      }),
      migrate: (persistedState: unknown) => {
        if (!persistedState || typeof persistedState !== 'object') {
          return { subscribedCategories: [] }
        }
        const raw = persistedState as { subscribedCategories?: unknown }
        return {
          subscribedCategories: Array.isArray(raw.subscribedCategories)
            ? (raw.subscribedCategories as Subscription[])
            : [],
        }
      },
    }
  )
)
