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
        paddingHorizontal: tabHeaderLayout.paddingHorizontal,
        borderBottomWidth: 1,
        borderBottomColor: theme.line.normal,
      }}
    >
      <View
        className="flex-row items-center justify-between"
        style={{ height: tabHeaderLayout.rowHeight }}
      >
        <AppText variant="head20" color={theme.text.strong}>
          알림함
        </AppText>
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
