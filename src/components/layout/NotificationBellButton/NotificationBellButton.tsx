import React from 'react'

import { Ionicons } from '@expo/vector-icons'
import { useRouter } from 'expo-router'
import { TouchableOpacity, View } from 'react-native'

import { AppText } from '@/components/ui/primitives'
import { useNotificationCacheStore } from '@/store/notificationCacheStore'
import { pressOpacity, useTheme } from '@/theme'

export function NotificationBellButton() {
  const { theme } = useTheme()
  const router = useRouter()

  const unreadCount = useNotificationCacheStore((s) => {
    const allScope = s.scopes.all
    const unreadScope = s.scopes.unread
    const allTime = allScope.cachedAt ?? 0
    const unreadTime = unreadScope.cachedAt ?? 0

    if (unreadTime > allTime) {
      return unreadScope.items.length
    }
    if (allScope.items.length > 0 || allTime > 0) {
      return allScope.items.filter((x) => !x.read).length
    }
    return unreadScope.items.length
  })

  return (
    <TouchableOpacity
      onPress={() => router.push('/notifications')}
      activeOpacity={pressOpacity.icon}
      className="h-9 w-9 items-center justify-center rounded-xl"
      style={{ backgroundColor: theme.background.layer2 }}
      accessibilityLabel={
        unreadCount > 0 ? `알림함, 안 읽은 알림 ${unreadCount}개` : '알림함'
      }
    >
      <Ionicons
        name={unreadCount > 0 ? 'notifications' : 'notifications-outline'}
        size={20}
        color={theme.text.strong}
      />
      {unreadCount > 0 && (
        <View
          className="absolute -right-1 -top-1 min-w-[16px] items-center justify-center rounded-full px-1"
          style={{
            height: 16,
            backgroundColor: theme.status.urgent.text,
          }}
        >
          <AppText variant="caption10Bold" color={theme.brand.onBrand} tabular>
            {unreadCount > 9 ? '9+' : unreadCount}
          </AppText>
        </View>
      )}
    </TouchableOpacity>
  )
}
