import React, { useCallback, useMemo, useRef } from 'react'

import { Ionicons } from '@expo/vector-icons'
import { BottomSheetModal } from '@gorhom/bottom-sheet'
import { ScrollView, Switch, TouchableOpacity, View } from 'react-native'

import { NotificationSettingHeader } from '@/components/layout/NotificationSettingHeader/NotificationSettingHeader'
import { BottomSheetBackdropComponent } from '@/components/ui/BottomSheetBackdropComponent/BottomSheetBackdropComponent'
import { DepartmentBottomSheet } from '@/components/ui/DepartmentBottomSheet/DepartmentBottomSheet'
import { KeywordBottomSheet } from '@/components/ui/KeywordBottomSheet/KeywordBottomSheet'
import { AppText, Card } from '@/components/ui/primitives'
import { TagList } from '@/components/ui/TagList/TagList'
import { NOTIFICATION_KEYWORDS } from '@/constants/keyword'
import { useNetworkGuard } from '@/hooks/useNetworkGuard'
import { useNotificationSettings } from '@/hooks/useNotificationSettings'
import { useResponsiveLayout } from '@/hooks/useResponsiveLayout'
import { pressOpacity, radius, useTheme } from '@/theme'
import { showInfoToast } from '@/utils/toastUtils'

export default function NotificationSettingScreen() {
  const { theme } = useTheme()
  const { ensureOnline } = useNetworkGuard()
  const { isTabletOrFoldable, readingMaxWidth } = useResponsiveLayout()

  const {
    selectedKeywords,
    selectedKeywordsArray,
    selectedDepartments,
    notificationEnabled,
    handleNotificationToggle,
    handleKeywordUpdate,
    handleDepartmentUpdate,
    handleKeywordRemove,
    handleDepartmentRemove,
  } = useNotificationSettings()

  const keywordSheetRef = useRef<BottomSheetModal>(null)
  const departmentSheetRef = useRef<BottomSheetModal>(null)
  const snapPoints = useMemo(() => ['86%'], [])

  const keywordTags = useMemo(
    () =>
      selectedKeywordsArray
        .filter((key): key is keyof typeof NOTIFICATION_KEYWORDS =>
          Object.prototype.hasOwnProperty.call(NOTIFICATION_KEYWORDS, key)
        )
        .map((key) => ({
          id: key,
          label: NOTIFICATION_KEYWORDS[key].title,
        })),
    [selectedKeywordsArray]
  )

  const departmentTags = useMemo(
    () => selectedDepartments.map((name) => ({ id: name, label: name })),
    [selectedDepartments]
  )

  const openKeywordSheet = useCallback(() => {
    if (!notificationEnabled) {
      showInfoToast('먼저 푸시 알림 받기를 켜 주세요')
      return
    }
    if (!ensureOnline()) return
    keywordSheetRef.current?.present()
  }, [notificationEnabled, ensureOnline])

  const openDepartmentSheet = useCallback(() => {
    if (!notificationEnabled) {
      showInfoToast('먼저 푸시 알림 받기를 켜 주세요')
      return
    }
    if (!ensureOnline()) return
    departmentSheetRef.current?.present()
  }, [notificationEnabled, ensureOnline])

  const onToggle = useCallback(
    (value: boolean) => {
      if (!ensureOnline()) return
      void handleNotificationToggle(value)
    },
    [ensureOnline, handleNotificationToggle]
  )

  const onKeywordRemove = useCallback(
    (keywordKey: string) => {
      if (!ensureOnline()) return
      handleKeywordRemove(keywordKey)
    },
    [ensureOnline, handleKeywordRemove]
  )

  const onDepartmentRemove = useCallback(
    (departmentName: string) => {
      if (!ensureOnline()) return
      handleDepartmentRemove(departmentName)
    },
    [ensureOnline, handleDepartmentRemove]
  )

  return (
    <View
      className="flex-1"
      style={{ backgroundColor: theme.background.canvas }}
    >
      <NotificationSettingHeader title="알림 구독 설정" />

      <ScrollView
        contentContainerStyle={{
          padding: 16,
          gap: 14,
          paddingBottom: 40,
          width: '100%',
          maxWidth: isTabletOrFoldable ? readingMaxWidth : undefined,
          alignSelf: 'center',
        }}
        showsVerticalScrollIndicator
        indicatorStyle={theme.isDark ? 'white' : 'black'}
      >
        {/* 안내 배너 */}
        <View
          className="flex-row items-start gap-2.5 px-4 py-3"
          style={{
            backgroundColor: theme.brand.bg,
            borderRadius: radius.md,
            borderWidth: 1,
            borderColor: theme.brand.weak,
          }}
        >
          <Ionicons
            name="information-circle"
            size={18}
            color={theme.brand.normal}
            style={{ marginTop: 1 }}
          />
          <AppText
            variant="body13"
            color={theme.brand.strong}
            className="flex-1"
          >
            선택한 학과와 실시간 푸시 키워드에 해당하는 새 학교 공지가 올라오면
            푸시 알림으로 바로 알려드려요.
          </AppText>
        </View>

        {/* 마스터 알림 스위치 */}
        <Card>
          <View className="flex-row items-center justify-between">
            <View className="flex-1 pr-3">
              <AppText variant="body16Bold" color={theme.text.strong}>
                푸시 알림 받기
              </AppText>
              <AppText
                variant="caption12"
                color={theme.text.alternative}
                className="mt-1"
              >
                끄면 등록된 모든 공지 푸시 알림이 중단돼요
              </AppText>
            </View>
            <Switch
              value={notificationEnabled}
              onValueChange={onToggle}
              trackColor={{
                false: theme.line.strong,
                true: theme.brand.normal,
              }}
              thumbColor={theme.brand.onBrand}
            />
          </View>
        </Card>

        {/* 맞춤 키워드 */}
        <Card
          style={{
            opacity: notificationEnabled ? 1 : 0.55,
          }}
        >
          <View className="mb-3 flex-row items-center justify-between">
            <View className="flex-row items-center gap-2">
              <Ionicons
                name="pricetag-outline"
                size={18}
                color={theme.brand.normal}
              />
              <AppText variant="body16Bold" color={theme.text.strong}>
                실시간 푸시 키워드
              </AppText>
            </View>
            <TouchableOpacity
              onPress={openKeywordSheet}
              activeOpacity={pressOpacity.icon}
              className="rounded-lg px-2.5 py-1"
              style={{ backgroundColor: theme.brand.weak }}
            >
              <AppText variant="caption12SemiBold" color={theme.brand.strong}>
                편집
              </AppText>
            </TouchableOpacity>
          </View>
          <TagList
            tags={keywordTags}
            onRemove={notificationEnabled ? onKeywordRemove : undefined}
            emptyText="아직 선택한 키워드가 없어요. 편집 버튼을 눌러 추가해 보세요."
          />
        </Card>

        {/* 내 학과 공지 */}
        <Card
          style={{
            opacity: notificationEnabled ? 1 : 0.55,
          }}
        >
          <View className="mb-3 flex-row items-center justify-between">
            <View className="flex-row items-center gap-2">
              <Ionicons
                name="school-outline"
                size={18}
                color={theme.brand.normal}
              />
              <AppText variant="body16Bold" color={theme.text.strong}>
                내 학과 공지 알림
              </AppText>
            </View>
            <TouchableOpacity
              onPress={openDepartmentSheet}
              activeOpacity={pressOpacity.icon}
              className="rounded-lg px-2.5 py-1"
              style={{ backgroundColor: theme.brand.weak }}
            >
              <AppText variant="caption12SemiBold" color={theme.brand.strong}>
                변경
              </AppText>
            </TouchableOpacity>
          </View>
          <TagList
            tags={departmentTags}
            onRemove={notificationEnabled ? onDepartmentRemove : undefined}
            emptyText="선택된 학과가 없어요. 내 학과를 선택하면 학과 공지를 놓치지 않아요."
          />
        </Card>
      </ScrollView>

      {/* 키워드 시트 */}
      <BottomSheetModal
        ref={keywordSheetRef}
        index={0}
        snapPoints={snapPoints}
        enableDynamicSizing={false}
        backdropComponent={BottomSheetBackdropComponent}
        enablePanDownToClose
        backgroundStyle={{ backgroundColor: theme.background.layer1 }}
        handleIndicatorStyle={{ backgroundColor: theme.line.strong }}
      >
        <KeywordBottomSheet
          initialKeywords={selectedKeywords}
          onSave={handleKeywordUpdate}
          onClose={() => keywordSheetRef.current?.dismiss()}
        />
      </BottomSheetModal>

      {/* 학과 시트 */}
      <BottomSheetModal
        ref={departmentSheetRef}
        index={0}
        snapPoints={snapPoints}
        enableDynamicSizing={false}
        backdropComponent={BottomSheetBackdropComponent}
        enablePanDownToClose
        backgroundStyle={{ backgroundColor: theme.background.layer1 }}
        handleIndicatorStyle={{ backgroundColor: theme.line.strong }}
      >
        <DepartmentBottomSheet
          initialDepartments={selectedDepartments}
          onSave={handleDepartmentUpdate}
          onClose={() => departmentSheetRef.current?.dismiss()}
        />
      </BottomSheetModal>
    </View>
  )
}
