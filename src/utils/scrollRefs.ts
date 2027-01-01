import type { RefObject } from 'react'

export interface ScrollableListHandle {
  scrollToOffset?: (params: { offset: number; animated?: boolean }) => void
  scrollTo?: (params: { y: number; animated?: boolean }) => void
}

const tabScrollRefs = new Map<string, RefObject<ScrollableListHandle | null>>()

export const registerTabScrollRef = (
  tabName: string,
  ref: RefObject<ScrollableListHandle | null> | null
) => {
  if (!ref) {
    tabScrollRefs.delete(tabName)
    return
  }
  tabScrollRefs.set(tabName, ref)
}

export const scrollTabToTop = (tabName: string) => {
  const handle = tabScrollRefs.get(tabName)?.current
  if (!handle) return
  if (typeof handle.scrollToOffset === 'function') {
    handle.scrollToOffset({ offset: 0, animated: true })
  } else if (typeof handle.scrollTo === 'function') {
    handle.scrollTo({ y: 0, animated: true })
  }
}

// 기존 공지 탭 호환 헬퍼
export const setHomeScrollRef = (
  ref: RefObject<ScrollableListHandle | null> | null
) => {
  registerTabScrollRef('notices', ref)
}

export const scrollHomeToTop = () => {
  scrollTabToTop('notices')
}
