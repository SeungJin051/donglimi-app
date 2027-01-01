import { useMemo } from 'react'

import { useAcademicSchedule } from '@/hooks/useAcademicSchedule'
import { useScheduleStore } from '@/store/scheduleStore'
import {
  formatDotDate,
  getScheduleStatus,
  parseDateKey,
  parseDateRange,
  toDateKey,
  type ScheduleStatus,
} from '@/utils/dDay'

export interface UnifiedScheduleItem {
  id: string
  source: 'school' | 'mine'
  title: string
  startDate: Date
  endDate: Date
  startKey: string
  endKey: string
  dateRangeText: string
  memo?: string
  link?: string
  reminderKey: string
  status: ScheduleStatus
}

/**
 * 학교 학사일정(Firestore)과 사용자의 개인 마감 일정(Zustand)을
 * 단일 정규화 모델로 통합·정렬해 홈과 일정 탭에서 공유합니다.
 */
export function useUnifiedSchedules() {
  const {
    schedules: academicSchedules,
    academicYear,
    semester,
    url: academicScheduleUrl,
    isLoading,
    isRefetching,
    error,
    refetch,
  } = useAcademicSchedule()

  const personalSchedules = useScheduleStore((s) => s.personalSchedules)

  const allItems = useMemo<UnifiedScheduleItem[]>(() => {
    const list: UnifiedScheduleItem[] = []

    for (const plan of academicSchedules) {
      const { startDate, endDate } = parseDateRange(plan.date, academicYear)
      if (!startDate || !endDate) continue
      const startKey = toDateKey(startDate)
      const endKey = toDateKey(endDate)
      list.push({
        id: `school-${plan.id}-${plan.date}`,
        source: 'school',
        title: plan.title,
        startDate,
        endDate,
        startKey,
        endKey,
        dateRangeText:
          startKey !== endKey
            ? `${formatDotDate(startDate)} ~ ${formatDotDate(endDate)}`
            : formatDotDate(startDate),
        link: academicScheduleUrl,
        reminderKey: `academic:${academicYear}:${plan.id}`,
        status: getScheduleStatus(startDate, endDate, { isDeadline: false }),
      })
    }

    for (const item of personalSchedules) {
      const startDate = parseDateKey(item.startDate)
      const endDate = parseDateKey(item.endDate) ?? startDate
      if (!startDate || !endDate) continue
      const startKey = toDateKey(startDate)
      const endKey = toDateKey(endDate)
      list.push({
        id: item.id,
        source: 'mine',
        title: item.title,
        startDate,
        endDate,
        startKey,
        endKey,
        dateRangeText:
          startKey !== endKey
            ? `${formatDotDate(startDate)} ~ ${formatDotDate(endDate)}`
            : formatDotDate(startDate),
        memo: item.memo,
        link: item.noticeLink,
        reminderKey: `personal:${item.id}`,
        status: getScheduleStatus(startDate, endDate, { isDeadline: true }),
      })
    }

    return list.sort((a, b) => {
      if (a.status.isPast !== b.status.isPast) {
        return a.status.isPast ? 1 : -1
      }
      const endDiff = a.endDate.getTime() - b.endDate.getTime()
      if (endDiff !== 0) return endDiff
      return a.startDate.getTime() - b.startDate.getTime()
    })
  }, [academicSchedules, academicYear, academicScheduleUrl, personalSchedules])

  const upcomingItems = useMemo(
    () => allItems.filter((item) => !item.status.isPast),
    [allItems]
  )

  return {
    allItems,
    upcomingItems,
    academicYear,
    semester,
    isLoading,
    isRefetching,
    error,
    refetch,
  }
}
