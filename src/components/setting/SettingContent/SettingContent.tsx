import React, { useEffect, useMemo, useRef, useState } from 'react'

import { Ionicons } from '@expo/vector-icons'
import { BottomSheetModal } from '@gorhom/bottom-sheet'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { useRouter } from 'expo-router'
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  TouchableOpacity,
  View,
} from 'react-native'

import { LIQUID_TAB_BAR_CLEARANCE } from '@/components/layout/LiquidTabBar/LiquidTabBar'
import { KeywordManageSheet } from '@/components/notice/KeywordManageSheet/KeywordManageSheet'
import { BottomSheetBackdropComponent } from '@/components/ui/BottomSheetBackdropComponent/BottomSheetBackdropComponent'
import { AppText, SegmentedControl } from '@/components/ui/primitives'
import { compareSemver, useAppVersionCheck } from '@/hooks/useAppVersionCheck'
import { useResponsiveLayout } from '@/hooks/useResponsiveLayout'
import { useAdStore } from '@/store/adStore'
import { useCategoryFilterStore } from '@/store/categoryFilterStore'
import { useCategoryStore } from '@/store/categoryStore'
import { useKeywordStore } from '@/store/keywordStore'
import { useNotificationCacheStore } from '@/store/notificationCacheStore'
import { useNotificationStore } from '@/store/notificationStore'
import { useReadNoticeStore } from '@/store/readNoticeStore'
import { useReminderStore } from '@/store/reminderStore'
import { useScheduleStore } from '@/store/scheduleStore'
import { useScrapStore } from '@/store/scrapStore'
import { useSearchStore } from '@/store/searchStore'
import { useThemeStore } from '@/store/themeStore'
import { pressOpacity, useTheme, type ThemeMode } from '@/theme'
import { cancelLocalReminder } from '@/utils/localReminders'
import { queryClient } from '@/utils/queryClient'
import { registerTabScrollRef } from '@/utils/scrollRefs'
import { openStorePage, openStoreReview } from '@/utils/storeLinks'
import { showInfoToast, showSuccessToast } from '@/utils/toastUtils'

const THEME_OPTIONS: readonly { value: ThemeMode; label: string }[] = [
  { value: 'system', label: '시스템' },
  { value: 'light', label: '라이트' },
  { value: 'dark', label: '다크' },
]

const appSupportMenus = [
  {
    id: 'notifications',
    title: '알림 구독 설정',
    icon: 'notifications-outline' as const,
  },
  {
    id: 'feeds',
    title: '공지 피드 관리',
    icon: 'albums-outline' as const,
  },
  {
    id: 'keywords',
    title: '피드 강조 키워드',
    icon: 'pricetag-outline' as const,
  },
  {
    id: 'review',
    title: '앱 리뷰 남기기',
    icon: 'star-outline' as const,
  },
  {
    id: 'help',
    title: '건의하기',
    icon: 'chatbubble-ellipses-outline' as const,
  },
] as const

const appInfoMenus = [
  { id: 'terms', title: '이용 약관', icon: 'document-text-outline' as const },
  {
    id: 'privacy',
    title: '개인정보 처리방침',
    icon: 'shield-checkmark-outline' as const,
  },
  {
    id: 'license',
    title: '오픈소스 라이선스',
    icon: 'code-slash-outline' as const,
  },
] as const

