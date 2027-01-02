import { useInfiniteQuery } from '@tanstack/react-query'
import {
  collection,
  DocumentData,
  getDocs,
  limit,
  orderBy,
  query,
  QueryDocumentSnapshot,
  startAfter,
  where,
} from 'firebase/firestore'

import { requireDb } from '@/config/firebaseConfig'
import { useCategoryFilterStore } from '@/store/categoryFilterStore'
import { Notice } from '@/types/notice.type'
import { mapFirestoreDocToNotice } from '@/utils/noticeMappers'

type FetchNoticesPageResult = {
  notices: Notice[]
  lastVisible?: QueryDocumentSnapshot<DocumentData>
  usedFallback?: boolean
}

function getNoticeTimestampMs(notice: Notice): number {
  const saved = notice.saved_at
  if (!saved) return 0
  if (typeof saved === 'object' && 'seconds' in saved) {
    return (saved.seconds ?? 0) * 1000
  }
  const parsed = new Date(saved as string | number | Date).getTime()
  return Number.isFinite(parsed) ? parsed : 0
}

const fetchNoticesPage = async ({
  pageParam,
  category,
  limitCount,
}: {
  pageParam?: QueryDocumentSnapshot<DocumentData>
  category?: string
  limitCount: number
}): Promise<FetchNoticesPageResult> => {
  const firestoreDb = requireDb()
  const noticesRef = collection(firestoreDb, 'notices')

  const base = category
    ? query(
        noticesRef,
        where('department', '==', category),
        orderBy('saved_at', 'desc')
      )
    : query(noticesRef, orderBy('saved_at', 'desc'))

  const q = pageParam
    ? query(base, startAfter(pageParam), limit(limitCount))
    : query(base, limit(limitCount))

  try {
    const snap = await getDocs(q)
    const docs = snap.docs
    const notices = docs.map(mapFirestoreDocToNotice)
    const lastVisible = docs.length > 0 ? docs[docs.length - 1] : undefined

    return { notices, lastVisible, usedFallback: false }
  } catch (err) {
    // 복합 인덱스(department + saved_at)가 아직 생성 중이거나 없을 때 단일 필드 조회 + 클라이언트 정렬로 자동 폴백
    const code = (err as { code?: string })?.code
    if (category && code === 'failed-precondition' && !pageParam) {
      const fallbackQuery = query(
        noticesRef,
        where('department', '==', category),
        limit(Math.max(limitCount * 5, 60))
      )
      const fallbackSnap = await getDocs(fallbackQuery)
      const notices = fallbackSnap.docs
        .map(mapFirestoreDocToNotice)
        .sort((a, b) => getNoticeTimestampMs(b) - getNoticeTimestampMs(a))
      return { notices, lastVisible: undefined, usedFallback: true }
    }
    throw err
  }
}

export const useFetchNotices = (
  limitCount = 10,
  options?: { ignoreCategoryFilter?: boolean }
) => {
  const { selectedCategory } = useCategoryFilterStore()
  const effectiveCategory = options?.ignoreCategoryFilter
    ? undefined
    : selectedCategory || undefined
  const categoryKey = effectiveCategory ?? 'all'

  return useInfiniteQuery({
    queryKey: ['notices', 'list', categoryKey, limitCount],
    queryFn: async ({ pageParam }) =>
      fetchNoticesPage({
        pageParam: pageParam as QueryDocumentSnapshot<DocumentData> | undefined,
        category: effectiveCategory,
        limitCount,
      }),
    initialPageParam: undefined as
      | QueryDocumentSnapshot<DocumentData>
      | undefined,
    getNextPageParam: (lastPage) => {
      if (lastPage.usedFallback) return undefined
      if (lastPage.notices.length < limitCount) return undefined
      return lastPage.lastVisible
    },
    staleTime: 10 * 60 * 1000,
    gcTime: 30 * 60 * 1000,
    refetchOnMount: false,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  })
}
