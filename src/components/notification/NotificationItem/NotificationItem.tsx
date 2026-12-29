import React, { useCallback, useRef } from 'react'

import { Ionicons } from '@expo/vector-icons'
import * as Haptics from 'expo-haptics'
import { TouchableOpacity, View } from 'react-native'
import Swipeable, {
  SwipeableMethods,
} from 'react-native-gesture-handler/ReanimatedSwipeable'

import { AppText } from '@/components/ui/primitives'
import { useInAppBrowser } from '@/providers/InAppBrowserProvider'
import { pressOpacity, radius, useTheme } from '@/theme'
import type { PushNotificationItem } from '@/types/notification.type'
import { getRelativeOrFormattedDate } from '@/utils/dateUtils'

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
  const swipeableRef = useRef<SwipeableMethods>(null)

  const formattedTime = getRelativeOrFormattedDate(item.createdAtMs)
  const isUnread = !item.read

  // 안 읽은 알림도 1탭으로 즉시 읽음 처리 + 공지 원문 열기 (기존 2탭 버그 해결)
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
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {})
    swipeableRef.current?.close()
    onDelete(item.id)
  }, [onDelete, item.id])

  const renderRightActions = useCallback(
    () => (
      <View className="mb-2.5 ml-2 justify-center">
        <TouchableOpacity
          activeOpacity={pressOpacity.button}
          onPress={handleDelete}
          className="w-20 flex-1 items-center justify-center gap-1"
          style={{
            backgroundColor: theme.status.urgent.text,
            borderRadius: radius.md,
          }}
        >
          <Ionicons
            name="trash-outline"
            size={20}
            color={theme.brand.onBrand}
          />
          <AppText variant="caption12SemiBold" color={theme.brand.onBrand}>
            삭제
          </AppText>
        </TouchableOpacity>
      </View>
    ),
    [handleDelete, theme.status.urgent.text, theme.brand.onBrand]
  )

  return (
    <View className="mx-4">
      <Swipeable
        ref={swipeableRef}
        renderRightActions={renderRightActions}
        overshootRight={false}
        rightThreshold={48}
      >
        <TouchableOpacity
          activeOpacity={pressOpacity.card}
          onPress={handlePress}
          className="mb-2.5 px-4 py-3.5"
          style={{
            backgroundColor: isUnread
              ? theme.brand.bg
              : theme.background.layer1,
            borderRadius: radius.md,
            borderWidth: 1,
            borderColor: isUnread ? theme.brand.weak : theme.line.normal,
          }}
        >
          <View className="mb-1.5 flex-row items-center justify-between">
            <View className="flex-row items-center gap-1.5">
              {isUnread && (
                <View
                  className="h-2 w-2 rounded-full"
                  style={{ backgroundColor: theme.brand.normal }}
                />
              )}
              <View
                className="rounded-full px-2 py-0.5"
                style={{
                  backgroundColor: isUnread
                    ? theme.brand.weak
                    : theme.background.layer3,
                }}
              >
                <AppText
                  variant="caption12SemiBold"
                  color={isUnread ? theme.brand.strong : theme.text.neutral}
                >
                  {item.department || item.category || '공지 알림'}
                </AppText>
              </View>
            </View>
            <AppText variant="caption12" color={theme.text.alternative} tabular>
              {formattedTime}
            </AppText>
          </View>

          <AppText
            variant={isUnread ? 'body15Bold' : 'body15Medium'}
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
      </Swipeable>
    </View>
  )
})
