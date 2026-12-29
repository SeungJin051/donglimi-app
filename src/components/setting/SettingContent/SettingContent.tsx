import React from 'react'

import { Ionicons } from '@expo/vector-icons'
import AsyncStorage from '@react-native-async-storage/async-storage'
import Constants from 'expo-constants'
import { useRouter } from 'expo-router'
import { Alert, ScrollView, TouchableOpacity, View } from 'react-native'

import { AppText, Card, SegmentedControl } from '@/components/ui/primitives'
import { useCategoryFilterStore } from '@/store/categoryFilterStore'
import { useNotificationCacheStore } from '@/store/notificationCacheStore'
import { useNotificationStore } from '@/store/notificationStore'
import { useReadNoticeStore } from '@/store/readNoticeStore'
import { useReminderStore } from '@/store/reminderStore'
import { useScrapStore } from '@/store/scrapStore'
import { useSearchStore } from '@/store/searchStore'
import { useThemeStore } from '@/store/themeStore'
import { pressOpacity, useTheme, type ThemeMode } from '@/theme'
import { cancelLocalReminder } from '@/utils/localReminders'
import { queryClient } from '@/utils/queryClient'
import { showSuccessToast } from '@/utils/toastUtils'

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

  const reminders = useReminderStore((s) => s.reminders)
  const activeReminderList = Object.values(reminders).filter(
    (r) => r.triggerAt > Date.now()
  )
  const appVersion = Constants.expoConfig?.version ?? '2.0.0'

  const handleMenuPress = (menuId: string) => {
    switch (menuId) {
      case 'notifications':
        router.push('/notification-setting')
        break
      case 'feeds':
        router.push('/managing-notification-subscriptions')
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
              useCategoryFilterStore.getState().clearCategory()
              useScrapStore.getState().clearScraps()
              useSearchStore.getState().clearHistory()
              useReadNoticeStore.getState().clearReadHistory()
              useReminderStore.getState().clearReminders()
              useNotificationCacheStore.getState().clearAll()
              useThemeStore.getState().resetTheme()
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
    <ScrollView
      style={{ backgroundColor: theme.background.canvas }}
      contentContainerStyle={{ padding: 16, gap: 14, paddingBottom: 36 }}
      showsVerticalScrollIndicator={false}
    >
      {/* 화면 테마 (시스템 / 라이트 / 다크 3단 세그먼트) */}
      <Card>
        <View className="mb-3 flex-row items-center gap-2">
          <Ionicons
            name="contrast-outline"
            size={18}
            color={theme.brand.normal}
          />
          <AppText variant="body16Bold" color={theme.text.strong}>
            화면 테마
          </AppText>
        </View>
        <SegmentedControl
          options={THEME_OPTIONS}
          value={themeMode}
          onChange={setThemeMode}
        />
      </Card>

      {/* 예약된 리마인더 현황 */}
      {activeReminderList.length > 0 && (
        <Card>
          <View className="flex-row items-center justify-between">
            <View className="flex-row items-center gap-2">
              <Ionicons
                name="alarm-outline"
                size={18}
                color={theme.brand.normal}
              />
              <View>
                <AppText variant="body15Bold" color={theme.text.strong} tabular>
                  예약된 리마인더 {activeReminderList.length}건
                </AppText>
                <AppText variant="caption12" color={theme.text.alternative}>
                  학사일정 및 공지 다시 알림이 예약되어 있어요
                </AppText>
              </View>
            </View>
            <TouchableOpacity
              onPress={handleClearAllReminders}
              activeOpacity={pressOpacity.icon}
              className="rounded-lg px-2.5 py-1"
              style={{ backgroundColor: theme.status.urgent.bg }}
            >
              <AppText
                variant="caption12SemiBold"
                color={theme.status.urgent.text}
              >
                전체 취소
              </AppText>
            </TouchableOpacity>
          </View>
        </Card>
      )}

      {/* 앱 지원 */}
      <Card padded={false} className="overflow-hidden">
        <View
          className="px-4 py-3"
          style={{
            borderBottomWidth: 1,
            borderBottomColor: theme.line.normal,
          }}
        >
          <AppText variant="caption12Bold" color={theme.text.alternative}>
            앱 지원
          </AppText>
        </View>
        {appSupportMenus.map((menu, index) => (
          <TouchableOpacity
            key={menu.id}
            activeOpacity={pressOpacity.row}
            className="flex-row items-center justify-between px-4 py-3.5"
            style={{
              borderBottomWidth: index === appSupportMenus.length - 1 ? 0 : 1,
              borderBottomColor: theme.line.neutral,
            }}
            onPress={() => handleMenuPress(menu.id)}
          >
            <View className="flex-row items-center gap-3">
              <Ionicons name={menu.icon} size={19} color={theme.text.neutral} />
              <AppText variant="body15Medium" color={theme.text.strong}>
                {menu.title}
              </AppText>
            </View>
            <Ionicons
              name="chevron-forward"
              size={18}
              color={theme.text.disable}
            />
          </TouchableOpacity>
        ))}
      </Card>

      {/* 앱 정보 */}
      <Card padded={false} className="overflow-hidden">
        <View
          className="px-4 py-3"
          style={{
            borderBottomWidth: 1,
            borderBottomColor: theme.line.normal,
          }}
        >
          <AppText variant="caption12Bold" color={theme.text.alternative}>
            앱 정보
          </AppText>
        </View>
        {appInfoMenus.map((menu) => (
          <TouchableOpacity
            key={menu.id}
            activeOpacity={pressOpacity.row}
            className="flex-row items-center justify-between px-4 py-3.5"
            style={{
              borderBottomWidth: 1,
              borderBottomColor: theme.line.neutral,
            }}
            onPress={() => handleMenuPress(menu.id)}
          >
            <View className="flex-row items-center gap-3">
              <Ionicons name={menu.icon} size={19} color={theme.text.neutral} />
              <AppText variant="body15Medium" color={theme.text.strong}>
                {menu.title}
              </AppText>
            </View>
            <Ionicons
              name="chevron-forward"
              size={18}
              color={theme.text.disable}
            />
          </TouchableOpacity>
        ))}
        <View className="flex-row items-center justify-between px-4 py-3.5">
          <View className="flex-row items-center gap-3">
            <Ionicons
              name="information-circle-outline"
              size={19}
              color={theme.text.neutral}
            />
            <AppText variant="body15Medium" color={theme.text.strong}>
              현재 버전
            </AppText>
          </View>
          <AppText variant="body14SemiBold" color={theme.brand.strong} tabular>
            v{appVersion}
          </AppText>
        </View>
      </Card>

      {/* 개발자 도구 */}
      {__DEV__ && (
        <Card
          padded={false}
          className="overflow-hidden"
          style={{
            backgroundColor: theme.status.urgent.bg,
            borderColor: theme.status.urgent.text,
          }}
        >
          <View
            className="px-4 py-3"
            style={{
              borderBottomWidth: 1,
              borderBottomColor: theme.line.normal,
            }}
          >
            <AppText variant="caption12Bold" color={theme.status.urgent.text}>
              개발자 도구
            </AppText>
          </View>
          <TouchableOpacity
            activeOpacity={pressOpacity.row}
            className="flex-row items-center justify-between px-4 py-3.5"
            onPress={handleDevReset}
          >
            <AppText variant="body15Medium" color={theme.status.urgent.text}>
              앱 영속성 데이터 초기화
            </AppText>
            <Ionicons
              name="trash-outline"
              size={19}
              color={theme.status.urgent.text}
            />
          </TouchableOpacity>
        </Card>
      )}
    </ScrollView>
  )
}
