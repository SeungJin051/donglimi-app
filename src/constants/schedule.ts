import type { AppTheme } from '@/theme'
import type { ScheduleStatus } from '@/utils/dDay'

export const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'] as const

export const MIN_CALENDAR_YEAR = 2027
export const MIN_CALENDAR_MONTH = 0 // 1월 (0-indexed)

const SEMESTER_LABEL_MAP: Record<string, string> = {
  spring: '1학기',
  fall: '2학기',
  autumn: '2학기',
  summer: '하계',
  winter: '동계',
}

export function formatSemesterLabel(raw: string): string {
  const key = raw.trim().toLowerCase()
  return SEMESTER_LABEL_MAP[key] ?? raw
}

/**
 * 학사일정 제목에서 공지 검색에 적합한 핵심 키워드를 추출합니다.
 * 예: "중간시험(9주차)" → "중간시험", "학기개시일, 삼일절" → "학기개시일"
 */
export function extractScheduleSearchQuery(title: string): string {
  const stripped = title.replace(/\([^)]*\)/g, '').trim()
  const primary = stripped.split(',')[0]?.trim() || stripped
  return primary.replace(/\s+/g, ' ').slice(0, 24)
}

export function getDDayAccentColor(
  status: ScheduleStatus,
  theme: AppTheme
): string {
  if (status.isPast) return theme.text.disable
  if (status.tone === 'urgent') return theme.status.urgent.text
  if (status.tone === 'eligible') return theme.brand.normal
  return theme.text.strong
}
