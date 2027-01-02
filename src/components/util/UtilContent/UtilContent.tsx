import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'

import { Ionicons } from '@expo/vector-icons'
import { useRouter } from 'expo-router'
import {
  Image,
  RefreshControl,
  ScrollView,
  TouchableOpacity,
  View,
} from 'react-native'

import { LIQUID_TAB_BAR_CLEARANCE } from '@/components/layout/LiquidTabBar/LiquidTabBar'
import { CenterAdCard } from '@/components/notice/CenterAdCard/CenterAdCard'
import {
  AppText,
  Button,
  ScheduleHeroSkeleton,
} from '@/components/ui/primitives'
import { formatSemesterLabel, getDDayAccentColor } from '@/constants/schedule'
import { quickItem } from '@/constants/utilContent'
import { useFetchNotices } from '@/hooks/useFetchNotices'
import { useInternetStatus } from '@/hooks/useInternetStatus'
import { useResponsiveLayout } from '@/hooks/useResponsiveLayout'
import { useScheduleReminderToggle } from '@/hooks/useScheduleReminderToggle'
import { useUnifiedSchedules } from '@/hooks/useUnifiedSchedules'
import { useInAppBrowser } from '@/providers/InAppBrowserProvider'
import { useReadNoticeStore } from '@/store/readNoticeStore'
import { useReminderStore } from '@/store/reminderStore'
import { useScrapStore } from '@/store/scrapStore'
import { pressOpacity, radius, useTheme } from '@/theme'
import { getRelativeOrFormattedDate } from '@/utils/dateUtils'
import { getDepartmentTone } from '@/utils/departmentStyles'
import { registerTabScrollRef } from '@/utils/scrollRefs'
import { showInfoToast, showSuccessToast } from '@/utils/toastUtils'

