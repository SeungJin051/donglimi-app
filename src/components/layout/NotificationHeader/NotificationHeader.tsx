import React from 'react'

import { Ionicons } from '@expo/vector-icons'
import { useRouter } from 'expo-router'
import { TouchableOpacity, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { AppText } from '@/components/ui/primitives'
import { pressOpacity, tabHeaderLayout, useTheme } from '@/theme'

export function NotificationHeader() {
  const { theme } = useTheme()
  const insets = useSafeAreaInsets()
  const router = useRouter()

  return (
    <View
      style={{
        backgroundColor: theme.background.layer1,
        paddingTop: insets.top + 4,
        paddingBottom: 8,
        paddingHorizontal: 16,
        borderBottomWidth: 1,
        borderBottomColor: theme.line.normal,
      }}
    >
      <View
        className="flex-row items-center justify-between"
        style={{ height: tabHeaderLayout.rowHeight }}
      >
        <View className="flex-row items-center gap-1.5">
          <TouchableOpacity
            onPress={() => {
              if (router.canGoBack()) router.back()
              else router.replace('/(tabs)')
            }}
            activeOpacity={pressOpacity.icon}
            className="h-9 w-9 items-center justify-center rounded-xl"
            accessibilityLabel="뒤로 가기"
          >
            <Ionicons name="chevron-back" size={24} color={theme.text.strong} />
          </TouchableOpacity>
          <AppText variant="head18" color={theme.text.strong}>
            알림함
          </AppText>
        </View>

        <TouchableOpacity
          onPress={() => router.push('/notification-setting')}
          activeOpacity={pressOpacity.icon}
          className="flex-row items-center gap-1 rounded-xl px-3 py-1.5"
          style={{ backgroundColor: theme.background.layer2 }}
          accessibilityLabel="알림 구독 설정"
        >
          <Ionicons
            name="options-outline"
            size={17}
            color={theme.text.strong}
          />
          <AppText variant="body13SemiBold" color={theme.text.strong}>
            구독 설정
          </AppText>
        </TouchableOpacity>
      </View>
    </View>
  )
}
