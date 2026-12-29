import React from 'react'

import { Ionicons } from '@expo/vector-icons'
import { TouchableOpacity, View } from 'react-native'

import { AppText } from '@/components/ui/primitives'
import { pressOpacity, radius, useTheme } from '@/theme'

interface RightSwipeActionsProps {
  isScraped: boolean
  onAddScrap: () => void
  onRemoveScrap: () => void
}

export default function RightSwipeActions({
  isScraped,
  onAddScrap,
  onRemoveScrap,
}: RightSwipeActionsProps) {
  const { theme } = useTheme()

  const bgColor = isScraped ? theme.status.urgent.text : theme.brand.cta

  return (
    <View className="mb-3 ml-2 justify-center">
      <TouchableOpacity
        activeOpacity={pressOpacity.button}
        onPress={isScraped ? onRemoveScrap : onAddScrap}
        className="w-20 flex-1 items-center justify-center gap-1"
        style={{
          backgroundColor: bgColor,
          borderRadius: radius.md,
        }}
      >
        <Ionicons
          name={isScraped ? 'trash-outline' : 'bookmark'}
          size={20}
          color={theme.brand.onBrand}
        />
        <AppText variant="caption12SemiBold" color={theme.brand.onBrand}>
          {isScraped ? '삭제' : '스크랩'}
        </AppText>
      </TouchableOpacity>
    </View>
  )
}
