import { useEffect, useRef } from 'react'

import * as Notifications from 'expo-notifications'
import { useRouter } from 'expo-router'
import {
  collection,
  doc,
  getDocs,
  limit,
  orderBy,
  query,
  updateDoc,
  where,
} from 'firebase/firestore'
import { AppState } from 'react-native'

import { isFirebaseInitialized, requireDb } from '@/config/firebaseConfig'
import { resolveExpoPushToken } from '@/hooks/usePushNotifications'
import { useInAppBrowser } from '@/providers/InAppBrowserProvider'
import { useNotificationCacheStore } from '@/store/notificationCacheStore'
import type {
  PushNotificationDoc,
  PushNotificationItem,
} from '@/types/notification.type'
import { sanitizeHttpUrl } from '@/utils/security'

const UNREAD_SYNC_COOLDOWN_MS = 30_000
let lastUnreadSyncAt = 0

function toCachedItem(docData: PushNotificationDoc): PushNotificationItem {
  const rawRead =
    typeof docData.is_read === 'boolean'
      ? docData.is_read
      : Boolean((docData as { read?: unknown }).read)

  return {
    id: docData.id,
    title: docData.title ?? '',
    body: docData.body ?? '',
    noticeLink: docData.noticeLink || docData.link,
    noticeId: docData.noticeId || docData.content_hash || docData.target_id,
    category: docData.category,
    department: docData.department,
    read: rawRead,
    createdAtMs:
      (docData.createdAt?.toMillis?.() as number | undefined) ??
      (docData.sent_at?.toMillis?.() as number | undefined) ??
      (docData.saved_at?.toMillis?.() as number | undefined) ??
      (docData.published_at?.toMillis?.() as number | undefined) ??
      Date.now(),
  }
}

async function resolveDeviceToken(): Promise<string | null> {
  const cached = useNotificationCacheStore.getState().token
  if (cached) return cached
  const fresh = await resolveExpoPushToken()
  if (fresh) {
    useNotificationCacheStore.getState().setToken(fresh)
  }
  return fresh
}

async function syncUnreadNotificationBadge(force = false): Promise<void> {
  if (!isFirebaseInitialized()) return
  const now = Date.now()
  if (!force && now - lastUnreadSyncAt < UNREAD_SYNC_COOLDOWN_MS) return
  lastUnreadSyncAt = now

  try {
    const token = await resolveDeviceToken()
    if (!token) return

    const db = requireDb()
    const col = collection(db, 'device_tokens', token, 'notifications')
    const q = query(
      col,
      where('is_read', '==', false),
      orderBy('createdAt', 'desc'),
      limit(15)
    )
    const snap = await getDocs(q)
    const unreadItems = snap.docs.map((d) =>
      toCachedItem({
        id: d.id,
        ...(d.data() as Omit<PushNotificationDoc, 'id'>),
      })
    )
    const last = snap.docs[snap.docs.length - 1]
    const lastCreatedAt =
      (last?.get?.('createdAt')?.toMillis?.() as number | undefined) ?? null
    useNotificationCacheStore.getState().setScopeData('unread', unreadItems, {
      lastCreatedAt,
      lastId: last?.id ?? null,
    })
  } catch {
    // 오프라인/일시 오류는 조용히 무시
  }
}

const ALLOWED_INTERNAL_ROUTES = new Set([
  '/(tabs)',
  '/(tabs)/notices',
  '/(tabs)/schedule',
  '/(tabs)/scrap',
  '/(tabs)/setting',
  '/notifications',
  '/homepage-search',
  '/notification-setting',
  '/managing-notification-subscriptions',
])

type ParsedNotificationTarget =
  | { kind: 'url'; url: string; title?: string; notificationId?: string }
  | {
      kind: 'route'
      route: string
      query?: string
      notificationId?: string
    }

