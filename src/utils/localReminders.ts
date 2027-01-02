import * as Notifications from 'expo-notifications'

import { useReminderStore, type LocalReminder } from '@/store/reminderStore'
import { devWarn } from '@/utils/security'

export async function ensureLocalNotificationPermission(): Promise<boolean> {
  try {
    const existing = await Notifications.getPermissionsAsync()
    if (existing.status === 'granted') return true
    if (!existing.canAskAgain) return false
    const requested = await Notifications.requestPermissionsAsync()
    return requested.status === 'granted'
  } catch (error) {
    devWarn('[localReminders] permission check failed:', error)
    return false
  }
}

export type ScheduleReminderResult =
  | { ok: true; reminder: LocalReminder }
  | { ok: false; reason: 'past' | 'permission' | 'error' }

export async function scheduleLocalReminder(params: {
  key: string
  title: string
  body: string
  triggerDate: Date
  type: 'academic' | 'notice'
  link?: string
  previousNotificationId?: string
}): Promise<ScheduleReminderResult> {
  const now = Date.now()
  if (params.triggerDate.getTime() <= now + 5000) {
    return { ok: false, reason: 'past' }
  }

  const permitted = await ensureLocalNotificationPermission()
  if (!permitted) return { ok: false, reason: 'permission' }

  const store = useReminderStore.getState()
  const existing = store.reminders[params.key]
  const cancelTargetId =
    params.previousNotificationId && params.previousNotificationId !== 'pending'
      ? params.previousNotificationId
      : existing?.notificationId && existing.notificationId !== 'pending'
        ? existing.notificationId
        : null

  if (cancelTargetId) {
    try {
      await Notifications.cancelScheduledNotificationAsync(cancelTargetId)
    } catch {
      // ignore already-fired notifications
    }
  }

  try {
    const notificationId = await Notifications.scheduleNotificationAsync({
      content: {
        title: params.title,
        body: params.body,
        sound: true,
        data: {
          type: params.type,
          reminderKey: params.key,
          ...(params.link ? { noticeLink: params.link } : {}),
        },
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: params.triggerDate,
        channelId: 'default',
      },
    })

    const reminder: LocalReminder = {
      key: params.key,
      notificationId,
      title: params.body,
      triggerAt: params.triggerDate.getTime(),
      type: params.type,
      link: params.link,
    }
    store.setReminder(reminder)
    return { ok: true, reminder }
  } catch (error) {
    devWarn('[localReminders] schedule failed:', error)
    return { ok: false, reason: 'error' }
  }
}

export async function cancelLocalReminder(key: string): Promise<void> {
  const store = useReminderStore.getState()
  const existing = store.reminders[key]
  if (existing) {
    // 0ms 낙관적 제거 후 네이티브 예약 알림 취소
    store.removeReminder(key)
    if (existing.notificationId && existing.notificationId !== 'pending') {
      try {
        await Notifications.cancelScheduledNotificationAsync(
          existing.notificationId
        )
      } catch {
        // ignore
      }
    }
  }
}

/**
 * 학사일정 기준 리마인더 시각 계산:
 * 일정 하루 전 오전 9시 (이미 지났으면 당일 오전 8시 30분)
 */
export function buildAcademicReminderDate(targetDate: Date): Date | null {
  const now = Date.now()
  const dayBefore = new Date(targetDate)
  dayBefore.setDate(dayBefore.getDate() - 1)
  dayBefore.setHours(9, 0, 0, 0)
  if (dayBefore.getTime() > now + 60_000) {
    return dayBefore
  }

  const sameDay = new Date(targetDate)
  sameDay.setHours(8, 30, 0, 0)
  if (sameDay.getTime() > now + 60_000) {
    return sameDay
  }
  return null
}
