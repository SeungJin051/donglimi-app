import { useCallback } from 'react'

import { useInternetStatus } from '@/hooks/useInternetStatus'
import { useScrapStore, type Scrap } from '@/store/scrapStore'
import type { Notice } from '@/types/notice.type'
import { hapticMedium } from '@/utils/haptics'
import {
  enqueueScrapDelta,
  patchNoticeScrapCountInCaches,
  scheduleOnlineScrapSync,
} from '@/utils/scrapSync'
import { showSuccessToast } from '@/utils/toastUtils'

/**
 * 공지 스크랩 추가/해제를 모든 화면(공지·검색·인앱브라우저·스크랩 탭)에서
 * 일관되게 0ms 낙관적 업데이트(스토어 + 모든 캐시 scrap_count + 즉시 토스트)하고
 * 백그라운드에서 Firestore와 병합 동기화하는 공용 훅입니다.
 */
export function useToggleScrap() {
  const { isOnline } = useInternetStatus()

  const toggleScrap = useCallback(
    (
      notice: Notice,
      options?: {
        action?: 'add' | 'remove'
        scrapItem?: Scrap
        addToast?: string
        removeToast?: string
      }
    ) => {
      const { scraps, addScrap, removeScrap } = useScrapStore.getState()
      const currentlyScraped = scraps.some(
        (s) => s.notice.content_hash === notice.content_hash
      )
      const action = options?.action ?? (currentlyScraped ? 'remove' : 'add')

      // 이미 원하는 상태면 중복 처리 방지
      if (action === 'add' && currentlyScraped) return
      if (action === 'remove' && !currentlyScraped) return

      hapticMedium()

      const delta: 1 | -1 = action === 'add' ? 1 : -1

      // 1) Zustand 스크랩 목록 즉시 반영
      if (action === 'add') {
        addScrap(options?.scrapItem ?? { notice })
      } else {
        removeScrap(options?.scrapItem ?? { notice })
      }

      // 2) 공지 목록·인기 공지·검색 캐시 scrap_count 즉시 반영
      patchNoticeScrapCountInCaches(notice.content_hash, delta)

      // 3) 네트워크 왕복 대기 없이 즉시 사용자 피드백 토스트 표시
      showSuccessToast(
        action === 'add'
          ? (options?.addToast ?? '내 스크랩에 추가했어요')
          : (options?.removeToast ?? '내 스크랩에서 삭제했어요')
      )

      // 4) 백그라운드 Firestore 동기화 (오프라인이면 대기 큐, 온라인이면 해시별 병합 전송)
      if (!isOnline) {
        void enqueueScrapDelta(
          notice.content_hash,
          delta,
          notice.target_id,
          notice.docId
        )
      } else {
        scheduleOnlineScrapSync(notice, delta)
      }
    },
    [isOnline]
  )

  return { toggleScrap }
}
