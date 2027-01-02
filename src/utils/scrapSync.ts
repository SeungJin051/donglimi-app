import AsyncStorage from '@react-native-async-storage/async-storage'
import type { InfiniteData } from '@tanstack/react-query'
import {
  collection,
  doc,
  getDocs,
  increment,
  limit,
  query,
  updateDoc,
  where,
} from 'firebase/firestore'

import { requireDb } from '@/config/firebaseConfig'
import { patchAlgoliaSearchScrapCount } from '@/hooks/useAlgoliaSearch'
import { useScrapStore } from '@/store/scrapStore'
import type { Notice } from '@/types/notice.type'
import { queryClient } from '@/utils/queryClient'
import { devWarn } from '@/utils/security'
import { showInfoToast } from '@/utils/toastUtils'

type NoticeListPageShape = {
  notices: Notice[]
}

/**
 * React Query(공지 목록·인기 공지) 및 Algolia 검색 캐시의 scrap_count를 즉시 낙관적으로 패치합니다.
 */
export function patchNoticeScrapCountInCaches(
  contentHash: string,
  delta: number
): void {
  if (!contentHash || delta === 0) return

  queryClient.setQueriesData<InfiniteData<NoticeListPageShape>>(
    { queryKey: ['notices', 'list'] },
    (old) => {
      if (!old?.pages) return old
      let anyChanged = false
      const nextPages = old.pages.map((page) => {
        if (!Array.isArray(page.notices)) return page
        let pageChanged = false
        const nextNotices = page.notices.map((n) => {
          if (n.content_hash !== contentHash) return n
          pageChanged = true
          anyChanged = true
          return {
            ...n,
            scrap_count: Math.max(0, (n.scrap_count ?? 0) + delta),
          }
        })
        return pageChanged ? { ...page, notices: nextNotices } : page
      })
      return anyChanged ? { ...old, pages: nextPages } : old
    }
  )

  queryClient.setQueriesData<Notice[]>(
    { queryKey: ['notices', 'popular'] },
    (old) => {
      if (!Array.isArray(old)) return old
      let changed = false
      const next = old.map((n) => {
        if (n.content_hash !== contentHash) return n
        changed = true
        return {
          ...n,
          scrap_count: Math.max(0, (n.scrap_count ?? 0) + delta),
        }
      })
      return changed ? next : old
    }
  )

  patchAlgoliaSearchScrapCount(contentHash, delta)
}

const PENDING_KEY = 'pendingScrapIncrements'

export type PendingScrapOp = {
  contentHash: string
  docId?: string
  targetId?: string
  delta: 1 | -1
}

type LegacyPendingOp = {
  id?: string
  contentHash?: string
  docId?: string
  targetId?: string
  delta: 1 | -1
}

async function readQueue(): Promise<PendingScrapOp[]> {
  try {
    const raw = await AsyncStorage.getItem(PENDING_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw) as LegacyPendingOp[]
    if (!Array.isArray(parsed)) return []

    return parsed
      .filter((item) => item && (item.contentHash || item.id))
      .map((item) => ({
        contentHash: item.contentHash ?? item.id ?? '',
        docId: item.docId,
        targetId: item.targetId,
        delta: item.delta === -1 ? -1 : 1,
      }))
  } catch {
    return []
  }
}

async function writeQueue(queue: PendingScrapOp[]): Promise<void> {
  try {
    if (queue.length === 0) {
      await AsyncStorage.removeItem(PENDING_KEY)
    } else {
      await AsyncStorage.setItem(PENDING_KEY, JSON.stringify(queue))
    }
  } catch (error) {
    devWarn('[scrapSync] writeQueue failed:', error)
  }
}

/**
 * Firestore notices 문서의 scrap_count를 갱신합니다.
 * - 동일 content_hash가 여러 학과 문서로 중복 저장된 경우에도 모든 복사본을 함께 갱신해
 *   새로고침/학과 필터 전환 시 숫자가 0으로 되돌아가는 불일치를 방지합니다.
 * - content_hash로 찾지 못한 경우 실제 Firestore 문서 ID(docId)로 직접 갱신합니다.
 */
export async function applyNoticeScrapDelta(params: {
  contentHash: string
  docId?: string
  targetId?: string
  delta: number
}): Promise<boolean> {
  if (params.delta === 0) return true
  const firestoreDb = requireDb()

  const updatedIds = new Set<string>()

  // 1) content_hash로 일치하는 모든 공지 문서 조회 후 일괄 갱신 (중복 학과 공지 동기화)
  if (params.contentHash) {
    const noticesRef = collection(firestoreDb, 'notices')
    const q = query(
      noticesRef,
      where('content_hash', '==', params.contentHash),
      limit(20)
    )
    const snapshot = await getDocs(q)
    if (!snapshot.empty) {
      await Promise.all(
        snapshot.docs.map((d) => {
          updatedIds.add(d.id)
          return updateDoc(d.ref, {
            scrap_count: increment(params.delta),
          })
        })
      )
    }
  }

  // 2) 화면에 표시된 docId가 아직 갱신되지 않았으면 직접 갱신 (content_hash 누락/불일치 방어)
  if (params.docId && !updatedIds.has(params.docId)) {
    try {
      await updateDoc(doc(firestoreDb, 'notices', params.docId), {
        scrap_count: increment(params.delta),
      })
      updatedIds.add(params.docId)
    } catch {
      // 이미 삭제된 문서 등은 무시
    }
  }

  return updatedIds.size > 0
}

