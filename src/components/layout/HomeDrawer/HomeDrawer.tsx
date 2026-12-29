import React, { useCallback, useMemo, useRef } from 'react'

import { Ionicons } from '@expo/vector-icons'
import { BottomSheetModal } from '@gorhom/bottom-sheet'
import { useRouter } from 'expo-router'
import { ScrollView, TouchableOpacity, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { EditSubscriptionsSheet } from '@/components/drawer/EditSubscriptionsSheet'
import { BottomSheetBackdropComponent } from '@/components/ui/BottomSheetBackdropComponent/BottomSheetBackdropComponent'
import { AppText, Button } from '@/components/ui/primitives'
import { useCategoryFilterStore } from '@/store/categoryFilterStore'
import { useCategoryStore } from '@/store/categoryStore'
import { pressOpacity, radius, useTheme } from '@/theme'
import { scrollHomeToTop } from '@/utils/scrollRefs'

interface HomeDrawerProps {
  navigation: {
    closeDrawer: () => void
  }
}

export default function HomeDrawer(props: HomeDrawerProps) {
  const { theme } = useTheme()
  const insets = useSafeAreaInsets()
  const router = useRouter()

  const subscribedCategories = useCategoryStore((s) => s.subscribedCategories)
  const selectedCategory = useCategoryFilterStore((s) => s.selectedCategory)
  const setSelectedCategory = useCategoryFilterStore(
    (s) => s.setSelectedCategory
  )
  const clearCategory = useCategoryFilterStore((s) => s.clearCategory)

  const bottomSheetRef = useRef<BottomSheetModal>(null)
  const snapPoints = useMemo(() => ['82%'], [])

  const handlePresentSheet = useCallback(() => {
    bottomSheetRef.current?.present()
  }, [])

  const handleDismissSheet = useCallback(() => {
    bottomSheetRef.current?.dismiss()
  }, [])

  const handleSelectAll = () => {
    clearCategory()
    props.navigation.closeDrawer()
    scrollHomeToTop()
  }

  const handleSelectCategory = (name: string) => {
    setSelectedCategory(name)
    props.navigation.closeDrawer()
    scrollHomeToTop()
  }

  const handleOpenManage = () => {
    props.navigation.closeDrawer()
    router.push('/managing-notification-subscriptions')
  }

  return (
    <View
      className="flex-1"
      style={{
        backgroundColor: theme.background.layer1,
        paddingTop: insets.top + 8,
      }}
    >
      {/* 드로어 상단 타이틀 */}
      <View
        className="flex-row items-center justify-between px-5 pb-4 pt-2"
        style={{
          borderBottomWidth: 1,
          borderBottomColor: theme.line.normal,
        }}
      >
        <View>
          <AppText variant="head20" color={theme.text.strong}>
            공지 피드
          </AppText>
          <AppText
            variant="caption12"
            color={theme.text.alternative}
            className="mt-0.5"
          >
            관심 학과·기관 공지만 모아보세요
          </AppText>
        </View>
        <TouchableOpacity
          onPress={() => props.navigation.closeDrawer()}
          activeOpacity={pressOpacity.icon}
          className="h-9 w-9 items-center justify-center rounded-xl"
          style={{ backgroundColor: theme.background.layer2 }}
        >
          <Ionicons name="close" size={20} color={theme.text.neutral} />
        </TouchableOpacity>
      </View>

      <ScrollView
        className="flex-1"
        contentContainerStyle={{
          paddingTop: 12,
          paddingHorizontal: 14,
          paddingBottom: 16,
        }}
        showsVerticalScrollIndicator={false}
      >
        {/* 전체 공지 */}
        <TouchableOpacity
          activeOpacity={pressOpacity.row}
          onPress={handleSelectAll}
          className="mb-4 flex-row items-center justify-between px-3.5 py-3"
          style={{
            borderRadius: radius.sm,
            backgroundColor: !selectedCategory
              ? theme.brand.weak
              : theme.background.layer2,
            borderWidth: 1,
            borderColor: !selectedCategory
              ? theme.brand.normal
              : theme.line.normal,
          }}
        >
          <View className="flex-row items-center gap-2.5">
            <Ionicons
              name="sparkles-outline"
              size={18}
              color={
                !selectedCategory ? theme.brand.strong : theme.text.neutral
              }
            />
            <AppText
              variant={!selectedCategory ? 'body15Bold' : 'body15Medium'}
              color={!selectedCategory ? theme.brand.strong : theme.text.strong}
            >
              전체 공지사항
            </AppText>
          </View>
          {!selectedCategory && (
            <Ionicons
              name="checkmark-circle"
              size={18}
              color={theme.brand.normal}
            />
          )}
        </TouchableOpacity>

        {/* 구독 게시판 섹션 헤더 */}
        <View className="mb-2 flex-row items-center justify-between px-1.5">
          <View className="flex-row items-center gap-1.5">
            <AppText variant="caption12Bold" color={theme.text.alternative}>
              내 구독 게시판
            </AppText>
            <AppText variant="caption12Bold" color={theme.brand.normal} tabular>
              {subscribedCategories.length}
            </AppText>
          </View>

          <View className="flex-row items-center gap-1">
            {subscribedCategories.length > 0 && (
              <TouchableOpacity
                onPress={handlePresentSheet}
                activeOpacity={pressOpacity.icon}
                className="rounded-lg px-2.5 py-1"
                style={{ backgroundColor: theme.background.layer2 }}
              >
                <AppText variant="caption12SemiBold" color={theme.text.neutral}>
                  순서 편집
                </AppText>
              </TouchableOpacity>
            )}
            <TouchableOpacity
              onPress={handleOpenManage}
              activeOpacity={pressOpacity.icon}
              className="flex-row items-center gap-0.5 rounded-lg px-2.5 py-1"
              style={{ backgroundColor: theme.brand.weak }}
            >
              <Ionicons name="add" size={14} color={theme.brand.strong} />
              <AppText variant="caption12SemiBold" color={theme.brand.strong}>
                추가
              </AppText>
            </TouchableOpacity>
          </View>
        </View>

        {/* 구독 게시판 목록 */}
        {subscribedCategories.length === 0 ? (
          <View
            className="mt-2 items-center px-4 py-8"
            style={{
              backgroundColor: theme.background.layer2,
              borderRadius: radius.md,
              borderWidth: 1,
              borderColor: theme.line.normal,
            }}
          >
            <Ionicons
              name="folder-open-outline"
              size={28}
              color={theme.text.alternative}
            />
            <AppText
              variant="body14SemiBold"
              color={theme.text.strong}
              className="mt-2.5 text-center"
            >
              구독한 게시판이 없어요
            </AppText>
            <AppText
              variant="caption12"
              color={theme.text.alternative}
              className="mt-1 text-center"
            >
              학과나 기관을 추가하면 빠르게 필터링할 수 있어요
            </AppText>
            <View className="mt-4 w-full">
              <Button
                title="게시판 추가하기"
                variant="secondary"
                onPress={handleOpenManage}
              />
            </View>
          </View>
        ) : (
          <View className="gap-1.5">
            {subscribedCategories.map((cat) => {
              const isSelected = selectedCategory === cat.name
              return (
                <TouchableOpacity
                  key={cat.id}
                  activeOpacity={pressOpacity.row}
                  onPress={() => handleSelectCategory(cat.name)}
                  className="flex-row items-center justify-between px-3.5 py-3"
                  style={{
                    borderRadius: radius.sm,
                    backgroundColor: isSelected
                      ? theme.brand.weak
                      : 'transparent',
                  }}
                >
                  <AppText
                    variant={isSelected ? 'body15Bold' : 'body15Medium'}
                    color={isSelected ? theme.brand.strong : theme.text.normal}
                    numberOfLines={1}
                    className="flex-1 pr-2"
                  >
                    {cat.name}
                  </AppText>
                  {isSelected && (
                    <Ionicons
                      name="checkmark-circle"
                      size={18}
                      color={theme.brand.normal}
                    />
                  )}
                </TouchableOpacity>
              )
            })}
          </View>
        )}
      </ScrollView>

      {/* 하단 알림 구독 바로가기 */}
      <View
        className="px-4 pt-3"
        style={{
          paddingBottom: Math.max(insets.bottom, 16),
          borderTopWidth: 1,
          borderTopColor: theme.line.normal,
        }}
      >
        <TouchableOpacity
          activeOpacity={pressOpacity.row}
          onPress={() => {
            props.navigation.closeDrawer()
            router.push('/notification-setting')
          }}
          className="flex-row items-center justify-between rounded-xl px-3.5 py-3"
          style={{ backgroundColor: theme.background.layer2 }}
        >
          <View className="flex-row items-center gap-2.5">
            <Ionicons
              name="notifications-outline"
              size={18}
              color={theme.brand.normal}
            />
            <AppText variant="body14SemiBold" color={theme.text.strong}>
              푸시 알림 구독 관리
            </AppText>
          </View>
          <Ionicons
            name="chevron-forward"
            size={16}
            color={theme.text.alternative}
          />
        </TouchableOpacity>
      </View>

      {/* 순서 편집 바텀시트 (index=0 수정, dismiss 사용) */}
      <BottomSheetModal
        ref={bottomSheetRef}
        index={0}
        snapPoints={snapPoints}
        backdropComponent={BottomSheetBackdropComponent}
        enablePanDownToClose
        backgroundStyle={{ backgroundColor: theme.background.layer1 }}
        handleIndicatorStyle={{ backgroundColor: theme.line.strong }}
      >
        <EditSubscriptionsSheet onClose={handleDismissSheet} />
      </BottomSheetModal>
    </View>
  )
}