export default function SettingContent() {
  const { theme, themeMode, setThemeMode } = useTheme()
  const router = useRouter()
  const { readingMaxWidth, isTabletOrFoldable } = useResponsiveLayout()
  const scrollRef = useRef<React.ComponentRef<typeof ScrollView>>(null)
  const keywordSheetRef = useRef<BottomSheetModal>(null)
  const keywordSnapPoints = useMemo(() => ['72%'], [])
  const [isCheckingVersion, setIsCheckingVersion] = useState(false)

  useEffect(() => {
    registerTabScrollRef('setting', scrollRef)
    return () => registerTabScrollRef('setting', null)
  }, [])

  const isNotificationsEnabled = useNotificationStore(
    (s) => s.notificationEnabled
  )
  const subscribedCount = useCategoryStore((s) => s.subscribedCategories.length)
  const keywordCount = useKeywordStore((s) => s.keywords.length)
  const reminders = useReminderStore((s) => s.reminders)
  const activeReminderList = Object.values(reminders).filter(
    (r) => r.triggerAt > Date.now()
  )

  const {
    currentVersion,
    latestVersion,
    hasUpdate,
    storeUrl,
    refetch: refetchVersion,
  } = useAppVersionCheck(true)

  const handleMenuPress = (menuId: string) => {
    switch (menuId) {
      case 'notifications':
        router.push('/notification-setting')
        break
      case 'feeds':
        router.push('/managing-notification-subscriptions')
        break
      case 'keywords':
        keywordSheetRef.current?.present()
        break
      case 'review':
        void openStoreReview()
        break
      case 'help':
        router.push('/suggestion')
        break
      case 'terms':
        router.push('/terms-of-service')
        break
      case 'privacy':
        router.push('/privacy-policy')
        break
      case 'license':
        router.push('/open-source-licenses')
        break
      default:
    }
  }

  const handleVersionPress = async () => {
    if (isCheckingVersion) return
    if (hasUpdate) {
      Alert.alert(
        '새 버전 업데이트',
        `현재 v${currentVersion} → 최신 v${latestVersion} 버전이 출시되었어요. 스토어로 이동할까요?`,
        [
          { text: '나중에', style: 'cancel' },
          {
            text: '업데이트',
            onPress: () => void openStorePage(storeUrl),
          },
        ]
      )
      return
    }
    setIsCheckingVersion(true)
    try {
      const res = await refetchVersion()
      const fetchedLatest = res.data?.latest_version
      if (fetchedLatest && compareSemver(currentVersion, fetchedLatest) < 0) {
        Alert.alert(
          '새 버전 업데이트',
          `현재 v${currentVersion} → 최신 v${fetchedLatest} 버전이 출시되었어요. 스토어로 이동할까요?`,
          [
            { text: '나중에', style: 'cancel' },
            {
              text: '업데이트',
              onPress: () => void openStorePage(storeUrl),
            },
          ]
        )
      } else {
        showInfoToast(`최신 버전(v${currentVersion})을 사용 중이에요`)
      }
    } finally {
      setIsCheckingVersion(false)
    }
  }

  const getSupportRightBadge = (menuId: string) => {
    if (menuId === 'notifications') {
      return {
        label: isNotificationsEnabled ? 'ON' : 'OFF',
        color: isNotificationsEnabled
          ? theme.brand.normal
          : theme.text.alternative,
      }
    }
    if (menuId === 'feeds') {
      return {
        label: `구독 ${subscribedCount}개`,
        color: theme.text.alternative,
      }
    }
    if (menuId === 'keywords') {
      return {
        label: `${keywordCount}개`,
        color: keywordCount > 0 ? theme.brand.strong : theme.text.alternative,
      }
    }
    return null
  }

  const handleClearAllReminders = () => {
    if (activeReminderList.length === 0) return
    Alert.alert(
      '예약된 리마인더 모두 취소',
      `예약된 ${activeReminderList.length}건의 로컬 리마인더 알림을 모두 취소할까요?`,
      [
        { text: '취소', style: 'cancel' },
        {
          text: '모두 취소',
          style: 'destructive',
          onPress: async () => {
            for (const r of activeReminderList) {
              await cancelLocalReminder(r.key)
            }
            showSuccessToast('예약된 리마인더를 모두 취소했어요')
          },
        },
      ]
    )
  }

  const handleDevReset = () => {
    Alert.alert(
      '개발자 도구',
      '앱의 모든 영속성 데이터를 초기화할까요?\n(AsyncStorage · Zustand 스토어 · React Query 캐시)',
      [
        { text: '취소', style: 'cancel' },
        {
          text: '초기화',
          style: 'destructive',
          onPress: async () => {
            try {
              await AsyncStorage.clear()
              useNotificationStore.getState().resetSettings()
              useCategoryStore.getState().setSubscribedCategories([])
              useCategoryFilterStore.getState().clearCategory()
              useKeywordStore.getState().clearKeywords()
              useScrapStore.getState().clearScraps()
              useSearchStore.getState().clearHistory()
              useReadNoticeStore.getState().clearReadHistory()
              useReminderStore.getState().clearReminders()
              useScheduleStore.getState().clearSchedules()
              useNotificationCacheStore.getState().clearAll()
              useThemeStore.getState().resetTheme()
              useAdStore.setState({
                todayAdCount: 0,
                lastAdDate: null,
                linkOpenCount: 0,
                homeFeedLoadMoreCount: 0,
                lastInterstitialAt: 0,
                lastAppOpenAt: 0,
              })
              queryClient.clear()
              Alert.alert('완료', '모든 데이터가 초기화되었어요.')
            } catch {
              Alert.alert('오류', '초기화 중 문제가 발생했어요.')
            }
          },
        },
      ]
    )
  }

  return (
    <View
      className="flex-1"
      style={{ backgroundColor: theme.background.canvas }}
    >
      <ScrollView
        ref={scrollRef}
        style={{ backgroundColor: theme.background.canvas }}
        contentContainerStyle={{
          paddingTop: 18,
          paddingBottom: LIQUID_TAB_BAR_CLEARANCE + 28,
          width: '100%',
          maxWidth: isTabletOrFoldable ? readingMaxWidth : undefined,
          alignSelf: 'center',
        }}
        showsVerticalScrollIndicator
        indicatorStyle={theme.isDark ? 'white' : 'black'}
        scrollIndicatorInsets={{ bottom: LIQUID_TAB_BAR_CLEARANCE }}
      >
        {/* 화면 테마 (시스템 / 라이트 / 다크 3단 세그먼트) */}
        <View className="px-5">
          <AppText
            variant="caption12Bold"
            color={theme.text.alternative}
            className="mb-2.5"
          >
            화면 테마
          </AppText>
          <SegmentedControl
            options={THEME_OPTIONS}
            value={themeMode}
            onChange={setThemeMode}
          />
        </View>

        {/* 예약된 리마인더 현황 */}
        {activeReminderList.length > 0 && (
          <View
            className="mx-5 mt-6 flex-row items-center justify-between py-4"
            style={{
              borderTopWidth: 1,
              borderTopColor: theme.line.neutral,
            }}
          >
            <View className="flex-1 pr-3">
              <AppText variant="body15Bold" color={theme.text.strong} tabular>
                예약된 리마인더 {activeReminderList.length}건
              </AppText>
              <AppText
                variant="caption12"
                color={theme.text.alternative}
                className="mt-0.5"
              >
                학사일정 및 공지 다시 알림이 예약되어 있어요
              </AppText>
            </View>
            <TouchableOpacity
              onPress={handleClearAllReminders}
              activeOpacity={pressOpacity.icon}
              className="py-1 pl-2"
            >
              <AppText variant="caption12Bold" color={theme.status.urgent.text}>
                전체 취소
              </AppText>
            </TouchableOpacity>
          </View>
        )}

        {/* 앱 지원 */}
        <View
          className="mx-5 mt-7 pt-5"
          style={{
            borderTopWidth: 1,
            borderTopColor: theme.line.neutral,
          }}
        >
          <AppText
            variant="caption12Bold"
            color={theme.text.alternative}
            className="mb-1"
          >
            앱 지원
          </AppText>
          {appSupportMenus.map((menu, index) => {
            const rightBadge = getSupportRightBadge(menu.id)
            return (
              <TouchableOpacity
                key={menu.id}
                activeOpacity={pressOpacity.row}
                className="flex-row items-center justify-between py-3.5"
                style={{
                  borderBottomWidth:
                    index === appSupportMenus.length - 1 ? 0 : 1,
                  borderBottomColor: theme.line.neutral,
                }}
                onPress={() => handleMenuPress(menu.id)}
              >
                <View className="flex-row items-center gap-3">
                  <Ionicons
                    name={menu.icon}
                    size={18}
                    color={theme.text.neutral}
                  />
                  <AppText variant="body15" color={theme.text.strong}>
                    {menu.title}
                  </AppText>
                </View>
                <View className="flex-row items-center gap-1.5">
                  {rightBadge && (
                    <AppText
                      variant="caption12Bold"
                      color={rightBadge.color}
                      tabular
                    >
                      {rightBadge.label}
                    </AppText>
                  )}
                  <Ionicons
                    name="chevron-forward"
                    size={17}
                    color={theme.text.disable}
                  />
                </View>
              </TouchableOpacity>
            )
          })}
        </View>

        {/* 앱 정보 */}
        <View
          className="mx-5 mt-5 pt-5"
          style={{
            borderTopWidth: 1,
            borderTopColor: theme.line.neutral,
          }}
        >
          <AppText
            variant="caption12Bold"
            color={theme.text.alternative}
            className="mb-1"
          >
            앱 정보
          </AppText>
          {appInfoMenus.map((menu) => (
            <TouchableOpacity
              key={menu.id}
              activeOpacity={pressOpacity.row}
              className="flex-row items-center justify-between py-3.5"
              style={{
                borderBottomWidth: 1,
                borderBottomColor: theme.line.neutral,
              }}
              onPress={() => handleMenuPress(menu.id)}
            >
              <View className="flex-row items-center gap-3">
                <Ionicons
                  name={menu.icon}
                  size={18}
                  color={theme.text.neutral}
                />
                <AppText variant="body15" color={theme.text.strong}>
                  {menu.title}
                </AppText>
              </View>
              <Ionicons
                name="chevron-forward"
                size={17}
                color={theme.text.disable}
              />
            </TouchableOpacity>
          ))}
          <TouchableOpacity
            activeOpacity={pressOpacity.row}
            disabled={isCheckingVersion}
            onPress={() => void handleVersionPress()}
            className="flex-row items-center justify-between py-3.5"
          >
            <View className="flex-row items-center gap-3">
              <Ionicons
                name="information-circle-outline"
                size={18}
                color={theme.text.neutral}
              />
              <AppText variant="body15" color={theme.text.strong}>
                현재 버전
              </AppText>
            </View>
            <View className="flex-row items-center gap-2">
              {isCheckingVersion ? (
                <ActivityIndicator size="small" color={theme.brand.normal} />
              ) : (
                hasUpdate && (
                  <View
                    className="rounded-full px-2 py-0.5"
                    style={{ backgroundColor: theme.brand.weak }}
                  >
                    <AppText variant="caption10Bold" color={theme.brand.strong}>
                      업데이트
                    </AppText>
                  </View>
                )
              )}
              <AppText variant="body14Bold" color={theme.brand.strong} tabular>
                v{currentVersion}
              </AppText>
            </View>
          </TouchableOpacity>
        </View>

        {/* 개발자 도구 */}
        {__DEV__ && (
          <View
            className="mx-5 mt-5 pt-5"
            style={{
              borderTopWidth: 1,
              borderTopColor: theme.line.neutral,
            }}
          >
            <AppText
              variant="caption12Bold"
              color={theme.text.alternative}
              className="mb-1"
            >
              개발자 도구
            </AppText>
            <TouchableOpacity
              activeOpacity={pressOpacity.row}
              className="flex-row items-center justify-between py-3.5"
              onPress={handleDevReset}
            >
              <AppText variant="body15" color={theme.status.urgent.text}>
                앱 영속성 데이터 초기화
              </AppText>
              <Ionicons
                name="trash-outline"
                size={18}
                color={theme.status.urgent.text}
              />
            </TouchableOpacity>
          </View>
        )}
      </ScrollView>

      {/* 관심 키워드 관리 바텀시트 */}
      <BottomSheetModal
        ref={keywordSheetRef}
        index={0}
        snapPoints={keywordSnapPoints}
        enableDynamicSizing={false}
        backdropComponent={BottomSheetBackdropComponent}
        enablePanDownToClose
        keyboardBehavior="interactive"
        keyboardBlurBehavior="restore"
        backgroundStyle={{ backgroundColor: theme.background.layer1 }}
        handleIndicatorStyle={{ backgroundColor: theme.line.strong }}
      >
        <KeywordManageSheet
          onClose={() => keywordSheetRef.current?.dismiss()}
        />
      </BottomSheetModal>
    </View>
  )
}
