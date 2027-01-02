import { useEffect, useRef } from 'react'

import { useQueryClient } from '@tanstack/react-query'

import { useInternetStatus } from '@/hooks/useInternetStatus'
import { flushScrapQueue } from '@/utils/scrapSync'

export function useRefetchOnReconnect() {
  const { isOnline } = useInternetStatus()
  const queryClient = useQueryClient()
  const prevOnline = useRef<boolean>(true)

  useEffect(() => {
    if (isOnline && prevOnline.current === false) {
      // 오프라인 동안 쌓인 스크랩 증감 큐를 먼저 Firestore에 반영한 뒤 활성 쿼리를 재조회
      void (async () => {
        await flushScrapQueue()
        await queryClient.refetchQueries({ type: 'active' })
      })()
    }
    prevOnline.current = Boolean(isOnline)
  }, [isOnline, queryClient])
}
