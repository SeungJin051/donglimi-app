import React from 'react'

import { View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { NotificationBellButton } from '@/components/layout/NotificationBellButton/NotificationBellButton'
import { AppText } from '@/components/ui/primitives'
import { useResponsiveLayout } from '@/hooks/useResponsiveLayout'
import { tabHeaderLayout, useTheme } from '@/theme'

export function ScheduleHeader() {
  const { theme } = useTheme()
  const insets = useSafeAreaInsets()
  const { isDualPane, dualMaxWidth, horizontalPadding } = useResponsiveLayout()

  return (
    <View
      style={{
        backgroundColor: theme.background.layer1,
        paddingTop: insets.top + 4,
        paddingBottom: 8,
        paddingHorizontal: isDualPane
          ? horizontalPadding
          : tabHeaderLayout.paddingHorizontal,
        borderBottomWidth: 1,
        borderBottomColor: theme.line.normal,
      }}
    >
      <View
        className="flex-row items-center justify-between"
        style={{
          height: tabHeaderLayout.rowHeight,
          width: '100%',
          maxWidth: isDualPane
            ? dualMaxWidth - horizontalPadding * 2
            : undefined,
          alignSelf: 'center',
        }}
      >
        <AppText variant="head20" color={theme.text.strong}>
          일정
        </AppText>
        <NotificationBellButton />
      </View>
    </View>
  )
}
