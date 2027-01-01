import React from 'react'

import { Image, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import donglimiLogo from '@/assets/images/donglimi-logo.png'
import { NotificationBellButton } from '@/components/layout/NotificationBellButton/NotificationBellButton'
import { AppText } from '@/components/ui/primitives'
import { useResponsiveLayout } from '@/hooks/useResponsiveLayout'
import { tabHeaderLayout, useTheme } from '@/theme'

export function UtilHeader() {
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
        <View className="flex-row items-center gap-2.5">
          <Image
            source={donglimiLogo}
            style={{
              width: 30,
              height: 30,
              borderRadius: 8,
              borderWidth: 1,
              borderColor: theme.line.normal,
            }}
            resizeMode="cover"
          />
          <AppText variant="head18" color={theme.text.strong}>
            동리미
          </AppText>
        </View>

        <NotificationBellButton />
      </View>
    </View>
  )
}
