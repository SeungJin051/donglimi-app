import React, { useEffect, useMemo, useRef, useState } from 'react'

import { Ionicons } from '@expo/vector-icons'
import AsyncStorage from '@react-native-async-storage/async-storage'
import * as Device from 'expo-device'
import * as Haptics from 'expo-haptics'
import * as Notifications from 'expo-notifications'
import { useRouter } from 'expo-router'
import { doc, serverTimestamp, setDoc } from 'firebase/firestore'
import { Image, ScrollView, Switch, TouchableOpacity, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import donglimiLogo from '@/assets/images/donglimi-logo.png'
import { AppText, Button, Card, StateView } from '@/components/ui/primitives'
import { markWhatsNewSeen } from '@/components/update/WhatsNewModal'
import { requireDb } from '@/config/firebaseConfig'
import { DEPARTMENTS_BY_COLLEGE } from '@/constants/colleges'
import { NOTIFICATION_KEYWORDS } from '@/constants/keyword'
import { setJustCompletedOnboarding } from '@/hooks/useOnboarding'
import { usePushNotifications } from '@/hooks/usePushNotifications'
import { useResponsiveLayout } from '@/hooks/useResponsiveLayout'
import { useNotificationStore } from '@/store/notificationStore'
import { pressOpacity, radius, useTheme } from '@/theme'
import { devWarn } from '@/utils/security'

const ONBOARDING_KEY = 'hasSeenOnboarding'
const TOTAL_PAGES = 5

export default function OnboardingScreen() {
  const { theme } = useTheme()
  const insets = useSafeAreaInsets()
  const router = useRouter()
  const { isTabletOrFoldable } = useResponsiveLayout()

  const [currentPage, setCurrentPage] = useState(0)
  const [isCompleting, setIsCompleting] = useState(false)
  const hasAutoPromptedPushRef = useRef(false)

  const selectedCollege = useNotificationStore((s) => s.selectedCollege)
  const selectedDepartment = useNotificationStore((s) => s.selectedDepartment)
  const selectedKeywords = useNotificationStore((s) => s.selectedKeywords)
  const notificationEnabled = useNotificationStore((s) => s.notificationEnabled)
  const setSelectedCollege = useNotificationStore((s) => s.setSelectedCollege)
  const setSelectedDepartment = useNotificationStore(
    (s) => s.setSelectedDepartment
  )
  const toggleKeyword = useNotificationStore((s) => s.toggleKeyword)
  const setNotificationEnabled = useNotificationStore(
    (s) => s.setNotificationEnabled
  )

  const { getPushToken, requestPushPermission, handleToggleNotification } =
    usePushNotifications()

  const collegeEntries = useMemo(
    () => Object.entries(DEPARTMENTS_BY_COLLEGE),
    []
  )
  const keywordEntries = useMemo(
    () =>
      Object.entries(NOTIFICATION_KEYWORDS) as [
        keyof typeof NOTIFICATION_KEYWORDS,
        (typeof NOTIFICATION_KEYWORDS)[keyof typeof NOTIFICATION_KEYWORDS],
      ][],
    []
  )

  const currentCollegeDepartments = useMemo(() => {
    if (!selectedCollege) return []
    const found = collegeEntries.find(
      ([key, col]) => key === selectedCollege || col.title === selectedCollege
    )
    return found?.[1].departments ?? []
  }, [selectedCollege, collegeEntries])

  // 마지막 페이지 최초 진입 시 실기기 + 미결정 상태일 때만 1회 권한 요청 (시뮬레이터·재진입 Alert 남발 방지)
  useEffect(() => {
    if (currentPage !== 4 || hasAutoPromptedPushRef.current) return
    hasAutoPromptedPushRef.current = true
    if (!Device.isDevice) return

    let mounted = true
    Notifications.getPermissionsAsync()
      .then((perm) => {
        if (!mounted) return
        if (perm.status === 'granted') {
          setNotificationEnabled(true)
          return
        }
        if (perm.canAskAgain) {
          requestPushPermission().then((granted) => {
            if (mounted) setNotificationEnabled(granted)
          })
        }
      })
      .catch(() => {})

    return () => {
      mounted = false
    }
  }, [currentPage, requestPushPermission, setNotificationEnabled])

  const handleComplete = async () => {
    if (isCompleting) return
    setIsCompleting(true)

    try {
      if (notificationEnabled) {
        const pushToken = await getPushToken()
        if (pushToken) {
          const firestoreDb = requireDb()
          const keywordTopics = selectedKeywords
            .filter((key): key is keyof typeof NOTIFICATION_KEYWORDS =>
              Object.prototype.hasOwnProperty.call(NOTIFICATION_KEYWORDS, key)
            )
            .map((key) => NOTIFICATION_KEYWORDS[key].title)

          const merged = Array.from(
            new Set([
              ...(selectedDepartment ? [selectedDepartment] : []),
              ...keywordTopics,
            ])
          )

          await setDoc(
            doc(firestoreDb, 'device_tokens', pushToken),
            {
              token: pushToken,
              subscribed_topics: merged,
              user_department: selectedDepartment || null,
              notification_enabled: true,
              created_at: serverTimestamp(),
              updated_at: serverTimestamp(),
            },
            { merge: true }
          )
        }
      }
    } catch (error) {
      devWarn('[Onboarding] token registration failed:', error)
    } finally {
      try {
        await AsyncStorage.setItem(ONBOARDING_KEY, 'true')
        await markWhatsNewSeen()
      } catch {
        // ignore
      }
      setJustCompletedOnboarding()
      setIsCompleting(false)
      router.replace('/(tabs)')
    }
  }

  const canGoNext =
    currentPage === 0 ||
    (currentPage === 1 && Boolean(selectedCollege)) ||
    (currentPage === 2 && Boolean(selectedDepartment)) ||
    currentPage === 3 ||
    currentPage === 4

  return (
    <View
      className="flex-1"
      style={{
        backgroundColor: theme.background.canvas,
        paddingTop: insets.top + 8,
      }}
    >
      <View
        className="flex-1"
        style={
          isTabletOrFoldable
            ? { width: '100%', maxWidth: 560, alignSelf: 'center' }
            : undefined
        }
      >
        {/* 상단 프로그레스 & 뒤로/건너뛰기 */}
        <View className="px-5 pb-3">
          <View className="mb-3 flex-row items-center justify-between">
            {currentPage > 0 ? (
              <TouchableOpacity
                onPress={() => setCurrentPage((p) => Math.max(0, p - 1))}
                activeOpacity={pressOpacity.icon}
                className="h-9 w-9 items-center justify-center rounded-xl"
                style={{ backgroundColor: theme.background.layer1 }}
              >
                <Ionicons
                  name="chevron-back"
                  size={22}
                  color={theme.text.strong}
                />
              </TouchableOpacity>
            ) : (
              <View className="h-9 w-9" />
            )}

            <AppText
              variant="caption12SemiBold"
              color={theme.text.alternative}
              tabular
            >
              {currentPage + 1} / {TOTAL_PAGES}
            </AppText>

            {currentPage < 4 ? (
              <TouchableOpacity
                onPress={() => setCurrentPage(4)}
                activeOpacity={pressOpacity.icon}
                className="px-2 py-1"
              >
                <AppText
                  variant="body13SemiBold"
                  color={theme.text.alternative}
                >
                  건너뛰기
                </AppText>
              </TouchableOpacity>
            ) : (
              <TouchableOpacity
                onPress={() => void handleComplete()}
                disabled={isCompleting}
                activeOpacity={pressOpacity.icon}
                className="px-2 py-1"
              >
                <AppText
                  variant="body13SemiBold"
                  color={theme.text.alternative}
                >
                  바로 시작
                </AppText>
              </TouchableOpacity>
            )}
          </View>

          <View
            className="h-1.5 w-full overflow-hidden rounded-full"
            style={{ backgroundColor: theme.line.normal }}
          >
            <View
              className="h-full rounded-full"
              style={{
                width: `${((currentPage + 1) / TOTAL_PAGES) * 100}%`,
                backgroundColor: theme.brand.normal,
              }}
            />
          </View>
        </View>

        {/* 단계별 본문 */}
        <ScrollView
          className="flex-1"
          contentContainerStyle={{
            padding: 20,
            paddingBottom: 32,
            flexGrow: 1,
          }}
          showsVerticalScrollIndicator
          indicatorStyle={theme.isDark ? 'white' : 'black'}
        >
          {currentPage === 0 && (
            <View className="flex-1 justify-center py-8">
              <Image
                source={donglimiLogo}
                className="mb-6"
                style={{
                  width: 68,
                  height: 68,
                  borderRadius: 18,
                }}
                resizeMode="cover"
              />
              <AppText variant="head24" color={theme.text.strong}>
                동의대 공지사항,{'\n'}이제 놓치지 마세요
              </AppText>
              <AppText
                variant="body15"
                color={theme.text.alternative}
                className="mt-3"
              >
                내 학과와 관심 키워드를 골라두면{'\n'}새 공지가 올라올 때 바로
                알려드려요.
              </AppText>

              <View className="mt-8 gap-3">
                {[
                  {
                    icon: 'notifications-outline' as const,
                    title: '학과·키워드 맞춤 푸시',
                    desc: '장학, 수강신청, 내 학과 공지를 실시간으로 받아요',
                  },
                  {
                    icon: 'calendar-outline' as const,
                    title: '학사일정 D-day 리마인더',
                    desc: '다가오는 주요 일정을 미리 알림으로 챙길 수 있어요',
                  },
                  {
                    icon: 'bookmark-outline' as const,
                    title: '빠른 검색과 스크랩 정리',
                    desc: '필요한 공지를 저장하고 언제든 다시 찾아보세요',
                  },
                ].map((feat) => (
                  <Card
                    key={feat.title}
                    className="flex-row items-center gap-3.5"
                  >
                    <View
                      className="h-11 w-11 items-center justify-center rounded-xl"
                      style={{ backgroundColor: theme.brand.weak }}
                    >
                      <Ionicons
                        name={feat.icon}
                        size={22}
                        color={theme.brand.strong}
                      />
                    </View>
                    <View className="flex-1">
                      <AppText variant="body15Bold" color={theme.text.strong}>
                        {feat.title}
                      </AppText>
                      <AppText
                        variant="caption12"
                        color={theme.text.alternative}
                        className="mt-0.5"
                      >
                        {feat.desc}
                      </AppText>
                    </View>
                  </Card>
                ))}
              </View>
            </View>
          )}

          {currentPage === 1 && (
            <View>
              <AppText variant="head24" color={theme.text.strong}>
                소속 단과대학을{'\n'}선택해 주세요
              </AppText>
              <AppText
                variant="body14"
                color={theme.text.alternative}
                className="mb-5 mt-2"
              >
                나중에 설정에서 언제든지 바꿀 수 있어요.
              </AppText>
              <View className="gap-2.5">
                {collegeEntries.map(([key, college]) => {
                  const isSelected =
                    selectedCollege === key || selectedCollege === college.title
                  return (
                    <TouchableOpacity
                      key={key}
                      activeOpacity={pressOpacity.row}
                      onPress={() => {
                        Haptics.selectionAsync().catch(() => {})
                        setSelectedCollege(key)
                      }}
                      className="flex-row items-center justify-between px-4 py-4"
                      style={{
                        backgroundColor: isSelected
                          ? theme.brand.bg
                          : theme.background.layer1,
                        borderRadius: radius.md,
                        borderWidth: 1,
                        borderColor: isSelected
                          ? theme.brand.normal
                          : theme.line.normal,
                      }}
                    >
                      <AppText
                        variant={isSelected ? 'body15Bold' : 'body15Medium'}
                        color={
                          isSelected ? theme.brand.strong : theme.text.strong
                        }
                      >
                        {college.title}
                      </AppText>
                      <Ionicons
                        name={
                          isSelected ? 'checkmark-circle' : 'ellipse-outline'
                        }
                        size={22}
                        color={
                          isSelected ? theme.brand.normal : theme.text.disable
                        }
                      />
                    </TouchableOpacity>
                  )
                })}
              </View>
            </View>
          )}

          {currentPage === 2 && (
            <View className="flex-1">
              <AppText variant="head24" color={theme.text.strong}>
                어느 학과에{'\n'}소속되어 있나요?
              </AppText>
              <AppText
                variant="body14"
                color={theme.text.alternative}
                className="mb-5 mt-2"
              >
                내 학과 공지가 올라오면 가장 먼저 알려드려요.
              </AppText>
              {currentCollegeDepartments.length === 0 ? (
                <StateView
                  icon="school-outline"
                  tone="brand"
                  title="먼저 단과대학을 선택해 주세요"
                  description="소속 단과대학을 고르면 해당 학과 목록이 표시돼요."
                  actionLabel="단과대학 선택하기"
                  onAction={() => setCurrentPage(1)}
                />
              ) : (
                <View className="gap-2.5">
                  {currentCollegeDepartments.map((dept) => {
                    const isSelected = selectedDepartment === dept.name
                    return (
                      <TouchableOpacity
                        key={dept.id}
                        activeOpacity={pressOpacity.row}
                        onPress={() => {
                          Haptics.selectionAsync().catch(() => {})
                          setSelectedDepartment(dept.name)
                        }}
                        className="flex-row items-center justify-between px-4 py-4"
                        style={{
                          backgroundColor: isSelected
                            ? theme.brand.bg
                            : theme.background.layer1,
                          borderRadius: radius.md,
                          borderWidth: 1,
                          borderColor: isSelected
                            ? theme.brand.normal
                            : theme.line.normal,
                        }}
                      >
                        <AppText
                          variant={isSelected ? 'body15Bold' : 'body15Medium'}
                          color={
                            isSelected ? theme.brand.strong : theme.text.strong
                          }
                        >
                          {dept.name}
                        </AppText>
                        <Ionicons
                          name={
                            isSelected ? 'checkmark-circle' : 'ellipse-outline'
                          }
                          size={22}
                          color={
                            isSelected ? theme.brand.normal : theme.text.disable
                          }
                        />
                      </TouchableOpacity>
                    )
                  })}
                </View>
              )}
            </View>
          )}

          {currentPage === 3 && (
            <View>
              <AppText variant="head24" color={theme.text.strong}>
                관심 키워드를{'\n'}골라보세요
              </AppText>
              <AppText
                variant="body14"
                color={theme.text.alternative}
                className="mb-5 mt-2"
              >
                여러 개를 선택할 수 있고, 선택하지 않고 넘어가도 괜찮아요.
              </AppText>
              <View className="gap-2.5">
                {keywordEntries.map(([key, info]) => {
                  const isSelected = selectedKeywords.includes(key)
                  return (
                    <TouchableOpacity
                      key={key}
                      activeOpacity={pressOpacity.row}
                      onPress={() => {
                        Haptics.selectionAsync().catch(() => {})
                        toggleKeyword(key)
                      }}
                      className="flex-row items-center justify-between px-4 py-4"
                      style={{
                        backgroundColor: isSelected
                          ? theme.brand.bg
                          : theme.background.layer1,
                        borderRadius: radius.md,
                        borderWidth: 1,
                        borderColor: isSelected
                          ? theme.brand.normal
                          : theme.line.normal,
                      }}
                    >
                      <View className="flex-1 pr-3">
                        <AppText
                          variant="body15Bold"
                          color={
                            isSelected ? theme.brand.strong : theme.text.strong
                          }
                        >
                          {info.title}
                        </AppText>
                        {'description' in info && info.description ? (
                          <AppText
                            variant="caption12"
                            color={theme.text.alternative}
                            className="mt-0.5"
                          >
                            {info.description}
                          </AppText>
                        ) : null}
                      </View>
                      <Ionicons
                        name={
                          isSelected ? 'checkmark-circle' : 'ellipse-outline'
                        }
                        size={22}
                        color={
                          isSelected ? theme.brand.normal : theme.text.disable
                        }
                      />
                    </TouchableOpacity>
                  )
                })}
              </View>
            </View>
          )}

          {currentPage === 4 && (
            <View className="flex-1 justify-center py-6">
              <AppText variant="head24" color={theme.text.strong}>
                거의 다 됐어요!{'\n'}알림은 선택 사항이에요
              </AppText>
              <AppText
                variant="body14"
                color={theme.text.alternative}
                className="mb-6 mt-2"
              >
                알림을 켜지 않아도 바로 시작할 수 있고, 설정에서 언제든 바꿀 수
                있어요.
              </AppText>

              <Card className="mb-4">
                <View className="flex-row items-center justify-between">
                  <View className="flex-1 pr-3">
                    <AppText variant="body16Bold" color={theme.text.strong}>
                      푸시 알림 허용 (선택)
                    </AppText>
                    <AppText
                      variant="caption12"
                      color={theme.text.alternative}
                      className="mt-0.5"
                    >
                      설정 탭에서 언제든 켜거나 끌 수 있어요
                    </AppText>
                  </View>
                  <Switch
                    value={notificationEnabled}
                    onValueChange={(val) =>
                      void handleToggleNotification(val, setNotificationEnabled)
                    }
                    trackColor={{
                      false: theme.line.strong,
                      true: theme.brand.normal,
                    }}
                    thumbColor={theme.brand.onBrand}
                  />
                </View>
              </Card>

              <Card layer="layer2">
                <AppText
                  variant="caption12Bold"
                  color={theme.text.alternative}
                  className="mb-2.5"
                >
                  선택한 구독 요약
                </AppText>
                <View className="gap-2">
                  <View className="flex-row justify-between">
                    <AppText variant="body14" color={theme.text.alternative}>
                      내 학과
                    </AppText>
                    <AppText variant="body14SemiBold" color={theme.text.strong}>
                      {selectedDepartment ?? '미선택'}
                    </AppText>
                  </View>
                  <View className="flex-row justify-between">
                    <AppText variant="body14" color={theme.text.alternative}>
                      맞춤 키워드
                    </AppText>
                    <AppText
                      variant="body14SemiBold"
                      color={theme.brand.strong}
                      tabular
                    >
                      {selectedKeywords.length > 0
                        ? `${selectedKeywords.length}개 선택`
                        : '미선택'}
                    </AppText>
                  </View>
                </View>
              </Card>
            </View>
          )}
        </ScrollView>

        {/* 하단 54px 고정 CTA */}
        <View
          className="px-5 pt-3"
          style={{
            paddingBottom: Math.max(insets.bottom, 16),
            backgroundColor: theme.background.layer1,
            borderTopWidth: 1,
            borderTopColor: theme.line.normal,
          }}
        >
          <Button
            title={
              currentPage === 0
                ? '동리미 시작하기'
                : currentPage === 4
                  ? notificationEnabled
                    ? '완료하고 홈으로 가기'
                    : '알림 없이 시작하기'
                  : '다음'
            }
            disabled={!canGoNext}
            loading={isCompleting}
            onPress={() => {
              if (currentPage < 4) {
                setCurrentPage((p) => p + 1)
              } else {
                void handleComplete()
              }
            }}
          />
        </View>
      </View>
    </View>
  )
}
