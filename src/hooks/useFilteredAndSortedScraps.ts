import { useMemo } from 'react'

import type { Scrap } from '@/store/scrapStore'
import { getTimeMs } from '@/utils/dateUtils'

export function useFilteredAndSortedScraps(
  scraps: Scrap[],
  selectedDepartment: string | null,
  sortOrder: 'latest' | 'oldest',
  searchQuery = ''
): Scrap[] {
  return useMemo(() => {
    const q = searchQuery.trim().toLowerCase()

    const filtered = scraps.filter((item) => {
      if (selectedDepartment && item.notice.department !== selectedDepartment) {
        return false
      }
      if (q) {
        const titleMatch = item.notice.title?.toLowerCase().includes(q)
        const deptMatch = item.notice.department?.toLowerCase().includes(q)
        const tagMatch = item.notice.tags?.some((t) =>
          t.toLowerCase().includes(q)
        )
        return Boolean(titleMatch || deptMatch || tagMatch)
      }
      return true
    })

    return [...filtered].sort((a, b) => {
      const timeA = getTimeMs(a.notice.saved_at) || a.scrapedAt || 0
      const timeB = getTimeMs(b.notice.saved_at) || b.scrapedAt || 0
      return sortOrder === 'latest' ? timeB - timeA : timeA - timeB
    })
  }, [scraps, selectedDepartment, sortOrder, searchQuery])
}
