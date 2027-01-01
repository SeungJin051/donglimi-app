import React from 'react'

import { View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { NotificationBellButton } from '@/components/layout/NotificationBellButton/NotificationBellButton'
import { AppText } from '@/components/ui/primitives'
import { useResponsiveLayout } from '@/hooks/useResponsiveLayout'
import { useScrapStore } from '@/store/scrapStore'
import { tabHeaderLayout, useTheme } from '@/theme'

export function ScrapHeader() {
  const { theme } = useTheme()
  const insets = useSafeAreaInsets()
  const { isTabletOrFoldable, readingMaxWidth } = useResponsiveLayout()
  const scrapCount = useScrapStore((s) => s.scraps.length)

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
        style={{
          height: tabHeaderLayout.rowHeight,
          width: '100%',
          maxWidth: isTabletOrFoldable ? readingMaxWidth - 40 : undefined,
          alignSelf: 'center',
        }}
      >
        <View className="flex-row items-center gap-2">
          <AppText variant="head20" color={theme.text.strong}>
            내 스크랩
          </AppText>
          <View
            className="rounded-full px-2 py-0.5"
            style={{ backgroundColor: theme.brand.weak }}
          >
            <AppText variant="caption12Bold" color={theme.brand.strong} tabular>
              {scrapCount}
            </AppText>
          </View>
        </View>
        <NotificationBellButton />
      </View>
    </View>
  )
}
