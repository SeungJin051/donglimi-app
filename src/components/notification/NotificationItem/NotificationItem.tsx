import React, { useCallback } from 'react'

import { Ionicons } from '@expo/vector-icons'
import * as Haptics from 'expo-haptics'
import { TouchableOpacity, View } from 'react-native'

import { AppText } from '@/components/ui/primitives'
import { useInAppBrowser } from '@/providers/InAppBrowserProvider'
import { pressOpacity, useTheme } from '@/theme'
import type { PushNotificationItem } from '@/types/notification.type'
import { getRelativeOrFormattedDate } from '@/utils/dateUtils'
import { getDepartmentTone } from '@/utils/departmentStyles'

interface NotificationItemProps {
  item: PushNotificationItem
  onMarkRead: (id: string) => void
  onDelete: (id: string) => void
}

export const NotificationItem = React.memo(function NotificationItem({
  item,
  onMarkRead,
  onDelete,
}: NotificationItemProps) {
  const { theme } = useTheme()
  const { openUrl } = useInAppBrowser()

  const formattedTime = getRelativeOrFormattedDate(item.createdAtMs)
  const isUnread = !item.read
  const departmentLabel = item.department || item.category || '공지 알림'
  const departmentTone = getDepartmentTone(departmentLabel, theme)

  // 안 읽은 알림도 1탭으로 즉시 읽음 처리 + 공지 원문 열기
  const handlePress = useCallback(() => {
    if (isUnread) {
      onMarkRead(item.id)
    }
    if (item.noticeLink) {
      openUrl(item.noticeLink, {
        title: item.title,
        trackAdOnClose: true,
      })
    }
  }, [isUnread, onMarkRead, item.id, item.noticeLink, item.title, openUrl])

  const handleDelete = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {})
    onDelete(item.id)
  }, [onDelete, item.id])

  return (
    <TouchableOpacity
      activeOpacity={pressOpacity.row}
      onPress={handlePress}
      className="px-5 py-4"
      style={{
        backgroundColor: isUnread ? theme.brand.bg : theme.background.canvas,
        borderBottomWidth: 1,
        borderBottomColor: theme.line.neutral,
      }}
    >
      <View className="mb-2 flex-row items-center justify-between">
        <View className="flex-1 flex-row items-center gap-2 pr-3">
          {isUnread && (
            <View
              className="h-1.5 w-1.5 rounded-full"
              style={{ backgroundColor: theme.brand.normal }}
            />
          )}
          <View
            className="rounded-full px-2.5 py-0.5"
            style={{ backgroundColor: departmentTone.bg }}
          >
            <AppText
              variant="caption12"
              color={departmentTone.text}
              numberOfLines={1}
            >
              {departmentLabel}
            </AppText>
          </View>
          <AppText variant="caption12" color={theme.text.alternative} tabular>
            {formattedTime}
          </AppText>
        </View>

        <TouchableOpacity
          onPress={handleDelete}
          activeOpacity={pressOpacity.icon}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          accessibilityLabel="알림 삭제"
        >
          <Ionicons name="close-outline" size={19} color={theme.text.disable} />
        </TouchableOpacity>
      </View>

      <AppText
        variant={isUnread ? 'body15Bold' : 'body15'}
        color={isUnread ? theme.text.strong : theme.text.neutral}
        numberOfLines={2}
      >
        {item.title}
      </AppText>

      {item.body ? (
        <AppText
          variant="body13"
          color={theme.text.alternative}
          numberOfLines={2}
          className="mt-1"
        >
          {item.body}
        </AppText>
      ) : null}
    </TouchableOpacity>
  )
})