let storageChain: Promise<void> = Promise.resolve()
let activeFlushPromise: Promise<void> | null = null

type PendingOnlineEntry = {
  notice: Notice
  delta: number
}

const pendingOnlineByHash = new Map<string, PendingOnlineEntry>()
const inFlightHashes = new Set<string>()

/**
 * 동일 공지에 대한 연속 스크랩 토글을 직렬·병합 처리하여
 * 탭 무시 없이 모든 낙관적 변경을 Firestore와 일관되게 동기화합니다.
 */
export function scheduleOnlineScrapSync(notice: Notice, delta: 1 | -1): void {
  const hash = notice.content_hash
  const existing = pendingOnlineByHash.get(hash)
  if (existing) {
    existing.delta += delta
    existing.notice = notice
  } else {
    pendingOnlineByHash.set(hash, { notice, delta })
  }

  if (inFlightHashes.has(hash)) return
  void drainOnlineScrapSync(hash)
}

async function drainOnlineScrapSync(hash: string): Promise<void> {
  inFlightHashes.add(hash)
  try {
    while (true) {
      const entry = pendingOnlineByHash.get(hash)
      if (!entry) break
      pendingOnlineByHash.delete(hash)

      if (entry.delta === 0) continue

      const batchDelta = entry.delta
      const notice = entry.notice

      try {
        await applyNoticeScrapDelta({
          contentHash: hash,
          docId: notice.docId,
          targetId: notice.target_id,
          delta: batchDelta,
        })
      } catch (error) {
        devWarn('[scrapSync] online sync failed, rolling back:', error)
        patchNoticeScrapCountInCaches(hash, -batchDelta)
        const { addScrap, removeScrap, scraps } = useScrapStore.getState()
        const currentlyScraped = scraps.some(
          (s) => s.notice.content_hash === hash
        )
        if (batchDelta > 0 && currentlyScraped) {
          removeScrap({ notice })
        } else if (batchDelta < 0 && !currentlyScraped) {
          addScrap({ notice })
        }
        showInfoToast(
          batchDelta > 0
            ? '스크랩을 추가하지 못했어요'
            : '스크랩을 삭제하지 못했어요',
          '일시적인 오류예요. 잠시 후 다시 시도해 주세요.'
        )
      }
    }
  } finally {
    inFlightHashes.delete(hash)
    if (pendingOnlineByHash.has(hash)) {
      void drainOnlineScrapSync(hash)
    }
  }
}

function withStorageLock<T>(task: () => Promise<T>): Promise<T> {
  const run = storageChain.then(task, task)
  storageChain = run.then(
    () => undefined,
    () => undefined
  )
  return run
}

export async function enqueueScrapDelta(
  contentHash: string,
  delta: 1 | -1,
  targetId?: string,
  docId?: string
): Promise<void> {
  await withStorageLock(async () => {
    const queue = await readQueue()
    queue.push({ contentHash, docId, targetId, delta })
    await writeQueue(queue)
  })
}

/**
 * 오프라인 대기 큐를 안전하게 플러시합니다.
 * - 이미 플러시가 진행 중이면 동일 Promise를 반환해 재연결 리페치와 순서를 보장합니다.
 * - 직렬 락 + 스냅샷 길이 추적으로 플러시 도중 새로 추가된 항목이 유실되지 않습니다.
 * - 항목별 성공/실패를 추적하여 부분 실패 시에도 이미 반영된 항목이 중복 재실행되지 않습니다.
 */
export function flushScrapQueue(): Promise<void> {
  if (activeFlushPromise) return activeFlushPromise

  activeFlushPromise = (async () => {
    try {
      const snapshot = await withStorageLock(() => readQueue())
      if (snapshot.length === 0) return

      const aggregated = new Map<
        string,
        {
          contentHash: string
          docId?: string
          targetId?: string
          totalDelta: number
        }
      >()

      for (const op of snapshot) {
        const existing = aggregated.get(op.contentHash)
        if (existing) {
          existing.totalDelta += op.delta
          if (!existing.docId && op.docId) {
            existing.docId = op.docId
          }
          if (!existing.targetId && op.targetId) {
            existing.targetId = op.targetId
          }
        } else {
          aggregated.set(op.contentHash, {
            contentHash: op.contentHash,
            docId: op.docId,
            targetId: op.targetId,
            totalDelta: op.delta,
          })
        }
      }

      const failedOps: PendingScrapOp[] = []

      for (const entry of aggregated.values()) {
        if (entry.totalDelta === 0) continue
        try {
          await applyNoticeScrapDelta({
            contentHash: entry.contentHash,
            docId: entry.docId,
            targetId: entry.targetId,
            delta: entry.totalDelta,
          })
        } catch (error) {
          devWarn('[scrapSync] flush item failed, keeping in queue:', error)
          const sign: 1 | -1 = entry.totalDelta > 0 ? 1 : -1
          const count = Math.abs(entry.totalDelta)
          for (let i = 0; i < count; i += 1) {
            failedOps.push({
              contentHash: entry.contentHash,
              docId: entry.docId,
              targetId: entry.targetId,
              delta: sign,
            })
          }
        }
      }

      await withStorageLock(async () => {
        const latestQueue = await readQueue()
        const newlyAppended = latestQueue.slice(snapshot.length)
        await writeQueue([...failedOps, ...newlyAppended])
      })
    } finally {
      activeFlushPromise = null
    }
  })()

  return activeFlushPromise
}
