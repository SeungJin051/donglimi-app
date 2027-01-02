import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'

import { Ionicons } from '@expo/vector-icons'
import { BottomSheetModal } from '@gorhom/bottom-sheet'
import { useRouter } from 'expo-router'
import {
  Alert,
  RefreshControl,
  ScrollView,
  TouchableOpacity,
  View,
} from 'react-native'

import { LIQUID_TAB_BAR_CLEARANCE } from '@/components/layout/LiquidTabBar/LiquidTabBar'
import {
  AddScheduleSheet,
  type EditableSchedulePayload,
} from '@/components/schedule/AddScheduleSheet'
import { BottomSheetBackdropComponent } from '@/components/ui/BottomSheetBackdropComponent/BottomSheetBackdropComponent'
import {
  AppText,
  Button,
  SegmentedControl,
  SkeletonCard,
} from '@/components/ui/primitives'
import {
  extractScheduleSearchQuery,
  getDDayAccentColor,
  MIN_CALENDAR_MONTH,
  MIN_CALENDAR_YEAR,
  WEEKDAYS,
} from '@/constants/schedule'
import { useInternetStatus } from '@/hooks/useInternetStatus'
import { useResponsiveLayout } from '@/hooks/useResponsiveLayout'
import { useScheduleReminderToggle } from '@/hooks/useScheduleReminderToggle'
import {
  useUnifiedSchedules,
  type UnifiedScheduleItem,
} from '@/hooks/useUnifiedSchedules'
import { useInAppBrowser } from '@/providers/InAppBrowserProvider'
import { useReminderStore } from '@/store/reminderStore'
import { useScheduleStore } from '@/store/scheduleStore'
import { pressOpacity, radius, useTheme } from '@/theme'
import { formatDotDate, parseDateKey, toDateKey } from '@/utils/dDay'
import { hapticSelection } from '@/utils/haptics'
import {
  buildAcademicReminderDate,
  cancelLocalReminder,
  scheduleLocalReminder,
} from '@/utils/localReminders'
import { registerTabScrollRef } from '@/utils/scrollRefs'
import { showInfoToast, showSuccessToast } from '@/utils/toastUtils'

type ScheduleFilter = 'all' | 'mine' | 'school'

const FILTER_OPTIONS = [
  { value: 'all' as const, label: '전체' },
  { value: 'mine' as const, label: '내 마감' },
  { value: 'school' as const, label: '학교 마감' },
]

function buildMonthGrid(year: number, monthIndex: number): (Date | null)[] {
  const firstDay = new Date(year, monthIndex, 1)
  const startWeekday = firstDay.getDay()
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate()

  const cells: (Date | null)[] = []
  for (let i = 0; i < startWeekday; i += 1) {
    cells.push(null)
  }
  for (let d = 1; d <= daysInMonth; d += 1) {
    const cellDate = new Date(year, monthIndex, d)
    cellDate.setHours(0, 0, 0, 0)
    cells.push(cellDate)
  }
  while (cells.length % 7 !== 0) {
    cells.push(null)
  }
  return cells
}

