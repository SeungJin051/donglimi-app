import AsyncStorage from '@react-native-async-storage/async-storage'
import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'

import { Subscription } from '@/types/category.type'

interface SearchState {
  searchHistory: Subscription['name'][]
  addHistory: (searchTerm: string) => void
  removeHistory: (searchTerm: string) => void
  clearHistory: () => void
}

const MAX_SEARCH_HISTORY = 15

export const useSearchStore = create<SearchState>()(
  persist(
    (set) => ({
      searchHistory: [],
      addHistory: (searchTerm) => {
        const cleaned = searchTerm.trim()
        if (!cleaned) return

        set((state) => {
          const deduped = state.searchHistory.filter((item) => item !== cleaned)
          const next = [cleaned, ...deduped].slice(0, MAX_SEARCH_HISTORY)
          return { searchHistory: next }
        })
      },
      removeHistory: (searchTerm) => {
        set((state) => ({
          // 해당 검색어를 제외한 나머지 검색어를 반환
          searchHistory: state.searchHistory.filter(
            (item) => item !== searchTerm
          ),
        }))
      },
      clearHistory: () => {
        set({ searchHistory: [] })
      },
    }),
    {
      name: 'search-storage', // AsyncStorage 키
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({ searchHistory: state.searchHistory }), // 저장할 필드만 선택
    }
  )
)
