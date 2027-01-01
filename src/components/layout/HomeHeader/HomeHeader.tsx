import React from 'react'

import { Ionicons } from '@expo/vector-icons'
import { useRouter } from 'expo-router'
import { TouchableOpacity, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { NotificationBellButton } from '@/components/layout/NotificationBellButton/NotificationBellButton'
import { AppText } from '@/components/ui/primitives'
import { useResponsiveLayout } from '@/hooks/useResponsiveLayout'
import { useCategoryFilterStore } from '@/store/categoryFilterStore'
import { pressOpacity, tabHeaderLayout, useTheme } from '@/theme'
import { scrollHomeToTop } from '@/utils/scrollRefs'

export function HomeHeader() {
  const { theme } = useTheme()
  const insets = useSafeAreaInsets()
  const router = useRouter()
  const { isTabletOrFoldable, readingMaxWidth } = useResponsiveLayout()
  const selectedCategory = useCategoryFilterStore((s) => s.selectedCategory)
  const clearCategory = useCategoryFilterStore((s) => s.clearCategory)

  const handleTitlePress = () => {
    if (selectedCategory) {
      clearCategory()
    }
    scrollHomeToTop()
  }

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
        <TouchableOpacity
          onPress={handleTitlePress}
          activeOpacity={pressOpacity.row}
          className="flex-1 pr-2"
        >
          <AppText variant="head20" color={theme.text.strong} numberOfLines={1}>
            {selectedCategory ?? '공지사항'}
          </AppText>
        </TouchableOpacity>

        <View className="flex-row items-center gap-2">
          <TouchableOpacity
            onPress={() => router.push('/homepage-search')}
            activeOpacity={pressOpacity.icon}
            className="h-9 w-9 items-center justify-center rounded-xl"
            style={{ backgroundColor: theme.background.layer2 }}
            accessibilityLabel="공지 검색"
          >
            <Ionicons name="search" size={20} color={theme.text.strong} />
          </TouchableOpacity>
          <NotificationBellButton />
        </View>
      </View>
    </View>
  )
}
