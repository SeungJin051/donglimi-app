import { useCallback, useEffect, useMemo, useRef, useState } from 'react'

import {
  collection,
  deleteDoc,
  doc,
  DocumentData,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  QueryDocumentSnapshot,
  startAfter,
  Unsubscribe,
  updateDoc,
  where,
} from 'firebase/firestore'

import { requireDb } from '@/config/firebaseConfig'
import { usePushNotifications } from '@/hooks/usePushNotifications'
import {
  NotificationScope,
  useNotificationCacheStore,
} from '@/store/notificationCacheStore'
import {
  PushNotificationDoc,
  PushNotificationItem,
} from '@/types/notification.type'
import { devWarn } from '@/utils/security'

type UseFetchNotificationOptions = {
  pageSize?: number
  realtime?: boolean
  filterUnread?: boolean
}

function toItem(docData: PushNotificationDoc): PushNotificationItem {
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

export function useFetchNotification(
  options: UseFetchNotificationOptions = {}
) {
  const { getPushToken } = usePushNotifications()
  const pageSize = options.pageSize ?? 20
  const enableRealtime = options.realtime ?? false
  const filterUnread = Boolean(options.filterUnread)

  const [loading, setLoading] = useState<boolean>(false)
  const [error, setError] = useState<string | null>(null)
  const [items, setItems] = useState<PushNotificationItem[]>([])
  const [loadingMore, setLoadingMore] = useState<boolean>(false)
  const [hasMore, setHasMore] = useState<boolean>(true)

  const getCacheState = useNotificationCacheStore.getState

  const tokenRef = useRef<string | null>(null)
  const unsubRef = useRef<Unsubscribe | null>(null)
  const lastDocRef = useRef<QueryDocumentSnapshot<DocumentData> | null>(null)
  const paginatedTailRef = useRef<PushNotificationItem[]>([])
  const hasPaginatedRef = useRef<boolean>(false)
  const deletingIdsRef = useRef<Set<string>>(new Set())
  const isDeletingAllRef = useRef<boolean>(false)
  const isMarkingAllRef = useRef<boolean>(false)

  const fetchToken = useCallback(async (): Promise<string | null> => {
    const token = await getPushToken()
    tokenRef.current = token
    return token
  }, [getPushToken])

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const token = tokenRef.current ?? (await fetchToken())
      if (!token) {
        setItems([])
        setHasMore(false)
        setLoading(false)
        return
      }

      const scope: NotificationScope = filterUnread ? 'unread' : 'all'
      const cacheState = getCacheState()
      if (cacheState.token !== token) cacheState.setToken(token)
      const cached = cacheState.scopes[scope]
      if (cached?.items?.length) {
        setItems(cached.items)
      }

      const firestoreDb = requireDb()
      const col = collection(
        firestoreDb,
        'device_tokens',
        token,
        'notifications'
      )
      const base = filterUnread
        ? query(col, where('is_read', '==', false))
        : query(col)
      const q = query(base, orderBy('createdAt', 'desc'), limit(pageSize))

      // realtime 모드일 때는 getDocs + onSnapshot 이중 읽기를 하지 않고 onSnapshot 단일 구독만 사용
      if (enableRealtime) {
        unsubRef.current?.()
        unsubRef.current = onSnapshot(
          q,
          (ss) => {
            const firstPage = ss.docs.map((d) =>
              toItem({
                id: d.id,
                ...(d.data() as Omit<PushNotificationDoc, 'id'>),
              })
            )
            // 페이지네이션으로 추가 로드된 하위 항목만 유지 (삭제된 1페이지 항목 부활 방지)
            const firstIds = new Set(firstPage.map((x) => x.id))
            const tail = paginatedTailRef.current.filter(
              (x) => !firstIds.has(x.id)
            )
            paginatedTailRef.current = tail
            setItems([...firstPage, ...tail])
            if (!lastDocRef.current && ss.docs.length > 0) {
              lastDocRef.current = ss.docs[ss.docs.length - 1]
            }
            if (!hasPaginatedRef.current) {
              setHasMore(ss.docs.length === pageSize)
            }

            const last = ss.docs[ss.docs.length - 1]
            const lastCreatedAt =
              (last?.get?.('createdAt')?.toMillis?.() as number | undefined) ??
              null
            getCacheState().setScopeData(scope, firstPage, {
              lastCreatedAt,
              lastId: last?.id ?? null,
            })
            setLoading(false)
          },
          (err) => {
            devWarn('[useFetchNotification] snapshot error:', err)
            setError('알림을 불러오지 못했어요.')
            setLoading(false)
          }
        )
        return
      }

      const snap = await getDocs(q)
      const data: PushNotificationItem[] = snap.docs.map((d) =>
        toItem({ id: d.id, ...(d.data() as Omit<PushNotificationDoc, 'id'>) })
      )

      setItems(data)
      lastDocRef.current =
        snap.docs.length > 0 ? snap.docs[snap.docs.length - 1] : null
      setHasMore(snap.docs.length === pageSize)

      const last = snap.docs[snap.docs.length - 1]
      const lastCreatedAt =
        (last?.get?.('createdAt')?.toMillis?.() as number | undefined) ?? null
      getCacheState().setScopeData(scope, data, {
        lastCreatedAt,
        lastId: last?.id ?? null,
      })
      setLoading(false)
    } catch (e: unknown) {
      devWarn('[useFetchNotification] load error:', e)
      setError('알림을 불러오지 못했어요.')
      setLoading(false)
    }
  }, [enableRealtime, fetchToken, pageSize, filterUnread, getCacheState])

  const loadMore = useCallback(async () => {
    if (loadingMore || !hasMore) return
    setLoadingMore(true)
    try {
      const token = tokenRef.current ?? (await fetchToken())
      if (!token) {
        setLoadingMore(false)
        return
      }
      const firestoreDb = requireDb()
      const scope: NotificationScope = filterUnread ? 'unread' : 'all'
      const col = collection(
        firestoreDb,
        'device_tokens',
        token,
        'notifications'
      )
      const base = filterUnread
        ? query(col, where('is_read', '==', false))
        : query(col)

      const q = lastDocRef.current
        ? query(
            base,
            orderBy('createdAt', 'desc'),
            startAfter(lastDocRef.current),
            limit(pageSize)
          )
        : query(base, orderBy('createdAt', 'desc'), limit(pageSize))

      const snap = await getDocs(q)
      const data: PushNotificationItem[] = snap.docs.map((d) =>
        toItem({ id: d.id, ...(d.data() as Omit<PushNotificationDoc, 'id'>) })
      )

      hasPaginatedRef.current = true
      setItems((prev) => {
        const seen = new Set(prev.map((x) => x.id))
        const uniqueNext = data.filter((x) => !seen.has(x.id))
        if (uniqueNext.length > 0) {
          paginatedTailRef.current = [
            ...paginatedTailRef.current,
            ...uniqueNext,
          ]
        }
        return [...prev, ...uniqueNext]
      })
      lastDocRef.current =
        snap.docs.length > 0
          ? snap.docs[snap.docs.length - 1]
          : lastDocRef.current
      setHasMore(snap.docs.length === pageSize)

      const last = snap.docs[snap.docs.length - 1]
      const cacheState = getCacheState()
      const lastCreatedAt =
        (last?.get?.('createdAt')?.toMillis?.() as number | undefined) ??
        cacheState.scopes[scope].cursor.lastCreatedAt ??
        null
      getCacheState().appendScopeData(scope, data, {
        lastCreatedAt,
        lastId: last?.id ?? cacheState.scopes[scope].cursor.lastId ?? null,
      })
    } catch (e) {
      devWarn('[useFetchNotification] loadMore error:', e)
    } finally {
      setLoadingMore(false)
    }
  }, [fetchToken, hasMore, loadingMore, filterUnread, pageSize, getCacheState])

  useEffect(() => {
    lastDocRef.current = null
    paginatedTailRef.current = []
    hasPaginatedRef.current = false
    load()
    return () => {
      unsubRef.current?.()
    }
  }, [load])

  const markAsRead = useCallback(
    async (id: string) => {
      if (!id) return

      const prevItems = items
      const prevTail = paginatedTailRef.current
      const prevScopes = {
        all: getCacheState().scopes.all,
        unread: getCacheState().scopes.unread,
      }

      // 낙관적 UI 업데이트
      setItems((prev) =>
        filterUnread
          ? prev.filter((x) => x.id !== id)
          : prev.map((x) => (x.id === id ? { ...x, read: true } : x))
      )
      paginatedTailRef.current = filterUnread
        ? paginatedTailRef.current.filter((x) => x.id !== id)
        : paginatedTailRef.current.map((x) =>
            x.id === id ? { ...x, read: true } : x
          )
      getCacheState().updateItem('all', id, { read: true })
      getCacheState().removeItem('unread', id)

      try {
        const token = tokenRef.current ?? (await fetchToken())
        if (!token) return

        const firestoreDb = requireDb()
        const ref = doc(
          firestoreDb,
          'device_tokens',
          token,
          'notifications',
          id
        )
        await updateDoc(ref, { is_read: true })
      } catch (e) {
        devWarn('[useFetchNotification] markAsRead error, rolling back', e)
        setItems(prevItems)
        paginatedTailRef.current = prevTail
        getCacheState().hydrateScope('all', prevScopes.all)
        getCacheState().hydrateScope('unread', prevScopes.unread)
        throw e
      }
    },
    [items, fetchToken, filterUnread, getCacheState]
  )

  const markAllAsRead = useCallback(async () => {
    if (isMarkingAllRef.current) return
    const unreadItems = items.filter((x) => !x.read)
    if (unreadItems.length === 0) return

    isMarkingAllRef.current = true
    const prevItems = items
    const prevTail = paginatedTailRef.current
    const prevScopes = {
      all: getCacheState().scopes.all,
      unread: getCacheState().scopes.unread,
    }

    setItems((prev) =>
      filterUnread ? [] : prev.map((x) => ({ ...x, read: true }))
    )
    paginatedTailRef.current = filterUnread
      ? []
      : paginatedTailRef.current.map((x) => ({ ...x, read: true }))
    getCacheState().markAllReadInCache()

    try {
      const token = tokenRef.current ?? (await fetchToken())
      if (!token) return

      const firestoreDb = requireDb()
      const notificationsRef = collection(
        firestoreDb,
        'device_tokens',
        token,
        'notifications'
      )
      const unreadSnapshot = await getDocs(
        query(notificationsRef, where('is_read', '==', false))
      )
      await Promise.all(
        unreadSnapshot.docs.map((d) => updateDoc(d.ref, { is_read: true }))
      )
    } catch (e) {
      devWarn('[useFetchNotification] markAllAsRead error, rolling back', e)
      setItems(prevItems)
      paginatedTailRef.current = prevTail
      getCacheState().hydrateScope('all', prevScopes.all)
      getCacheState().hydrateScope('unread', prevScopes.unread)
      throw e
    } finally {
      isMarkingAllRef.current = false
    }
  }, [items, fetchToken, filterUnread, getCacheState])

  const deleteNotification = useCallback(
    async (id: string) => {
      if (!id || deletingIdsRef.current.has(id)) return
      deletingIdsRef.current.add(id)

      const prevItems = items
      const prevTail = paginatedTailRef.current
      const prevScopes = {
        all: getCacheState().scopes.all,
        unread: getCacheState().scopes.unread,
      }

      // 0ms 낙관적 삭제
      paginatedTailRef.current = paginatedTailRef.current.filter(
        (x) => x.id !== id
      )
      setItems((prev) => prev.filter((x) => x.id !== id))
      getCacheState().removeItem('all', id)
      getCacheState().removeItem('unread', id)

      try {
        const token = tokenRef.current ?? (await fetchToken())
        if (!token) return

        const firestoreDb = requireDb()
        const ref = doc(
          firestoreDb,
          'device_tokens',
          token,
          'notifications',
          id
        )
        await deleteDoc(ref)
      } catch (e) {
        devWarn(
          '[useFetchNotification] deleteNotification error, rolling back',
          e
        )
        setItems(prevItems)
        paginatedTailRef.current = prevTail
        getCacheState().hydrateScope('all', prevScopes.all)
        getCacheState().hydrateScope('unread', prevScopes.unread)
        throw e
      } finally {
        deletingIdsRef.current.delete(id)
      }
    },
    [items, fetchToken, getCacheState]
  )

  const deleteAllNotifications = useCallback(async () => {
    if (isDeletingAllRef.current) return
    isDeletingAllRef.current = true

    const prevItems = items
    const prevTail = paginatedTailRef.current
    const prevScopes = {
      all: getCacheState().scopes.all,
      unread: getCacheState().scopes.unread,
    }

    // 0ms 낙관적 전체 삭제
    paginatedTailRef.current = []
    setItems([])
    if (filterUnread) {
      const removedIds = new Set(prevItems.map((x) => x.id))
      getCacheState().clearScope('unread')
      removedIds.forEach((id) => getCacheState().removeItem('all', id))
    } else {
      getCacheState().clearScope('all')
      getCacheState().clearScope('unread')
    }

    try {
      const token = tokenRef.current ?? (await fetchToken())
      if (!token) return

      const firestoreDb = requireDb()
      const notificationsRef = collection(
        firestoreDb,
        'device_tokens',
        token,
        'notifications'
      )

      const q = filterUnread
        ? query(notificationsRef, where('is_read', '==', false))
        : query(notificationsRef)

      const snapshot = await getDocs(q)
      await Promise.all(snapshot.docs.map((d) => deleteDoc(d.ref)))

      if (filterUnread) {
        snapshot.docs.forEach((d) => getCacheState().removeItem('all', d.id))
      }
    } catch (e) {
      devWarn(
        '[useFetchNotification] deleteAllNotifications error, rolling back',
        e
      )
      setItems(prevItems)
      paginatedTailRef.current = prevTail
      getCacheState().hydrateScope('all', prevScopes.all)
      getCacheState().hydrateScope('unread', prevScopes.unread)
      throw e
    } finally {
      isDeletingAllRef.current = false
    }
  }, [items, fetchToken, filterUnread, getCacheState])

  const unreadCount = useMemo(
    () => items.filter((x) => !x.read).length,
    [items]
  )

  return {
    items,
    loading,
    error,
    unreadCount,
    reload: load,
    markAsRead,
    markAllAsRead,
    deleteNotification,
    deleteAllNotifications,
    loadMore,
    hasMore,
    loadingMore,
  }
}

export default useFetchNotification
