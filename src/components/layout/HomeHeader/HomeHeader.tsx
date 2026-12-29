import React from 'react'

import { Ionicons } from '@expo/vector-icons'
import { DrawerActions, useNavigation } from '@react-navigation/native'
import { useRouter } from 'expo-router'
import { Image, TouchableOpacity, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import donglimiLogo from '@/assets/images/donglimi-logo.png'
import { AppText } from '@/components/ui/primitives'
import { useCategoryFilterStore } from '@/store/categoryFilterStore'
import { pressOpacity, radius, tabHeaderLayout, useTheme } from '@/theme'
import { scrollHomeToTop } from '@/utils/scrollRefs'

export function HomeHeader() {
  const { theme } = useTheme()
  const insets = useSafeAreaInsets()
  const navigation = useNavigation()
  const router = useRouter()
  const selectedCategory = useCategoryFilterStore((s) => s.selectedCategory)
  const clearCategory = useCategoryFilterStore((s) => s.clearCategory)

  const handleOpenDrawer = () => {
    navigation.dispatch(DrawerActions.openDrawer())
  }

  const handleLogoPress = () => {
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
        style={{ height: tabHeaderLayout.rowHeight }}
      >
        {/* 좌측: 드로어 + 브랜드 로고/타이틀 */}
        <View className="flex-1 flex-row items-center gap-2.5">
          <TouchableOpacity
            onPress={handleOpenDrawer}
            activeOpacity={pressOpacity.icon}
            className="h-9 w-9 items-center justify-center rounded-xl"
            style={{ backgroundColor: theme.background.layer2 }}
            accessibilityLabel="학과·카테고리 메뉴 열기"
          >
            <Ionicons name="menu" size={22} color={theme.text.strong} />
          </TouchableOpacity>

          <TouchableOpacity
            onPress={handleLogoPress}
            activeOpacity={pressOpacity.row}
            className="flex-1 flex-row items-center gap-2"
          >
            <View
              className="h-8 w-8 items-center justify-center overflow-hidden"
              style={{
                borderRadius: radius.xs,
                backgroundColor: theme.brand.weak,
              }}
            >
              <Image
                source={donglimiLogo}
                style={{ width: 26, height: 26 }}
                resizeMode="contain"
              />
            </View>
            <AppText
              variant="head18"
              color={theme.text.strong}
              numberOfLines={1}
            >
              {selectedCategory ?? '동리미'}
            </AppText>
          </TouchableOpacity>
        </View>

        {/* 우측: 검색 버튼 */}
        <TouchableOpacity
          onPress={() => router.push('/homepage-search')}
          activeOpacity={pressOpacity.icon}
          className="h-9 w-9 items-center justify-center rounded-xl"
          style={{ backgroundColor: theme.background.layer2 }}
          accessibilityLabel="공지 검색"
        >
          <Ionicons name="search" size={20} color={theme.text.strong} />
        </TouchableOpacity>
      </View>
    </View>
  )
}
