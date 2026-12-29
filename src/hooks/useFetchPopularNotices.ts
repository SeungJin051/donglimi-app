import { useQuery } from '@tanstack/react-query'
import { collection, getDocs, limit, orderBy, query } from 'firebase/firestore'

import { requireDb } from '@/config/firebaseConfig'
import type { Notice } from '@/types/notice.type'
import { mapFirestoreDocToNotice } from '@/utils/noticeMappers'

async function fetchPopularNotices(maxCount: number): Promise<Notice[]> {
  const firestoreDb = requireDb()
  const noticesRef = collection(firestoreDb, 'notices')
  // 단일 필드 orderBy로 별도 복합 인덱스 없이 동작
  const q = query(
    noticesRef,
    orderBy('scrap_count', 'desc'),
    limit(maxCount + 5)
  )
  const snap = await getDocs(q)

  const seen = new Set<string>()
  const valid: Notice[] = []

  for (const d of snap.docs) {
    const notice = mapFirestoreDocToNotice(d)
    if (!notice.title || !notice.link || notice.scrap_count <= 0) continue
    if (seen.has(notice.content_hash)) continue
    seen.add(notice.content_hash)
    valid.push(notice)
    if (valid.length >= maxCount) break
  }

  return valid
}

/**
 * 많이 스크랩된 인기 공지 상위 목록을 30분 캐시로 조회합니다.
 */
export function useFetchPopularNotices(maxCount = 5) {
  return useQuery({
    queryKey: ['notices', 'popular', maxCount],
    queryFn: () => fetchPopularNotices(maxCount),
    staleTime: 1000 * 60 * 30,
    gcTime: 1000 * 60 * 60,
  })
}
