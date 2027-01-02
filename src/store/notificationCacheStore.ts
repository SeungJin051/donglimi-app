import AsyncStorage from '@react-native-async-storage/async-storage'
import { create } from 'zustand'
import { persist, createJSONStorage } from 'zustand/middleware'

import { PushNotificationItem } from '@/types/notification.type'

export type NotificationScope = 'all' | 'unread'

type CursorMeta = {
  lastCreatedAt?: number | null
  lastId?: string | null
}

type ScopeCache = {
  items: PushNotificationItem[]
  cursor: CursorMeta
  cachedAt: number | null
}

type NotificationCacheState = {
  token: string | null
  version: number
  scopes: Record<NotificationScope, ScopeCache>
  setToken: (token: string | null) => void
  hydrateScope: (scope: NotificationScope, data: Partial<ScopeCache>) => void
  setScopeData: (
    scope: NotificationScope,
    items: PushNotificationItem[],
    cursor: CursorMeta,
    now?: number
  ) => void
  appendScopeData: (
    scope: NotificationScope,
    items: PushNotificationItem[],
    cursor: CursorMeta,
    now?: number
  ) => void
  updateItem: (
    scope: NotificationScope,
    id: string,
    patch: Partial<PushNotificationItem>
  ) => void
  markAllReadInCache: () => void
  removeItem: (scope: NotificationScope, id: string) => void
  clearScope: (scope: NotificationScope) => void
  clearAll: () => void
}

const initialScope = (): ScopeCache => ({
  items: [],
  cursor: { lastCreatedAt: null, lastId: null },
  cachedAt: null,
})

export const useNotificationCacheStore = create<NotificationCacheState>()(
  persist(
    (set) => ({
      token: null,
      version: 1,
      scopes: {
        all: initialScope(),
        unread: initialScope(),
      },
      setToken: (token) => set({ token }),
      hydrateScope: (scope, data) =>
        set((state) => ({
          scopes: {
            ...state.scopes,
            [scope]: {
              items: data.items ?? state.scopes[scope].items,
              cursor: data.cursor ?? state.scopes[scope].cursor,
              cachedAt: data.cachedAt ?? state.scopes[scope].cachedAt,
            },
          },
        })),
      setScopeData: (scope, items, cursor, now = Date.now()) =>
        set((state) => ({
          scopes: {
            ...state.scopes,
            [scope]: { items, cursor, cachedAt: now },
          },
        })),
      appendScopeData: (scope, items, cursor, now = Date.now()) =>
        set((state) => {
          const existingIds = new Set(
            state.scopes[scope].items.map((x) => x.id)
          )
          const deduped = items.filter((x) => !existingIds.has(x.id))
          return {
            scopes: {
              ...state.scopes,
              [scope]: {
                items: [...state.scopes[scope].items, ...deduped],
                cursor,
                cachedAt: now,
              },
            },
          }
        }),
      updateItem: (scope, id, patch) =>
        set((state) => ({
          scopes: {
            ...state.scopes,
            [scope]: {
              ...state.scopes[scope],
              items: state.scopes[scope].items.map((x) =>
                x.id === id ? { ...x, ...patch } : x
              ),
            },
          },
        })),
      markAllReadInCache: () =>
        set((state) => {
          const now = Date.now()
          return {
            scopes: {
              all: {
                ...state.scopes.all,
                items: state.scopes.all.items.map((x) => ({
                  ...x,
                  read: true,
                })),
                cachedAt: now,
              },
              unread: {
                ...initialScope(),
                cachedAt: now,
              },
            },
          }
        }),
      removeItem: (scope, id) =>
        set((state) => ({
          scopes: {
            ...state.scopes,
            [scope]: {
              ...state.scopes[scope],
              items: state.scopes[scope].items.filter((x) => x.id !== id),
            },
          },
        })),
      clearScope: (scope) =>
        set((state) => ({
          scopes: {
            ...state.scopes,
            [scope]: initialScope(),
          },
        })),
      clearAll: () =>
        set({
          token: null,
          scopes: { all: initialScope(), unread: initialScope() },
        }),
    }),
    {
      name: 'notification-cache-v1',
      version: 1,
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({
        token: state.token,
        version: state.version,
        scopes: state.scopes,
      }),
    }
  )
)
