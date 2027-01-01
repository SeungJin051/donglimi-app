import { useCallback } from 'react'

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
 * useReminderStore.getState()를 콜백 내부에서 읽어 리마인더 변경 시에도 참조 안정성을 유지합니다.
 */
export function useScheduleReminderToggle() {
  return useCallback(async (item: UnifiedScheduleItem) => {
    hapticLight()
    const existing = useReminderStore.getState().reminders[item.reminderKey]
    if (existing && existing.triggerAt > Date.now()) {
      await cancelLocalReminder(item.reminderKey)
      showSuccessToast('일정 리마인더를 취소했어요')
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

    const result = await scheduleLocalReminder({
      key: item.reminderKey,
      title: isSingleDaySchool ? '내일 학교 일정이 있어요' : '내일 마감이에요',
      body: isSingleDaySchool
        ? `${item.title} · ${formatDotDate(item.endDate)}`
        : `${item.title} · ${formatDotDate(item.endDate)} 마감`,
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
    } else if (result.reason === 'permission') {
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
  }, [])
}
