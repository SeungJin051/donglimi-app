import { useQuery } from '@tanstack/react-query'
import {
  collection,
  getDocs,
  limit,
  orderBy,
  query,
  where,
} from 'firebase/firestore'

import { requireDb } from '@/config/firebaseConfig'
import type { Notice } from '@/types/notice.type'
import { getTimeMs } from '@/utils/dateUtils'
import { mapFirestoreDocToNotice } from '@/utils/noticeMappers'

// 2026학년도 2학기(수강신청·장학 공지 시작인 2026-08-01 KST) 이후 공지만 인기 공지로 집계
const SEMESTER_2026_2_START_MS = new Date('2026-08-01T00:00:00+09:00').getTime()
// 장기 운영 시에도 과거 학기 공지가 고착되지 않도록 최근 180일 롤링 윈도우와 더 최신 시점을 적용
const ROLLING_WINDOW_MS = 180 * 24 * 60 * 60 * 1000
// 2025년 구 공지가 상위 55건 이상을 점유하므로 최신 2026~2027 공지가 잘리지 않도록 충분한 후보군 확보
const CANDIDATE_LIMIT = 150

async function fetchPopularNotices(maxCount: number): Promise<Notice[]> {
  const firestoreDb = requireDb()
  const noticesRef = collection(firestoreDb, 'notices')
  // 단일 필드 인덱스(scrap_count)만 사용해 별도 복합 인덱스 없이 동작
  const q = query(
    noticesRef,
    where('scrap_count', '>', 0),
    orderBy('scrap_count', 'desc'),
    limit(CANDIDATE_LIMIT)
  )
  const snap = await getDocs(q)

  const minSavedAtMs = Math.max(
    SEMESTER_2026_2_START_MS,
    Date.now() - ROLLING_WINDOW_MS
  )

  const seen = new Set<string>()
  const valid: Notice[] = []

  for (const d of snap.docs) {
    const notice = mapFirestoreDocToNotice(d)
    if (!notice.title || !notice.link || notice.scrap_count <= 0) continue
    if (getTimeMs(notice.saved_at) < minSavedAtMs) continue
    if (seen.has(notice.content_hash)) continue
    seen.add(notice.content_hash)
    valid.push(notice)
  }

  valid.sort((a, b) => {
    if (b.scrap_count !== a.scrap_count) return b.scrap_count - a.scrap_count
    return getTimeMs(b.saved_at) - getTimeMs(a.saved_at)
  })

  return valid.slice(0, maxCount)
}

/**
 * 2026학년도 2학기 이후 많이 스크랩된 인기 공지 상위 목록을 30분 캐시로 조회합니다.
 */
export function useFetchPopularNotices(maxCount = 5) {
  return useQuery({
    queryKey: ['notices', 'popular', '2026-2', maxCount],
    queryFn: () => fetchPopularNotices(maxCount),
    staleTime: 1000 * 60 * 30,
    gcTime: 1000 * 60 * 60,
  })
}
