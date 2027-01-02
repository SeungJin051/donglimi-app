import { useCallback, useRef } from 'react'

import { Alert, Linking } from 'react-native'

import type { UnifiedScheduleItem } from '@/hooks/useUnifiedSchedules'
import { useReminderStore } from '@/store/reminderStore'
import { formatDotDate } from '@/utils/dDay'
import { hapticLight, hapticSuccess } from '@/utils/haptics'
import {
  buildAcademicReminderDate,
  cancelLocalReminder,
  scheduleLocalReminder,
} from '@/utils/localReminders'
import { showInfoToast, showSuccessToast } from '@/utils/toastUtils'

/**
 * 학사일정/내 마감 로컬 리마인더 토글 공통 훅.
 * - 키별 중복 탭 방지 가드 + 낙관적 UI 반영(실패/권한 거부 시 롤백)
 */
export function useScheduleReminderToggle() {
  const pendingKeysRef = useRef<Set<string>>(new Set())

  return useCallback(async (item: UnifiedScheduleItem) => {
    if (pendingKeysRef.current.has(item.reminderKey)) return
    pendingKeysRef.current.add(item.reminderKey)

    try {
      hapticLight()
      const store = useReminderStore.getState()
      const existing = store.reminders[item.reminderKey]
      if (existing && existing.triggerAt > Date.now()) {
        showSuccessToast('일정 리마인더를 취소했어요')
        await cancelLocalReminder(item.reminderKey)
        return
      }

      if (item.status.isPast) {
        showInfoToast('이미 지난 일정이에요')
        return
      }

      const triggerDate = buildAcademicReminderDate(item.endDate)
      if (!triggerDate) {
        showInfoToast('알림을 예약할 수 없는 일정이에요')
        return
      }

      const isSingleDaySchool =
        item.source === 'school' && item.startKey === item.endKey
      const body = isSingleDaySchool
        ? `${item.title} · ${formatDotDate(item.endDate)}`
        : `${item.title} · ${formatDotDate(item.endDate)} 마감`

      // 낙관적 아이콘 활성화
      store.setReminder({
        key: item.reminderKey,
        notificationId: 'pending',
        title: body,
        triggerAt: triggerDate.getTime(),
        type: 'academic',
        link: item.link,
      })

      const result = await scheduleLocalReminder({
        key: item.reminderKey,
        title: isSingleDaySchool
          ? '내일 학교 일정이 있어요'
          : '내일 마감이에요',
        body,
        triggerDate,
        type: 'academic',
        link: item.link,
      })

      if (result.ok) {
        hapticSuccess()
        showSuccessToast(
          '일정 리마인더를 등록했어요',
          `${triggerDate.getMonth() + 1}월 ${triggerDate.getDate()}일 오전에 알려드릴게요`
        )
      } else {
        // 실패 또는 권한 거부 시 낙관적 상태 롤백
        useReminderStore.getState().removeReminder(item.reminderKey)
        if (result.reason === 'permission') {
          Alert.alert(
            '알림 권한이 필요해요',
            '기기 설정에서 알림 권한을 허용하면 일정 리마인더를 받을 수 있어요.',
            [
              { text: '취소', style: 'cancel' },
              {
                text: '설정 열기',
                onPress: () => {
                  Linking.openSettings().catch(() => {})
                },
              },
            ]
          )
        } else {
          showInfoToast('리마인더를 등록하지 못했어요')
        }
      }
    } finally {
      pendingKeysRef.current.delete(item.reminderKey)
    }
  }, [])
}
