import { Timestamp } from 'firebase/firestore'

/**
 * 다양한 형태(Firestore Timestamp, 직렬화된 {seconds, nanoseconds}, string, number)의
 * 날짜 값을 ms(number)로 변환합니다.
 */
export const getTimeMs = (value: unknown): number => {
  if (!value) return 0
  if (typeof value === 'number') return Number.isFinite(value) ? value : 0
  if (typeof value === 'string') {
    const ms = new Date(value).getTime()
    return Number.isFinite(ms) ? ms : 0
  }

  type PersistedTimestamp = { seconds: number; nanoseconds?: number }
  const hasToMillis = (v: unknown): v is { toMillis: () => number } =>
    !!v && typeof (v as { toMillis?: unknown }).toMillis === 'function'
  const isPersisted = (v: unknown): v is PersistedTimestamp =>
    !!v && typeof (v as { seconds?: unknown }).seconds === 'number'

  if (value instanceof Timestamp || hasToMillis(value)) {
    return (value as Timestamp | { toMillis: () => number }).toMillis()
  }
  if (isPersisted(value)) {
    const ns = typeof value.nanoseconds === 'number' ? value.nanoseconds : 0
    return value.seconds * 1000 + Math.floor(ns / 1e6)
  }
  return 0
}

/**
 * UI 표시용 날짜 문자열(YYYY.MM.DD)을 반환합니다.
 * AsyncStorage에서 역직렬화된 Timestamp({ seconds, nanoseconds })도 정상 처리합니다.
 */
export const getFormattedDate = (
  dateValue:
    | Timestamp
    | string
    | number
    | { seconds: number; nanoseconds?: number }
    | null
    | undefined
): string => {
  const ms = getTimeMs(dateValue)
  if (!ms) return ''
  const date = new Date(ms)
  if (Number.isNaN(date.getTime())) return ''

  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}.${month}.${day}`
}

/**
 * 최근 공지는 상대 시간("방금 전", "3시간 전", "어제"),
 * 그 외에는 "YYYY.MM.DD" 형식을 반환합니다.
 */
export const getRelativeOrFormattedDate = (
  dateValue:
    | Timestamp
    | string
    | number
    | { seconds: number; nanoseconds?: number }
    | null
    | undefined
): string => {
  const ms = getTimeMs(dateValue)
  if (!ms) return ''

  const diffMs = Date.now() - ms
  if (diffMs < 0) return getFormattedDate(ms)

  const diffMin = Math.floor(diffMs / (1000 * 60))
  if (diffMin < 1) return '방금 전'
  if (diffMin < 60) return `${diffMin}분 전`

  const diffHours = Math.floor(diffMin / 60)
  if (diffHours < 24) return `${diffHours}시간 전`

  const diffDays = Math.floor(diffHours / 24)
  if (diffDays === 1) return '어제'
  if (diffDays <= 6) return `${diffDays}일 전`

  return getFormattedDate(ms)
}
