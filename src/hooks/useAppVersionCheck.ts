import AsyncStorage from '@react-native-async-storage/async-storage'
import { useQuery } from '@tanstack/react-query'
import Constants from 'expo-constants'
import { doc, getDoc } from 'firebase/firestore'
import { Platform } from 'react-native'

import { isFirebaseInitialized, requireDb } from '@/config/firebaseConfig'
import {
  DEFAULT_ANDROID_STORE_URL,
  DEFAULT_IOS_STORE_URL,
} from '@/utils/storeLinks'

export interface AppVersionConfigDoc {
  latest_version: string
  min_version?: string
  force_update?: boolean
  ios_store_url?: string
  android_store_url?: string
  release_notes?: string
}

const DISMISS_STORAGE_KEY = 'donglimi-update-dismissed-v1'
const DISMISS_COOLDOWN_MS = 1000 * 60 * 60 * 24 // 선택 업데이트 24시간 다시 보지 않기

/**
 * 시맨틱 버전 비교: a < b 이면 -1, 같으면 0, a > b 이면 1
 */
export function compareSemver(a: string, b: string): number {
  const pa = a
    .replace(/^v/i, '')
    .split('.')
    .map((n) => Number.parseInt(n, 10) || 0)
  const pb = b
    .replace(/^v/i, '')
    .split('.')
    .map((n) => Number.parseInt(n, 10) || 0)
  const len = Math.max(pa.length, pb.length, 3)
  for (let i = 0; i < len; i += 1) {
    const va = pa[i] ?? 0
    const vb = pb[i] ?? 0
    if (va < vb) return -1
    if (va > vb) return 1
  }
  return 0
}

async function fetchVersionConfig(): Promise<AppVersionConfigDoc | null> {
  if (!isFirebaseInitialized()) return null
  try {
    const db = requireDb()
    const snap = await getDoc(doc(db, 'app_config', 'version'))
    if (!snap.exists()) return null
    const data = snap.data() as Partial<AppVersionConfigDoc>
    if (!data.latest_version || typeof data.latest_version !== 'string') {
      return null
    }
    return {
      latest_version: data.latest_version.trim(),
      min_version:
        typeof data.min_version === 'string'
          ? data.min_version.trim()
          : undefined,
      force_update: Boolean(data.force_update),
      ios_store_url:
        typeof data.ios_store_url === 'string'
          ? data.ios_store_url.trim()
          : undefined,
      android_store_url:
        typeof data.android_store_url === 'string'
          ? data.android_store_url.trim()
          : undefined,
      release_notes:
        typeof data.release_notes === 'string'
          ? data.release_notes.trim()
          : undefined,
    }
  } catch {
    return null
  }
}

export async function isUpdateDismissedRecently(
  latestVersion: string
): Promise<boolean> {
  try {
    const raw = await AsyncStorage.getItem(DISMISS_STORAGE_KEY)
    if (!raw) return false
    const parsed = JSON.parse(raw) as { version?: string; at?: number }
    if (parsed.version !== latestVersion || typeof parsed.at !== 'number') {
      return false
    }
    return Date.now() - parsed.at < DISMISS_COOLDOWN_MS
  } catch {
    return false
  }
}

export async function markUpdateDismissed(latestVersion: string) {
  try {
    await AsyncStorage.setItem(
      DISMISS_STORAGE_KEY,
      JSON.stringify({ version: latestVersion, at: Date.now() })
    )
  } catch {
    // ignore
  }
}

export function useAppVersionCheck(enabled = true) {
  const currentVersion = Constants.expoConfig?.version ?? '2.0.0'

  const query = useQuery({
    queryKey: ['app-config', 'version'],
    queryFn: fetchVersionConfig,
    enabled,
    staleTime: 1000 * 60 * 60 * 4, // 4시간 캐시
    gcTime: 1000 * 60 * 60 * 12,
    retry: 1,
  })

  const config = query.data ?? null
  const hasUpdate = Boolean(
    config && compareSemver(currentVersion, config.latest_version) < 0
  )
  const isForceUpdate = Boolean(
    hasUpdate &&
      config &&
      (config.force_update ||
        (config.min_version &&
          compareSemver(currentVersion, config.min_version) < 0))
  )

  const storeUrl =
    Platform.OS === 'ios'
      ? config?.ios_store_url || DEFAULT_IOS_STORE_URL
      : config?.android_store_url || DEFAULT_ANDROID_STORE_URL

  return {
    currentVersion,
    latestVersion: config?.latest_version ?? currentVersion,
    releaseNotes: config?.release_notes ?? '',
    hasUpdate,
    isForceUpdate,
    storeUrl,
    isLoading: query.isLoading,
    refetch: query.refetch,
  }
}
