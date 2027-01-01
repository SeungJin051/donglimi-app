import AsyncStorage from '@react-native-async-storage/async-storage'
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
import { devWarn } from '@/utils/security'

const PENDING_KEY = 'pendingScrapIncrements'

export type PendingScrapOp = {
  contentHash: string
  targetId?: string
  delta: 1 | -1
}

type LegacyPendingOp = {
  id?: string
  contentHash?: string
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
 * Firestore notices 문서의 scrap_count를 비용 최적화(target_id 직접 업데이트 우선)로 갱신합니다.
 * 기존 버그였던 "문서 없을 때 빈 notices 문서 생성"을 제거해 컬렉션 오염을 방지합니다.
 */
export async function applyNoticeScrapDelta(params: {
  contentHash: string
  targetId?: string
  delta: number
}): Promise<boolean> {
  if (params.delta === 0) return true
  const firestoreDb = requireDb()

  // 1) target_id가 있으면 getDocs 조회 없이 즉시 1-write로 처리 (Firestore Read 50% 절감)
  if (params.targetId) {
    try {
      await updateDoc(doc(firestoreDb, 'notices', params.targetId), {
        scrap_count: increment(params.delta),
      })
      return true
    } catch {
      // target_id가 문서 ID와 다르거나 삭제된 경우 content_hash 조회로 폴백
    }
  }

  // 2) content_hash로 기존 문서 조회 후 업데이트 (없는 문서는 생성하지 않음)
  const noticesRef = collection(firestoreDb, 'notices')
  const q = query(
    noticesRef,
    where('content_hash', '==', params.contentHash),
    limit(1)
  )
  const snapshot = await getDocs(q)
  if (snapshot.empty) {
    return false
  }

  await updateDoc(snapshot.docs[0].ref, {
    scrap_count: increment(params.delta),
  })
  return true
}

let storageChain: Promise<void> = Promise.resolve()
let isFlushing = false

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
  targetId?: string
): Promise<void> {
  await withStorageLock(async () => {
    const queue = await readQueue()
    queue.push({ contentHash, targetId, delta })
    await writeQueue(queue)
  })
}

/**
 * 오프라인 대기 큐를 안전하게 플러시합니다.
 * - 직렬 락 + 스냅샷 길이 추적으로 플러시 도중 새로 추가된 항목이 유실되지 않습니다.
 * - 항목별 성공/실패를 추적하여 부분 실패 시에도 이미 반영된 항목이 중복 재실행되지 않습니다.
 */
export async function flushScrapQueue(): Promise<void> {
  if (isFlushing) return
  isFlushing = true

  try {
    const snapshot = await withStorageLock(() => readQueue())
    if (snapshot.length === 0) return

    const aggregated = new Map<
      string,
      { contentHash: string; targetId?: string; totalDelta: number }
    >()

    for (const op of snapshot) {
      const existing = aggregated.get(op.contentHash)
      if (existing) {
        existing.totalDelta += op.delta
        if (!existing.targetId && op.targetId) {
          existing.targetId = op.targetId
        }
      } else {
        aggregated.set(op.contentHash, {
          contentHash: op.contentHash,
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
    isFlushing = false
  }
}
