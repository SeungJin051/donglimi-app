import AsyncStorage from '@react-native-async-storage/async-storage'
import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'

export const SUGGESTED_KEYWORDS = [
  '장학',
  '근로',
  '기숙사',
  '계절학기',
  '수강신청',
  '현장실습',
  '졸업',
  '인턴',
  '교환학생',
  '공모전',
] as const

const MAX_KEYWORDS = 12

interface KeywordState {
  keywords: string[]
  addKeyword: (raw: string) => boolean
  removeKeyword: (keyword: string) => void
  clearKeywords: () => void
}

export const useKeywordStore = create<KeywordState>()(
  persist(
    (set, get) => ({
      keywords: [],
      addKeyword: (raw) => {
        const cleaned = raw.trim().replace(/^#+/, '').slice(0, 20)
        if (!cleaned) return false
        const current = get().keywords
        if (current.length >= MAX_KEYWORDS) return false
        if (current.some((k) => k.toLowerCase() === cleaned.toLowerCase())) {
          return false
        }
        set({ keywords: [...current, cleaned] })
        return true
      },
      removeKeyword: (keyword) =>
        set((state) => ({
          keywords: state.keywords.filter((k) => k !== keyword),
        })),
      clearKeywords: () => set({ keywords: [] }),
    }),
    {
      name: 'interest-keywords-v1',
      version: 1,
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({ keywords: state.keywords }),
    }
  )
)

/** 공지 제목과 일치하는 사용자의 관심 키워드 목록 반환 */
export function matchInterestKeywords(
  title: string,
  keywords: string[]
): string[] {
  if (!title || keywords.length === 0) return []
  const lower = title.toLowerCase()
  return keywords.filter((kw) => kw && lower.includes(kw.toLowerCase()))
}