export function ScheduleContent() {
  const { theme } = useTheme()
  const router = useRouter()
  const { isOnline } = useInternetStatus()
  const { isDualPane, dualMaxWidth, horizontalPadding } = useResponsiveLayout()
  const { openUrl } = useInAppBrowser()
  const scrollRef = useRef<React.ComponentRef<typeof ScrollView>>(null)
  const [refreshing, setRefreshing] = useState(false)

  useEffect(() => {
    registerTabScrollRef('schedule', scrollRef)
    return () => registerTabScrollRef('schedule', null)
  }, [])

  const { allItems, upcomingItems, isLoading, isRefetching, error, refetch } =
    useUnifiedSchedules()

  const handleToggleReminder = useScheduleReminderToggle()
  const addSchedule = useScheduleStore((s) => s.addSchedule)
  const updateSchedule = useScheduleStore((s) => s.updateSchedule)
  const removeSchedule = useScheduleStore((s) => s.removeSchedule)
  const reminders = useReminderStore((s) => s.reminders)

  const today = useMemo(() => {
    const d = new Date()
    d.setHours(0, 0, 0, 0)
    return d
  }, [])
  const todayKey = useMemo(() => toDateKey(today), [today])

  const [filter, setFilter] = useState<ScheduleFilter>('all')
  const [viewYear, setViewYear] = useState(
    Math.max(today.getFullYear(), MIN_CALENDAR_YEAR)
  )
  const [viewMonth, setViewMonth] = useState(
    today.getFullYear() < MIN_CALENDAR_YEAR
      ? MIN_CALENDAR_MONTH
      : today.getMonth()
  )
  const [selectedDateKey, setSelectedDateKey] = useState<string | null>(null)
  const [editingSchedule, setEditingSchedule] =
    useState<EditableSchedulePayload | null>(null)

  const canGoPrevMonth =
    viewYear > MIN_CALENDAR_YEAR ||
    (viewYear === MIN_CALENDAR_YEAR && viewMonth > MIN_CALENDAR_MONTH)

  const addSheetRef = useRef<BottomSheetModal>(null)
  const snapPoints = useMemo(() => ['84%'], [])

  const upcomingSummary = useMemo(() => {
    const schoolCount = upcomingItems.filter(
      (i) => i.source === 'school'
    ).length
    const mineCount = upcomingItems.filter((i) => i.source === 'mine').length
    return {
      next: upcomingItems[0] ?? null,
      schoolCount,
      mineCount,
    }
  }, [upcomingItems])

  const filteredItems = useMemo(() => {
    if (filter === 'all') return allItems
    return allItems.filter((item) => item.source === filter)
  }, [allItems, filter])

  const monthCells = useMemo(
    () => buildMonthGrid(viewYear, viewMonth),
    [viewYear, viewMonth]
  )

  const monthStart = useMemo(
    () => new Date(viewYear, viewMonth, 1),
    [viewYear, viewMonth]
  )
  const monthEnd = useMemo(
    () => new Date(viewYear, viewMonth + 1, 0),
    [viewYear, viewMonth]
  )

  const dotsByDate = useMemo(() => {
    const map = new Map<string, { school: boolean; mine: boolean }>()

    for (const item of filteredItems) {
      if (
        item.endDate.getTime() < monthStart.getTime() ||
        item.startDate.getTime() > monthEnd.getTime()
      ) {
        continue
      }

      const cursorStart = new Date(
        Math.max(item.startDate.getTime(), monthStart.getTime())
      )
      const cursorEnd = new Date(
        Math.min(item.endDate.getTime(), monthEnd.getTime())
      )

      const cur = new Date(cursorStart.getTime())
      while (cur.getTime() <= cursorEnd.getTime()) {
        const key = toDateKey(cur)
        const existing = map.get(key) ?? { school: false, mine: false }
        if (item.source === 'school') existing.school = true
        else existing.mine = true
        map.set(key, existing)
        cur.setDate(cur.getDate() + 1)
      }
    }

    return map
  }, [filteredItems, monthStart, monthEnd])

  const visibleItems = useMemo(() => {
    if (selectedDateKey) {
      return filteredItems.filter(
        (item) =>
          item.startKey <= selectedDateKey && item.endKey >= selectedDateKey
      )
    }
    return filteredItems.filter(
      (item) =>
        item.endDate.getTime() >= monthStart.getTime() &&
        item.startDate.getTime() <= monthEnd.getTime()
    )
  }, [filteredItems, selectedDateKey, monthStart, monthEnd])

  const handlePrevMonth = useCallback(() => {
    if (!canGoPrevMonth) return
    hapticSelection()
    setSelectedDateKey(null)
    if (viewMonth === 0) {
      setViewYear((y) => y - 1)
      setViewMonth(11)
    } else {
      setViewMonth((m) => m - 1)
    }
  }, [canGoPrevMonth, viewMonth])

  const handleNextMonth = useCallback(() => {
    hapticSelection()
    setSelectedDateKey(null)
    if (viewMonth === 11) {
      setViewYear((y) => y + 1)
      setViewMonth(0)
    } else {
      setViewMonth((m) => m + 1)
    }
  }, [viewMonth])

  const handleJumpToday = useCallback(() => {
    hapticSelection()
    if (today.getFullYear() < MIN_CALENDAR_YEAR) {
      setViewYear(MIN_CALENDAR_YEAR)
      setViewMonth(MIN_CALENDAR_MONTH)
      setSelectedDateKey(null)
      return
    }
    setViewYear(today.getFullYear())
    setViewMonth(today.getMonth())
    setSelectedDateKey(todayKey)
  }, [today, todayKey])

  const handleJumpToSchedule = useCallback((item: UnifiedScheduleItem) => {
    hapticSelection()
    const targetYear = Math.max(item.startDate.getFullYear(), MIN_CALENDAR_YEAR)
    const targetMonth =
      item.startDate.getFullYear() < MIN_CALENDAR_YEAR
        ? MIN_CALENDAR_MONTH
        : item.startDate.getMonth()
    setViewYear(targetYear)
    setViewMonth(targetMonth)
    setSelectedDateKey(null)
  }, [])

  const handleSelectDate = useCallback((key: string) => {
    hapticSelection()
    setSelectedDateKey((prev) => (prev === key ? null : key))
  }, [])

  const openCreateSheet = useCallback(() => {
    setEditingSchedule(null)
    addSheetRef.current?.present()
  }, [])

  const openEditSheet = useCallback((item: UnifiedScheduleItem) => {
    if (item.source !== 'mine') return
    hapticSelection()
    setEditingSchedule({
      id: item.id,
      title: item.title,
      startDate: item.startKey,
      endDate: item.endKey,
      memo: item.memo,
    })
    addSheetRef.current?.present()
  }, [])

  const handleRefresh = useCallback(async () => {
    if (!isOnline) {
      showInfoToast('오프라인 상태예요', '인터넷 연결을 확인해 주세요.')
      return
    }
    setRefreshing(true)
    try {
      await refetch()
      showSuccessToast('학사일정을 새로고침했어요')
    } finally {
      setRefreshing(false)
    }
  }, [isOnline, refetch])

  const handleSavePersonalSchedule = useCallback(
    (payload: {
      id?: string
      title: string
      startDate: string
      endDate: string
      memo?: string
    }) => {
      if (payload.id) {
        updateSchedule(payload.id, {
          title: payload.title,
          startDate: payload.startDate,
          endDate: payload.endDate,
          memo: payload.memo,
        })

        // 활성 리마인더가 있는 내 마감 일정의 날짜/제목이 바뀌면 리마인더도 함께 동기화
        const reminderKey = `personal:${payload.id}`
        const existingReminder =
          useReminderStore.getState().reminders[reminderKey]
        if (existingReminder && existingReminder.triggerAt > Date.now()) {
          const parsedEnd = parseDateKey(payload.endDate)
          const nextTrigger = parsedEnd
            ? buildAcademicReminderDate(parsedEnd)
            : null
          if (parsedEnd && nextTrigger) {
            showSuccessToast('내 마감 일정과 리마인더를 수정했어요')
            void scheduleLocalReminder({
              key: reminderKey,
              title: '내일 마감이에요',
              body: `${payload.title} · ${formatDotDate(parsedEnd)} 마감`,
              triggerDate: nextTrigger,
              type: 'academic',
              link: existingReminder.link,
            })
          } else {
            showSuccessToast(
              '내 마감 일정을 수정했어요',
              '기존 리마인더는 알림 시각이 지나 자동 취소되었어요.'
            )
            void cancelLocalReminder(reminderKey)
          }
        } else {
          showSuccessToast('내 마감 일정을 수정했어요')
        }
      } else {
        addSchedule({
          title: payload.title,
          startDate: payload.startDate,
          endDate: payload.endDate,
          memo: payload.memo,
        })
        showSuccessToast('내 마감 일정을 추가했어요')
      }
      const parsed = parseDateKey(payload.startDate)
      if (parsed) {
        setViewYear(Math.max(parsed.getFullYear(), MIN_CALENDAR_YEAR))
        setViewMonth(
          parsed.getFullYear() < MIN_CALENDAR_YEAR
            ? MIN_CALENDAR_MONTH
            : parsed.getMonth()
        )
        setSelectedDateKey(payload.startDate)
      }
      setEditingSchedule(null)
    },
    [addSchedule, updateSchedule]
  )

  const handleDeletePersonal = useCallback(
    (item: UnifiedScheduleItem) => {
      Alert.alert('일정 삭제', `'${item.title}' 일정을 삭제할까요?`, [
        { text: '취소', style: 'cancel' },
        {
          text: '삭제',
          style: 'destructive',
          onPress: async () => {
            await cancelLocalReminder(item.reminderKey)
            removeSchedule(item.id)
            showSuccessToast('일정을 삭제했어요')
          },
        },
      ])
    },
    [removeSchedule]
  )

  const selectedLabel = useMemo(() => {
    if (!selectedDateKey) {
      return `${viewYear}년 ${viewMonth + 1}월`
    }
    const parsed = parseDateKey(selectedDateKey)
    if (!parsed) return '선택한 날짜'
    return `${parsed.getMonth() + 1}월 ${parsed.getDate()}일`
  }, [selectedDateKey, viewYear, viewMonth])

  const calendarSection = (
    <View
      style={
        isDualPane
          ? {
              backgroundColor: theme.background.layer2,
              borderRadius: radius.lg,
              padding: 20,
            }
          : undefined
      }
    >
      <View className="mb-3 flex-row items-center justify-between">
        <View className="flex-row items-center gap-1">
          <AppText variant="head18" color={theme.text.strong} tabular>
            {viewYear}년 {viewMonth + 1}월
          </AppText>
          <TouchableOpacity
            onPress={handlePrevMonth}
            disabled={!canGoPrevMonth}
            activeOpacity={pressOpacity.icon}
            className="ml-1 h-8 w-8 items-center justify-center"
            style={{ opacity: canGoPrevMonth ? 1 : 0.35 }}
            accessibilityLabel="이전 달"
            accessibilityState={{ disabled: !canGoPrevMonth }}
          >
            <Ionicons
              name="chevron-back"
              size={18}
              color={canGoPrevMonth ? theme.text.neutral : theme.text.disable}
            />
          </TouchableOpacity>
          <TouchableOpacity
            onPress={handleNextMonth}
            activeOpacity={pressOpacity.icon}
            className="h-8 w-8 items-center justify-center"
            accessibilityLabel="다음 달"
          >
            <Ionicons
              name="chevron-forward"
              size={18}
              color={theme.text.neutral}
            />
          </TouchableOpacity>
        </View>

        <TouchableOpacity
          onPress={handleJumpToday}
          activeOpacity={pressOpacity.icon}
          className="py-1 pl-2"
        >
          <AppText variant="caption12Bold" color={theme.brand.strong}>
            오늘
          </AppText>
        </TouchableOpacity>
      </View>

      <View className="mb-3 flex-row items-center justify-between">
        <View className="flex-row items-center gap-3.5">
          <View className="flex-row items-center gap-1.5">
            <View
              className="h-1.5 w-1.5 rounded-full"
              style={{ backgroundColor: theme.brand.normal }}
            />
            <AppText variant="caption12" color={theme.text.alternative}>
              학교 마감
            </AppText>
          </View>
          <View className="flex-row items-center gap-1.5">
            <View
              className="h-1.5 w-1.5 rounded-full"
              style={{ backgroundColor: theme.text.strong }}
            />
            <AppText variant="caption12" color={theme.text.alternative}>
              내 마감
            </AppText>
          </View>
        </View>

        {selectedDateKey && (
          <TouchableOpacity
            onPress={() => setSelectedDateKey(null)}
            activeOpacity={pressOpacity.icon}
          >
            <AppText variant="caption12Bold" color={theme.brand.strong}>
              이번 달 전체
            </AppText>
          </TouchableOpacity>
        )}
      </View>

      <View className="mb-1 flex-row">
        {WEEKDAYS.map((day, idx) => (
          <View key={day} className="flex-1 items-center py-1">
            <AppText
              variant="caption12"
              color={
                idx === 0 ? theme.status.urgent.text : theme.text.alternative
              }
            >
              {day}
            </AppText>
          </View>
        ))}
      </View>

      <View className="flex-row flex-wrap">
        {monthCells.map((cell, idx) => {
          if (!cell) {
            return <View key={`empty-${idx}`} className="h-11 w-[14.285%]" />
          }

          const key = toDateKey(cell)
          const isToday = key === todayKey
          const isSelected = key === selectedDateKey
          const dots = dotsByDate.get(key)
          const weekday = cell.getDay()

          const dayColor = isSelected
            ? theme.brand.onBrand
            : weekday === 0
              ? theme.status.urgent.text
              : theme.text.strong

          return (
            <TouchableOpacity
              key={key}
              onPress={() => handleSelectDate(key)}
              activeOpacity={pressOpacity.row}
              className="h-11 w-[14.285%] items-center justify-center"
            >
              <View
                className="h-7 w-7 items-center justify-center rounded-full"
                style={{
                  backgroundColor: isSelected
                    ? theme.brand.normal
                    : 'transparent',
                  borderWidth: isToday && !isSelected ? 1 : 0,
                  borderColor: theme.brand.normal,
                }}
              >
                <AppText
                  variant={isSelected || isToday ? 'body13Bold' : 'body13'}
                  color={dayColor}
                  tabular
                >
                  {cell.getDate()}
                </AppText>
              </View>

              <View className="mt-0.5 h-1.5 flex-row items-center gap-1">
                {dots?.school && (
                  <View
                    className="h-1 w-1 rounded-full"
                    style={{ backgroundColor: theme.brand.normal }}
                  />
                )}
                {dots?.mine && (
                  <View
                    className="h-1 w-1 rounded-full"
                    style={{ backgroundColor: theme.text.strong }}
                  />
                )}
              </View>
            </TouchableOpacity>
          )
        })}
      </View>
    </View>
  )

  const scheduleListSection = (
    <View>
      <View className="mb-1 flex-row items-baseline justify-between">
        <View className="flex-row items-baseline gap-2">
          <AppText variant="head18" color={theme.text.strong}>
            {selectedLabel}
          </AppText>
          <AppText
            variant="caption12Bold"
            color={theme.text.alternative}
            tabular
          >
            {visibleItems.length}건
          </AppText>
        </View>

        <TouchableOpacity
          onPress={openCreateSheet}
          activeOpacity={pressOpacity.icon}
          className="flex-row items-center gap-0.5 py-1 pl-2"
        >
          <Ionicons name="add" size={15} color={theme.brand.strong} />
          <AppText variant="caption12Bold" color={theme.brand.strong}>
            추가
          </AppText>
        </TouchableOpacity>
      </View>

      {isLoading && filter !== 'mine' ? (
        <View className="mt-1">
          <SkeletonCard />
          <SkeletonCard />
        </View>
      ) : error && filter === 'school' ? (
        <View className="items-center py-8">
          <AppText variant="body14" color={theme.text.alternative}>
            {error}
          </AppText>
          <View className="mt-3 w-36">
            <Button
              title="다시 시도"
              variant="secondary"
              loading={isRefetching}
              onPress={() => void refetch()}
            />
          </View>
        </View>
      ) : visibleItems.length === 0 ? (
        <View
          className="mt-2 flex-row items-center justify-between px-4 py-4"
          style={{
            backgroundColor: theme.background.layer2,
            borderRadius: radius.md,
          }}
        >
          <View className="flex-1 pr-3">
            <AppText variant="body14Bold" color={theme.text.strong}>
              등록된 일정이 없어요
            </AppText>
            <AppText
              variant="caption12"
              color={theme.text.alternative}
              className="mt-0.5"
            >
              {filter === 'mine'
                ? '과제나 장학 마감일을 직접 추가해 보세요'
                : selectedDateKey
                  ? '선택한 날짜에 해당하는 일정이 없어요'
                  : '이 달에 등록된 일정이 없어요'}
            </AppText>
          </View>

          {filter !== 'mine' &&
          !selectedDateKey &&
          upcomingSummary.next &&
          (upcomingSummary.next.startDate.getFullYear() !== viewYear ||
            upcomingSummary.next.startDate.getMonth() !== viewMonth) ? (
            <TouchableOpacity
              onPress={() => handleJumpToSchedule(upcomingSummary.next!)}
              activeOpacity={pressOpacity.button}
              className="flex-row items-center gap-0.5 rounded-full px-3 py-2"
              style={{ backgroundColor: theme.brand.weak }}
            >
              <AppText variant="caption12Bold" color={theme.brand.strong}>
                {upcomingSummary.next.startDate.getMonth() + 1}월 보기
              </AppText>
              <Ionicons
                name="chevron-forward"
                size={12}
                color={theme.brand.strong}
              />
            </TouchableOpacity>
          ) : (
            <TouchableOpacity
              onPress={() => {
                if (filter === 'school' && selectedDateKey) {
                  setSelectedDateKey(null)
                } else {
                  openCreateSheet()
                }
              }}
              activeOpacity={pressOpacity.button}
              className="rounded-full px-3 py-2"
              style={{ backgroundColor: theme.brand.weak }}
            >
              <AppText variant="caption12Bold" color={theme.brand.strong}>
                {filter === 'school' && selectedDateKey
                  ? '전체 보기'
                  : '+ 내 마감'}
              </AppText>
            </TouchableOpacity>
          )}
        </View>
      ) : (
        <View>
          {visibleItems.map((item) => {
            const activeReminder = reminders[item.reminderKey]
            const hasReminder = Boolean(
              activeReminder && activeReminder.triggerAt > Date.now()
            )
            const isMultiDay = item.startKey !== item.endKey

            return (
              <View
                key={item.id}
                className="py-4"
                style={{
                  borderBottomWidth: 1,
                  borderBottomColor: theme.line.neutral,
                }}
              >
                <View className="mb-1 flex-row items-center justify-between">
                  <View className="flex-row items-center gap-2">
                    <AppText
                      variant="caption12Bold"
                      color={getDDayAccentColor(item.status, theme)}
                      tabular
                    >
                      {item.status.badgeText}
                    </AppText>
                    <AppText variant="caption12" color={theme.text.disable}>
                      ·
                    </AppText>
                    <AppText variant="caption12" color={theme.text.alternative}>
                      {item.source === 'mine' ? '내 마감' : '학교 마감'}
                    </AppText>
                  </View>

                  <View className="flex-row items-center gap-3">
                    {!item.status.isPast && (
                      <TouchableOpacity
                        onPress={() => void handleToggleReminder(item)}
                        activeOpacity={pressOpacity.icon}
                        hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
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
                          size={17}
                          color={
                            hasReminder
                              ? theme.brand.normal
                              : theme.text.disable
                          }
                        />
                      </TouchableOpacity>
                    )}

                    {item.source === 'mine' && (
                      <>
                        <TouchableOpacity
                          onPress={() => openEditSheet(item)}
                          activeOpacity={pressOpacity.icon}
                          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                          accessibilityLabel="일정 수정"
                        >
                          <Ionicons
                            name="create-outline"
                            size={17}
                            color={theme.text.alternative}
                          />
                        </TouchableOpacity>
                        <TouchableOpacity
                          onPress={() => handleDeletePersonal(item)}
                          activeOpacity={pressOpacity.icon}
                          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                          accessibilityLabel="일정 삭제"
                        >
                          <Ionicons
                            name="trash-outline"
                            size={17}
                            color={theme.text.disable}
                          />
                        </TouchableOpacity>
                      </>
                    )}
                  </View>
                </View>

                <AppText
                  variant="body15Bold"
                  color={
                    item.status.isPast
                      ? theme.text.alternative
                      : theme.text.strong
                  }
                  numberOfLines={2}
                >
                  {item.title}
                </AppText>

                <View className="mt-1.5 flex-row items-center gap-1.5">
                  <AppText
                    variant="caption12"
                    color={theme.text.alternative}
                    tabular
                  >
                    시작 {formatDotDate(item.startDate)}
                  </AppText>
                  <AppText variant="caption12" color={theme.text.disable}>
                    →
                  </AppText>
                  <AppText
                    variant="caption12Bold"
                    color={
                      item.status.isPast
                        ? theme.text.alternative
                        : theme.text.strong
                    }
                    tabular
                  >
                    마감 {formatDotDate(item.endDate)}
                    {!isMultiDay ? ' (당일)' : ''}
                  </AppText>
                </View>

                {item.memo ? (
                  <AppText
                    variant="body13"
                    color={theme.text.alternative}
                    className="mt-1.5"
                  >
                    {item.memo}
                  </AppText>
                ) : null}

                {item.source === 'mine' && item.link ? (
                  <TouchableOpacity
                    onPress={() => openUrl(item.link!, { title: item.title })}
                    activeOpacity={pressOpacity.icon}
                    className="mt-2 flex-row items-center gap-1 self-start"
                  >
                    <AppText variant="caption12Bold" color={theme.brand.strong}>
                      연결된 공지 원문 보기
                    </AppText>
                    <Ionicons
                      name="chevron-forward"
                      size={12}
                      color={theme.brand.strong}
                    />
                  </TouchableOpacity>
                ) : item.source === 'school' ? (
                  <TouchableOpacity
                    onPress={() =>
                      router.push({
                        pathname: '/homepage-search',
                        params: {
                          q: extractScheduleSearchQuery(item.title),
                        },
                      })
                    }
                    activeOpacity={pressOpacity.icon}
                    className="mt-2 flex-row items-center gap-1 self-start"
                  >
                    <AppText variant="caption12Bold" color={theme.brand.strong}>
                      관련 공지 검색
                    </AppText>
                    <Ionicons
                      name="chevron-forward"
                      size={12}
                      color={theme.brand.strong}
                    />
                  </TouchableOpacity>
                ) : null}
              </View>
            )
          })}
        </View>
      )}
    </View>
  )

  return (
    <View
      className="flex-1"
      style={{ backgroundColor: theme.background.canvas }}
    >
      <ScrollView
        ref={scrollRef}
        contentContainerStyle={{
          paddingTop: 14,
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
        <View
          style={{
            width: '100%',
            maxWidth: dualMaxWidth,
            alignSelf: 'center',
            paddingHorizontal: horizontalPadding,
          }}
        >
          <View className="mb-4 flex-row gap-2.5">
            <TouchableOpacity
              activeOpacity={upcomingSummary.next ? pressOpacity.card : 1}
              disabled={!upcomingSummary.next}
              onPress={() => {
                if (upcomingSummary.next) {
                  handleJumpToSchedule(upcomingSummary.next)
                }
              }}
              className="justify-between p-4"
              style={{
                flex: 1.45,
                backgroundColor: theme.background.layer2,
                borderRadius: radius.md,
              }}
            >
              <View className="flex-row items-center justify-between">
                <AppText variant="caption12" color={theme.text.alternative}>
                  {upcomingSummary.next &&
                  upcomingSummary.next.source === 'school' &&
                  upcomingSummary.next.startKey === upcomingSummary.next.endKey
                    ? '다음 일정'
                    : '다음 마감'}
                </AppText>
                {upcomingSummary.next && (
                  <Ionicons
                    name="chevron-forward"
                    size={13}
                    color={theme.text.disable}
                  />
                )}
              </View>
              {upcomingSummary.next ? (
                <View className="mt-1.5">
                  <AppText
                    variant="head24"
                    color={getDDayAccentColor(
                      upcomingSummary.next.status,
                      theme
                    )}
                    tabular
                  >
                    {upcomingSummary.next.status.badgeText}
                  </AppText>
                  <AppText
                    variant="body13"
                    color={theme.text.strong}
                    numberOfLines={1}
                    className="mt-0.5"
                  >
                    {upcomingSummary.next.title}
                  </AppText>
                </View>
              ) : (
                <AppText
                  variant="body14Bold"
                  color={theme.text.alternative}
                  className="mt-2"
                >
                  예정된 일정 없음
                </AppText>
              )}
            </TouchableOpacity>

            <View
              className="justify-between p-4"
              style={{
                flex: 1,
                backgroundColor: theme.background.layer2,
                borderRadius: radius.md,
              }}
            >
              <View>
                <AppText variant="caption12" color={theme.text.alternative}>
                  남은 일정
                </AppText>
                <AppText
                  variant="body14Bold"
                  color={theme.text.strong}
                  className="mt-1"
                  tabular
                >
                  학교 {upcomingSummary.schoolCount} · 내{' '}
                  {upcomingSummary.mineCount}
                </AppText>
              </View>

              <TouchableOpacity
                onPress={openCreateSheet}
                activeOpacity={pressOpacity.button}
                className="mt-2.5 flex-row items-center gap-1 self-start"
              >
                <Ionicons
                  name="add-circle"
                  size={16}
                  color={theme.brand.normal}
                />
                <AppText variant="caption12Bold" color={theme.brand.strong}>
                  내 마감 추가
                </AppText>
              </TouchableOpacity>
            </View>
          </View>

          <View className="mb-5">
            <SegmentedControl
              options={FILTER_OPTIONS}
              value={filter}
              onChange={setFilter}
            />
          </View>

          {isDualPane ? (
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'flex-start',
                gap: 28,
              }}
            >
              <View style={{ flex: 1.05 }}>{calendarSection}</View>
              <View style={{ flex: 1 }}>{scheduleListSection}</View>
            </View>
          ) : (
            <>
              {calendarSection}
              <View
                className="my-5"
                style={{ height: 1, backgroundColor: theme.line.neutral }}
              />
              {scheduleListSection}
            </>
          )}
        </View>
      </ScrollView>

      <BottomSheetModal
        ref={addSheetRef}
        index={0}
        snapPoints={snapPoints}
        enableDynamicSizing={false}
        backdropComponent={BottomSheetBackdropComponent}
        enablePanDownToClose
        keyboardBehavior="interactive"
        keyboardBlurBehavior="restore"
        onDismiss={() => setEditingSchedule(null)}
        backgroundStyle={{ backgroundColor: theme.background.layer1 }}
        handleIndicatorStyle={{ backgroundColor: theme.line.strong }}
      >
        <AddScheduleSheet
          initialDateKey={selectedDateKey}
          editingItem={editingSchedule}
          onSubmit={handleSavePersonalSchedule}
          onClose={() => addSheetRef.current?.dismiss()}
        />
      </BottomSheetModal>
    </View>
  )
}