function parseNotificationTarget(
  response: Notifications.NotificationResponse
): ParsedNotificationTarget {
  const data = (response.notification.request.content.data ?? {}) as Record<
    string,
    unknown
  >
  const notificationId =
    typeof data.notificationId === 'string' && data.notificationId.trim()
      ? data.notificationId.trim()
      : undefined

  // 1) 명시적 외부/공지 링크가 있는 경우 인앱 브라우저로 열기
  const rawLink = data.noticeLink ?? data.link
  if (typeof rawLink === 'string') {
    const safeUrl = sanitizeHttpUrl(rawLink)
    if (safeUrl) {
      const title = response.notification.request.content.title ?? undefined
      return { kind: 'url', url: safeUrl, title, notificationId }
    }
  }

  // 2) 허용된 앱 내부 경로가 지정된 경우
  if (
    typeof data.route === 'string' &&
    ALLOWED_INTERNAL_ROUTES.has(data.route)
  ) {
    const query =
      typeof data.query === 'string' && data.query.trim()
        ? data.query.trim().slice(0, 80)
        : undefined
    return { kind: 'route', route: data.route, query, notificationId }
  }

  // 3) 학사일정/내 마감 로컬 리마인더(링크 없음) → 일정 탭으로 이동
  const reminderKey =
    typeof data.reminderKey === 'string' ? data.reminderKey : ''
  if (
    data.type === 'academic' ||
    reminderKey.startsWith('academic:') ||
    reminderKey.startsWith('personal:')
  ) {
    return { kind: 'route', route: '/(tabs)/schedule', notificationId }
  }

  // 4) 그 외 링크 없는 일반 푸시 → 알림함으로 이동
  return { kind: 'route', route: '/notifications', notificationId }
}

async function markNotificationReadBestEffort(notificationId: string) {
  const cache = useNotificationCacheStore.getState()
  cache.updateItem('all', notificationId, { read: true })
  cache.removeItem('unread', notificationId)
  if (!isFirebaseInitialized()) return
  try {
    const token = await resolveDeviceToken()
    if (!token) return
    const db = requireDb()
    await updateDoc(
      doc(db, 'device_tokens', token, 'notifications', notificationId),
      {
        is_read: true,
      }
    )
  } catch {
    // 네트워크 오프라인 또는 이미 삭제된 문서 등은 조용히 무시
  }
}

/**
 * 푸시/로컬 알림 탭 시:
 * 1) 공지 링크가 있으면 OWASP 검증 후 전역 인앱 브라우저로 열기 (+ 전면 광고 쿨다운 규칙)
 * 2) 링크가 없는 학사/내 마감 리마인더는 일정 탭, 일반 푸시는 알림함 또는 지정 내부 경로로 이동
 * 3) notificationId가 포함된 경우 device_tokens/{token}/notifications 경로로 읽음 처리 및 배지 동기화
 * 4) 포그라운드 푸시 수신 및 앱 복귀 시 헤더 알림 종 배지(unread 캐시)를 자동 동기화
 */
export function useNotificationResponseLinkAd(enabled: boolean) {
  const { openUrl } = useInAppBrowser()
  const router = useRouter()
  const handledIdsRef = useRef<Set<string>>(new Set())

  // 앱 시작·포그라운드 복귀 시 아이콘 배지 정리 및 미읽음 알림 캐시 동기화
  useEffect(() => {
    if (!enabled) return
    Notifications.setBadgeCountAsync(0).catch(() => {})
    void syncUnreadNotificationBadge()

    const appSub = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        Notifications.setBadgeCountAsync(0).catch(() => {})
        void syncUnreadNotificationBadge()
      }
    })

    // 포그라운드 원격 푸시 수신 시 헤더 알림 종 배지 즉시 동기화
    const receivedSub = Notifications.addNotificationReceivedListener(
      (notification) => {
        const data = (notification.request.content.data ?? {}) as Record<
          string,
          unknown
        >
        const isLocalReminder =
          data.type === 'academic' ||
          data.type === 'notice' ||
          typeof data.reminderKey === 'string'
        if (!isLocalReminder) {
          void syncUnreadNotificationBadge(true)
        }
      }
    )

    return () => {
      appSub.remove()
      receivedSub.remove()
    }
  }, [enabled])

  useEffect(() => {
    if (!enabled) return

    const handleResponse = (response: Notifications.NotificationResponse) => {
      const target = parseNotificationTarget(response)
      const dedupeKey =
        response.notification.request.identifier ||
        `${target.kind}-${response.notification.date}`
      if (handledIdsRef.current.has(dedupeKey)) return
      handledIdsRef.current.add(dedupeKey)

      Notifications.setBadgeCountAsync(0).catch(() => {})
      if (target.notificationId) {
        void markNotificationReadBestEffort(target.notificationId)
      }

      if (target.kind === 'url') {
        openUrl(target.url, {
          title: target.title,
          trackAdOnClose: true,
        })
        return
      }

      if (target.route === '/homepage-search' && target.query) {
        router.push({
          pathname: '/homepage-search',
          params: { q: target.query },
        })
        return
      }

      router.push(target.route as Parameters<typeof router.push>[0])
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
  }, [enabled, openUrl, router])
}
