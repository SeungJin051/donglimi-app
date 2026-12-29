import { useEffect, useRef } from 'react'

import * as Notifications from 'expo-notifications'

import { useInAppBrowser } from '@/providers/InAppBrowserProvider'
import { sanitizeHttpUrl } from '@/utils/security'

function getNoticeLinkFromResponse(
  response: Notifications.NotificationResponse
): { url: string; title?: string } | null {
  const data = response.notification.request.content.data as
    | Record<string, unknown>
    | undefined
  if (!data) return null
  const raw = data.noticeLink ?? data.link
  if (typeof raw !== 'string') return null
  const safeUrl = sanitizeHttpUrl(raw)
  if (!safeUrl) return null

  const title = response.notification.request.content.title ?? undefined
  return { url: safeUrl, title }
}

/**
 * 푸시/로컬 알림 탭 시 data.noticeLink를 OWASP 검증 후 전역 인앱 브라우저로 열고
 * 닫힐 때 v2.0 쿨다운 전면 광고 규칙을 적용합니다.
 */
export function useNotificationResponseLinkAd(enabled: boolean) {
  const { openUrl } = useInAppBrowser()
  const handledIdsRef = useRef<Set<string>>(new Set())

  useEffect(() => {
    if (!enabled) return

    const handleResponse = (response: Notifications.NotificationResponse) => {
      const payload = getNoticeLinkFromResponse(response)
      if (!payload) return

      const id =
        response.notification.request.identifier ??
        `${payload.url}-${response.notification.date}`
      if (handledIdsRef.current.has(id)) return
      handledIdsRef.current.add(id)

      openUrl(payload.url, {
        title: payload.title,
        trackAdOnClose: true,
      })
    }

    let cancelled = false

    Notifications.getLastNotificationResponseAsync()
      .then((response) => {
        if (!cancelled && response) handleResponse(response)
      })
      .catch(() => {})

    const sub = Notifications.addNotificationResponseReceivedListener(
      (response) => {
        handleResponse(response)
      }
    )

    return () => {
      cancelled = true
      sub.remove()
    }
  }, [enabled, openUrl])
}
