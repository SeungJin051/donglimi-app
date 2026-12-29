import React from 'react'

import { View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { AppText } from '@/components/ui/primitives'
import { tabHeaderLayout, useTheme } from '@/theme'

export function UtilHeader() {
  const { theme } = useTheme()
  const insets = useSafeAreaInsets()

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
          캠퍼스 · 학사일정
        </AppText>
      </View>
    </View>
  )
}
