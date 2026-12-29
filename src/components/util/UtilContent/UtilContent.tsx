import React, { useCallback, useMemo, useState } from 'react'

import { Ionicons, MaterialIcons } from '@expo/vector-icons'
import * as Haptics from 'expo-haptics'
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  TouchableOpacity,
  View,
} from 'react-native'

import { CenterAdCard } from '@/components/notice/CenterAdCard/CenterAdCard'
import { AppText, Button, Card, Chip } from '@/components/ui/primitives'
import { quickItem } from '@/constants/utilContent'
import {
  useAcademicSchedule,
  type AcademicScheduleItem,
} from '@/hooks/useAcademicSchedule'
import { useInAppBrowser } from '@/providers/InAppBrowserProvider'
import { useReminderStore } from '@/store/reminderStore'
import { pressOpacity, radius, useTheme } from '@/theme'
import { calculateDDay, type DDayResult } from '@/utils/dDay'
import {
  buildAcademicReminderDate,
  cancelLocalReminder,
  scheduleLocalReminder,
} from '@/utils/localReminders'
import { showInfoToast, showSuccessToast } from '@/utils/toastUtils'

interface EnrichedSchedule extends AcademicScheduleItem {
  dday: DDayResult
  reminderKey: string
}

export const UtilContent = () => {
  const { theme } = useTheme()
  const { openUrl } = useInAppBrowser()
  const {
    schedules: academicSchedules,
    academicYear,
    semester,
    url: academicScheduleUrl,
    isLoading,
    error,
    refetch,
  } = useAcademicSchedule()

  const reminders = useReminderStore((s) => s.reminders)
  const [selectedMonth, setSelectedMonth] = useState<'upcoming' | number>(
    'upcoming'
  )
  const [expandedAll, setExpandedAll] = useState(false)

  const enrichedSchedules = useMemo<EnrichedSchedule[]>(() => {
    return academicSchedules.map((plan) => ({
      ...plan,
      dday: calculateDDay(plan.date, academicYear),
      reminderKey: `academic:${academicYear}:${plan.id}`,
    }))
  }, [academicSchedules, academicYear])

  const availableMonths = useMemo(() => {
    const months = new Set<number>()
    enrichedSchedules.forEach((s) => {
      if (s.dday.month) months.add(s.dday.month)
    })
    return Array.from(months).sort((a, b) => a - b)
  }, [enrichedSchedules])

  const displayedSchedules = useMemo(() => {
    const filtered =
      selectedMonth === 'upcoming'
        ? enrichedSchedules.filter((s) => s.dday.isUpcoming)
        : enrichedSchedules.filter((s) => s.dday.month === selectedMonth)

    if (selectedMonth === 'upcoming' && !expandedAll) {
      return filtered.slice(0, 5)
    }
    return filtered
  }, [enrichedSchedules, selectedMonth, expandedAll])

  const upcomingCount = useMemo(
    () => enrichedSchedules.filter((s) => s.dday.isUpcoming).length,
    [enrichedSchedules]
  )

  const handleToggleReminder = useCallback(
    async (plan: EnrichedSchedule) => {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {})
      const existing = reminders[plan.reminderKey]
      if (existing) {
        await cancelLocalReminder(plan.reminderKey)
        showSuccessToast('일정 리마인더를 취소했어요')
        return
      }

      if (!plan.dday.targetDate || !plan.dday.isUpcoming) {
        showInfoToast('이미 지난 일정이에요')
        return
      }

      const triggerDate = buildAcademicReminderDate(plan.dday.targetDate)
      if (!triggerDate) {
        showInfoToast('알림을 예약할 수 없는 일정이에요')
        return
      }

      const scheduled = await scheduleLocalReminder({
        key: plan.reminderKey,
        title: '동리미 학사일정 리마인더',
        body: `${plan.title} (${plan.date})`,
        triggerDate,
        type: 'academic',
        link: academicScheduleUrl,
      })

      if (scheduled) {
        Haptics.notificationAsync(
          Haptics.NotificationFeedbackType.Success
        ).catch(() => {})
        const month = triggerDate.getMonth() + 1
        const day = triggerDate.getDate()
        showSuccessToast(
          '학사일정 리마인더를 등록했어요',
          `${month}월 ${day}일 오전에 알려드릴게요`
        )
      } else {
        Alert.alert(
          '알림 권한 필요',
          '기기 설정에서 알림 권한을 허용하면 D-day 리마인더를 받을 수 있어요.'
        )
      }
    },
    [reminders, academicScheduleUrl]
  )

  const getToneColors = (tone: DDayResult['tone']) => {
    if (tone === 'urgent') return theme.status.urgent
    if (tone === 'caution') return theme.status.caution
    if (tone === 'info') return theme.status.info
    if (tone === 'eligible') return theme.status.eligible
    return { bg: theme.background.layer3, text: theme.text.alternative }
  }

  return (
    <ScrollView
      style={{ backgroundColor: theme.background.canvas }}
      contentContainerStyle={{ paddingBottom: 32 }}
      showsVerticalScrollIndicator={false}
    >
      {/* 상단 어댑티브 배너 */}
      <CenterAdCard variant="compact" />

      <View className="gap-4 px-4 pt-3.5">
        {/* 앱 내 월별 학사일정 + D-Day 리마인더 카드 */}
        <Card>
          <View className="mb-3 flex-row items-center justify-between">
            <View>
              <AppText variant="head18" color={theme.text.strong}>
                주요 학사일정
              </AppText>
              <AppText
                variant="caption12"
                color={theme.text.alternative}
                className="mt-0.5"
                tabular
              >
                {academicYear}학년도{semester ? ` ${semester}` : ''} · 종
                아이콘으로 D-day 알림 등록
              </AppText>
            </View>
            <View
              className="h-9 w-9 items-center justify-center rounded-xl"
              style={{ backgroundColor: theme.brand.weak }}
            >
              <Ionicons
                name="calendar-outline"
                size={19}
                color={theme.brand.strong}
              />
            </View>
          </View>

          {/* 월별 필터 칩 */}
          {availableMonths.length > 0 && (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              className="mb-3.5"
              contentContainerStyle={{ gap: 6 }}
            >
              <Chip
                label={`다가오는 일정 (${upcomingCount})`}
                tier="filter"
                tabular
                active={selectedMonth === 'upcoming'}
                onPress={() => setSelectedMonth('upcoming')}
              />
              {availableMonths.map((month) => (
                <Chip
                  key={month}
                  label={`${month}월`}
                  tier="filter"
                  tabular
                  active={selectedMonth === month}
                  onPress={() => setSelectedMonth(month)}
                />
              ))}
            </ScrollView>
          )}

          {/* 일정 리스트 */}
          {isLoading ? (
            <View className="items-center py-8">
              <ActivityIndicator size="small" color={theme.brand.normal} />
              <AppText
                variant="caption12"
                color={theme.text.alternative}
                className="mt-2"
              >
                학사일정을 불러오는 중이에요...
              </AppText>
            </View>
          ) : error ? (
            <View
              className="items-center rounded-xl px-4 py-6"
              style={{ backgroundColor: theme.background.layer2 }}
            >
              <AppText variant="body14" color={theme.text.alternative}>
                {error}
              </AppText>
              <View className="mt-3 w-36">
                <Button
                  title="다시 시도"
                  variant="secondary"
                  onPress={() => void refetch()}
                />
              </View>
            </View>
          ) : displayedSchedules.length > 0 ? (
            <View className="gap-2">
              {displayedSchedules.map((plan) => {
                const badgeColors = getToneColors(plan.dday.tone)
                const hasReminder = Boolean(reminders[plan.reminderKey])
                return (
                  <View
                    key={`${plan.id}-${plan.date}`}
                    className="flex-row items-center justify-between px-3.5 py-3"
                    style={{
                      backgroundColor: theme.background.layer2,
                      borderRadius: radius.sm,
                      borderWidth: 1,
                      borderColor: hasReminder
                        ? theme.brand.normal
                        : theme.line.neutral,
                    }}
                  >
                    <View className="flex-1 pr-3">
                      <AppText
                        variant="body14SemiBold"
                        color={
                          plan.dday.isUpcoming
                            ? theme.text.strong
                            : theme.text.alternative
                        }
                        numberOfLines={1}
                      >
                        {plan.title}
                      </AppText>
                      <AppText
                        variant="caption12"
                        color={theme.text.alternative}
                        className="mt-0.5"
                        tabular
                      >
                        {plan.date}
                      </AppText>
                    </View>

                    <View className="flex-row items-center gap-2">
                      <View
                        className="rounded-full px-2.5 py-1"
                        style={{ backgroundColor: badgeColors.bg }}
                      >
                        <AppText
                          variant="caption12Bold"
                          color={badgeColors.text}
                          tabular
                        >
                          {plan.dday.text}
                        </AppText>
                      </View>

                      {plan.dday.isUpcoming && (
                        <TouchableOpacity
                          onPress={() => void handleToggleReminder(plan)}
                          activeOpacity={pressOpacity.icon}
                          hitSlop={{ top: 8, bottom: 8, left: 6, right: 8 }}
                          className="h-8 w-8 items-center justify-center rounded-full"
                          style={{
                            backgroundColor: hasReminder
                              ? theme.brand.weak
                              : theme.background.layer1,
                            borderWidth: 1,
                            borderColor: hasReminder
                              ? theme.brand.normal
                              : theme.line.normal,
                          }}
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
                            size={15}
                            color={
                              hasReminder
                                ? theme.brand.normal
                                : theme.text.alternative
                            }
                          />
                        </TouchableOpacity>
                      )}
                    </View>
                  </View>
                )
              })}

              {selectedMonth === 'upcoming' && upcomingCount > 5 && (
                <TouchableOpacity
                  activeOpacity={pressOpacity.row}
                  onPress={() => setExpandedAll((prev) => !prev)}
                  className="mt-1 items-center py-2"
                >
                  <AppText variant="body13SemiBold" color={theme.brand.strong}>
                    {expandedAll
                      ? '간단히 보기'
                      : `다가오는 일정 ${upcomingCount - 5}개 더 보기`}
                  </AppText>
                </TouchableOpacity>
              )}
            </View>
          ) : (
            <View
              className="items-center rounded-xl px-4 py-6"
              style={{ backgroundColor: theme.background.layer2 }}
            >
              <AppText variant="body14" color={theme.text.alternative}>
                {selectedMonth === 'upcoming'
                  ? '다가오는 학사일정이 없어요'
                  : `${selectedMonth}월에 등록된 일정이 없어요`}
              </AppText>
            </View>
          )}

          <TouchableOpacity
            activeOpacity={pressOpacity.button}
            onPress={() =>
              openUrl(academicScheduleUrl, { title: '동의대 전체 학사일정' })
            }
            className="mt-3.5 flex-row items-center justify-center gap-1.5 py-3"
            style={{
              borderRadius: radius.sm,
              backgroundColor: theme.background.layer2,
              borderWidth: 1,
              borderColor: theme.line.normal,
            }}
          >
            <AppText variant="body14SemiBold" color={theme.text.strong}>
              학교 홈페이지 전체 학사일정 보기
            </AppText>
            <Ionicons
              name="open-outline"
              size={15}
              color={theme.text.alternative}
            />
          </TouchableOpacity>
        </Card>

        {/* 빠른 바로가기 */}
        <Card>
          <View className="mb-3.5 flex-row items-center justify-between">
            <AppText variant="head18" color={theme.text.strong}>
              캠퍼스 바로가기
            </AppText>
            <AppText variant="caption12" color={theme.text.alternative}>
              자주 쓰는 교내 서비스
            </AppText>
          </View>
          <View className="flex-row flex-wrap justify-between gap-y-2.5">
            {quickItem.map((item) => (
              <TouchableOpacity
                key={item.id}
                activeOpacity={pressOpacity.card}
                className="w-[31.5%] items-center gap-2.5 px-2 py-3.5"
                style={{
                  backgroundColor: theme.background.layer2,
                  borderRadius: radius.md,
                  borderWidth: 1,
                  borderColor: theme.line.neutral,
                }}
                onPress={() => openUrl(item.link, { title: item.title })}
              >
                <View
                  className="h-11 w-11 items-center justify-center rounded-full"
                  style={{ backgroundColor: theme.brand.weak }}
                >
                  <MaterialIcons
                    name={item.icon as keyof typeof MaterialIcons.glyphMap}
                    size={22}
                    color={theme.brand.strong}
                  />
                </View>
                <AppText
                  variant="body13Medium"
                  color={theme.text.strong}
                  className="text-center"
                  numberOfLines={1}
                >
                  {item.title}
                </AppText>
              </TouchableOpacity>
            ))}
          </View>
        </Card>
      </View>
    </ScrollView>
  )
}