export const UtilContent = () => {
  const { theme } = useTheme()
  const router = useRouter()
  const { isOnline } = useInternetStatus()
  const { isDualPane, dualMaxWidth, horizontalPadding } = useResponsiveLayout()
  const { openUrl, openNotice } = useInAppBrowser()
  const scrollRef = useRef<React.ComponentRef<typeof ScrollView>>(null)
  const [refreshing, setRefreshing] = useState(false)

  useEffect(() => {
    registerTabScrollRef('index', scrollRef)
    return () => registerTabScrollRef('index', null)
  }, [])

  const {
    upcomingItems: allUpcoming,
    academicYear,
    semester,
    isLoading,
    isRefetching,
    error,
    refetch,
  } = useUnifiedSchedules()

  const handleToggleReminder = useScheduleReminderToggle()
  // 공지 탭 학과 필터와 무관하게 전체 최신 공지를 조회 (공지 탭 전체 캐시와 키 공유)
  const { data: noticesData, refetch: refetchNotices } = useFetchNotices(12, {
    ignoreCategoryFilter: true,
  })
  const reminders = useReminderStore((s) => s.reminders)
  const readHashes = useReadNoticeStore((s) => s.readHashes)
  const scraps = useScrapStore((s) => s.scraps)

  const readHashSet = useMemo(() => new Set(readHashes), [readHashes])
  const scrapedHashSet = useMemo(
    () => new Set(scraps.map((s) => s.notice.content_hash)),
    [scraps]
  )

  const handleRefresh = useCallback(async () => {
    if (!isOnline) {
      showInfoToast('오프라인 상태예요', '인터넷 연결을 확인해 주세요.')
      return
    }
    setRefreshing(true)
    try {
      await Promise.all([refetch(), refetchNotices()])
      showSuccessToast('최신 정보를 불러왔어요')
    } finally {
      setRefreshing(false)
    }
  }, [isOnline, refetch, refetchNotices])

  const heroItem = allUpcoming[0] ?? null
  const secondaryItems = useMemo(() => allUpcoming.slice(1, 3), [allUpcoming])
  const personalCount = useMemo(
    () => allUpcoming.filter((i) => i.source === 'mine').length,
    [allUpcoming]
  )

  const latestNotices = useMemo(() => {
    const firstPage = noticesData?.pages?.[0]?.notices ?? []
    const seen = new Set<string>()
    return firstPage
      .filter((n) => {
        if (!n.content_hash || seen.has(n.content_hash)) return false
        seen.add(n.content_hash)
        return true
      })
      .slice(0, 3)
  }, [noticesData])

  const heroHasReminder = heroItem
    ? Boolean(
        reminders[heroItem.reminderKey] &&
          reminders[heroItem.reminderKey].triggerAt > Date.now()
      )
    : false

  const heroScheduleSection = (
    <View
      className="p-5"
      style={{
        backgroundColor: theme.background.layer2,
        borderRadius: radius.lg,
      }}
    >
      <View className="mb-2 flex-row items-center justify-between">
        <AppText variant="caption12" color={theme.text.alternative} tabular>
          {academicYear}학년도
          {semester ? ` ${formatSemesterLabel(semester)}` : ''} ·{' '}
          {heroItem &&
          heroItem.source === 'school' &&
          heroItem.startKey === heroItem.endKey
            ? '다음 일정'
            : '다음 마감'}
        </AppText>

        <TouchableOpacity
          onPress={() => router.navigate('/(tabs)/schedule')}
          activeOpacity={pressOpacity.icon}
          className="flex-row items-center gap-0.5 py-0.5 pl-2"
        >
          <AppText variant="caption12Bold" color={theme.brand.strong}>
            전체 일정
          </AppText>
          <Ionicons
            name="chevron-forward"
            size={13}
            color={theme.brand.strong}
          />
        </TouchableOpacity>
      </View>

      {isLoading ? (
        <ScheduleHeroSkeleton />
      ) : error && allUpcoming.length === 0 ? (
        <View className="items-start py-4">
          <AppText variant="body14" color={theme.text.alternative}>
            {error}
          </AppText>
          <View className="mt-3 w-28">
            <Button
              title="다시 시도"
              variant="secondary"
              loading={isRefetching}
              onPress={() => void refetch()}
            />
          </View>
        </View>
      ) : heroItem ? (
        <View>
          <View className="flex-row items-baseline justify-between">
            <View className="flex-row items-baseline gap-2.5">
              <AppText
                variant="head32"
                color={getDDayAccentColor(heroItem.status, theme)}
                tabular
              >
                {heroItem.status.badgeText}
              </AppText>
              <AppText variant="caption12" color={theme.text.alternative}>
                {heroItem.source === 'mine' ? '내 마감' : '학교 일정'}
              </AppText>
            </View>

            <TouchableOpacity
              onPress={() => void handleToggleReminder(heroItem)}
              activeOpacity={pressOpacity.icon}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              className="h-9 w-9 items-center justify-center rounded-full"
              style={{
                backgroundColor: heroHasReminder
                  ? theme.brand.weak
                  : 'transparent',
              }}
              accessibilityLabel={
                heroHasReminder ? '리마인더 취소' : '리마인더 등록'
              }
            >
              <Ionicons
                name={
                  heroHasReminder ? 'notifications' : 'notifications-outline'
                }
                size={19}
                color={
                  heroHasReminder ? theme.brand.normal : theme.text.alternative
                }
              />
            </TouchableOpacity>
          </View>

          <TouchableOpacity
            onPress={() => router.navigate('/(tabs)/schedule')}
            activeOpacity={pressOpacity.row}
            className="mt-1"
          >
            <AppText
              variant="head18"
              color={theme.text.strong}
              numberOfLines={2}
            >
              {heroItem.title}
            </AppText>

            <AppText
              variant="body13"
              color={theme.text.alternative}
              className="mt-1.5"
              tabular
            >
              {heroItem.dateRangeText} · 다가오는 일정 {allUpcoming.length}건
              {personalCount > 0 ? ` · 내 마감 ${personalCount}건` : ''}
            </AppText>
          </TouchableOpacity>

          {secondaryItems.length > 0 && (
            <View
              className="mt-4"
              style={{
                borderTopWidth: 1,
                borderTopColor: theme.line.normal,
              }}
            >
              {secondaryItems.map((item, idx) => {
                const activeReminder = reminders[item.reminderKey]
                const hasReminder = Boolean(
                  activeReminder && activeReminder.triggerAt > Date.now()
                )

                return (
                  <View
                    key={item.id}
                    className="flex-row items-center justify-between pt-3"
                    style={{
                      paddingBottom: idx === secondaryItems.length - 1 ? 0 : 12,
                      borderBottomWidth:
                        idx === secondaryItems.length - 1 ? 0 : 1,
                      borderBottomColor: theme.line.normal,
                    }}
                  >
                    <TouchableOpacity
                      onPress={() => router.navigate('/(tabs)/schedule')}
                      activeOpacity={pressOpacity.row}
                      className="flex-1 pr-3"
                    >
                      <AppText
                        variant="body14Bold"
                        color={theme.text.strong}
                        numberOfLines={1}
                      >
                        {item.title}
                      </AppText>
                      <AppText
                        variant="caption12"
                        color={theme.text.alternative}
                        className="mt-0.5"
                        tabular
                      >
                        {item.dateRangeText} ·{' '}
                        {item.source === 'mine' ? '내 마감' : '학교'}
                      </AppText>
                    </TouchableOpacity>

                    <View className="flex-row items-center gap-2.5">
                      <AppText
                        variant="body13Bold"
                        color={getDDayAccentColor(item.status, theme)}
                        tabular
                      >
                        {item.status.badgeText}
                      </AppText>

                      <TouchableOpacity
                        onPress={() => void handleToggleReminder(item)}
                        activeOpacity={pressOpacity.icon}
                        hitSlop={{ top: 8, bottom: 8, left: 6, right: 8 }}
                        accessibilityLabel={
                          hasReminder ? '리마인더 취소' : '리마인더 등록'
                        }
                      >
                        <Ionicons
                          name={
                            hasReminder
                              ? 'notifications'
                              : 'notifications-outline'
                          }
                          size={16}
                          color={
                            hasReminder
                              ? theme.brand.normal
                              : theme.text.disable
                          }
                        />
                      </TouchableOpacity>
                    </View>
                  </View>
                )
              })}
            </View>
          )}
        </View>
      ) : (
        <TouchableOpacity
          onPress={() => router.navigate('/(tabs)/schedule')}
          activeOpacity={pressOpacity.row}
          className="py-4"
        >
          <AppText variant="head24" color={theme.text.strong}>
            예정된 일정 없음
          </AppText>
          <AppText
            variant="body13"
            color={theme.text.alternative}
            className="mt-1"
          >
            일정 탭에서 과제나 장학 마감일을 직접 추가해 보세요
          </AppText>
        </TouchableOpacity>
      )}
    </View>
  )

  const campusShortcutsSection = (
    <View>
      <View className="mb-3.5 flex-row items-baseline justify-between">
        <AppText variant="head18" color={theme.text.strong}>
          캠퍼스 바로가기
        </AppText>
        <AppText variant="caption12" color={theme.text.alternative}>
          교내 서비스
        </AppText>
      </View>

      <View className="flex-row flex-wrap justify-between gap-y-2.5">
        {quickItem.map((item) => (
          <TouchableOpacity
            key={item.id}
            activeOpacity={pressOpacity.card}
            className="w-[31.5%] items-center gap-2 px-2 py-3.5"
            style={{
              backgroundColor: theme.background.layer2,
              borderRadius: radius.md,
            }}
            onPress={() => openUrl(item.link, { title: item.title })}
          >
            <View className="h-11 w-11 items-center justify-center">
              <Image
                source={item.icon}
                style={{ width: 44, height: 44 }}
                resizeMode="contain"
              />
            </View>
            <AppText
              variant="body13"
              color={theme.text.strong}
              className="text-center"
              numberOfLines={1}
            >
              {item.title}
            </AppText>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  )

  const latestNoticesSection =
    latestNotices.length > 0 ? (
      <View>
        <View className="mb-2 flex-row items-baseline justify-between">
          <AppText variant="head18" color={theme.text.strong}>
            방금 올라온 공지
          </AppText>
          <TouchableOpacity
            onPress={() => router.navigate('/(tabs)/notices')}
            activeOpacity={pressOpacity.icon}
            className="flex-row items-center gap-0.5 py-0.5 pl-2"
          >
            <AppText variant="caption12Bold" color={theme.brand.strong}>
              전체 보기
            </AppText>
            <Ionicons
              name="chevron-forward"
              size={13}
              color={theme.brand.strong}
            />
          </TouchableOpacity>
        </View>

        <View>
          {latestNotices.map((notice) => {
            const dateLabel = getRelativeOrFormattedDate(notice.saved_at)
            const deptTone = getDepartmentTone(notice.department, theme)
            const isRead = readHashSet.has(notice.content_hash)
            const isScraped = scrapedHashSet.has(notice.content_hash)
            return (
              <TouchableOpacity
                key={notice.content_hash}
                activeOpacity={pressOpacity.row}
                onPress={() => openNotice(notice, { trackAdOnClose: true })}
                className="py-3.5"
                style={{
                  borderBottomWidth: 1,
                  borderBottomColor: theme.line.neutral,
                }}
              >
                <View className="mb-1.5 flex-row items-center justify-between">
                  <View className="flex-1 flex-row items-center gap-2 pr-2">
                    <View
                      className="max-w-[75%] rounded-full px-2.5 py-0.5"
                      style={{ backgroundColor: deptTone.bg }}
                    >
                      <AppText
                        variant="caption12"
                        color={deptTone.text}
                        numberOfLines={1}
                      >
                        {notice.department || '일반공지'}
                      </AppText>
                    </View>
                    {isRead && (
                      <AppText variant="caption12" color={theme.text.disable}>
                        · 읽음
                      </AppText>
                    )}
                  </View>
                  <View className="flex-row items-center gap-2">
                    {dateLabel ? (
                      <AppText
                        variant="caption12"
                        color={theme.text.disable}
                        tabular
                      >
                        {dateLabel}
                      </AppText>
                    ) : null}
                    {isScraped && (
                      <Ionicons
                        name="bookmark"
                        size={13}
                        color={theme.brand.normal}
                      />
                    )}
                  </View>
                </View>
                <AppText
                  variant={isRead ? 'body15' : 'body15Bold'}
                  color={isRead ? theme.text.alternative : theme.text.strong}
                  numberOfLines={1}
                >
                  {notice.title}
                </AppText>
              </TouchableOpacity>
            )
          })}
        </View>
      </View>
    ) : null

  return (
    <ScrollView
      ref={scrollRef}
      style={{ backgroundColor: theme.background.canvas }}
      contentContainerStyle={{
        paddingTop: 18,
        paddingBottom: LIQUID_TAB_BAR_CLEARANCE + 28,
      }}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={() => void handleRefresh()}
          tintColor={theme.brand.normal}
          colors={[theme.brand.normal]}
        />
      }
      showsVerticalScrollIndicator
      indicatorStyle={theme.isDark ? 'white' : 'black'}
      scrollIndicatorInsets={{ bottom: LIQUID_TAB_BAR_CLEARANCE }}
    >
      {isDualPane ? (
        <View
          style={{
            width: '100%',
            maxWidth: dualMaxWidth,
            alignSelf: 'center',
            paddingHorizontal: horizontalPadding,
            gap: 24,
          }}
        >
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'flex-start',
              gap: 24,
            }}
          >
            <View style={{ flex: 1.05, gap: 24 }}>
              {heroScheduleSection}
              {latestNoticesSection}
            </View>

            <View style={{ flex: 0.95 }}>{campusShortcutsSection}</View>
          </View>

          <CenterAdCard variant="compact" />
        </View>
      ) : (
        <>
          <View className="mb-6 px-5">{heroScheduleSection}</View>
          <View className="px-5">{campusShortcutsSection}</View>
          <View className="mt-6">
            <CenterAdCard variant="compact" />
          </View>
          {latestNoticesSection && (
            <View className="mt-6 px-5">{latestNoticesSection}</View>
          )}
        </>
      )}
    </ScrollView>
  )
}
