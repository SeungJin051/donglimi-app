import React from 'react'

import { Ionicons } from '@expo/vector-icons'
import { TouchableOpacity, View } from 'react-native'

import { AppText } from '@/components/ui/primitives'
import { pressOpacity, radius, useTheme } from '@/theme'

interface SwipeGuideHeaderProps {
  onDismiss: () => void
}

export function SwipeGuideHeader({ onDismiss }: SwipeGuideHeaderProps) {
  const { theme } = useTheme()

  return (
    <View
      className="mx-4 mb-3 flex-row items-center justify-between px-3.5 py-2.5"
      style={{
        backgroundColor: theme.brand.bg,
        borderRadius: radius.sm,
        borderWidth: 1,
        borderColor: theme.brand.weak,
      }}
    >
      <View className="flex-1 flex-row items-center gap-2 pr-2">
        <Ionicons
          name="bookmark-outline"
          size={16}
          color={theme.brand.normal}
        />
        <AppText
          variant="body13Medium"
          color={theme.brand.strong}
          className="flex-1"
        >
          북마크 버튼을 누르거나 카드를 왼쪽으로 밀어 스크랩해 보세요
        </AppText>
      </View>
      <TouchableOpacity
        onPress={onDismiss}
        activeOpacity={pressOpacity.icon}
        hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
      >
        <Ionicons name="close" size={18} color={theme.brand.strong} />
      </TouchableOpacity>
    </View>
  )
}
