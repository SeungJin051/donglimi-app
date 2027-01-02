import React, { useCallback, useEffect, useMemo, useState } from 'react'

import { Ionicons } from '@expo/vector-icons'
import * as Haptics from 'expo-haptics'
import { useRouter } from 'expo-router'
import { ScrollView, TextInput, TouchableOpacity, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { NotificationSettingHeader } from '@/components/layout/NotificationSettingHeader/NotificationSettingHeader'
import {
  AppText,
  Button,
  Chip,
  SegmentedControl,
  StateView,
} from '@/components/ui/primitives'
import { DEPARTMENT_LIST } from '@/constants/departments'
import { useCategoryFilterStore } from '@/store/categoryFilterStore'
import { useCategoryStore } from '@/store/categoryStore'
import { fontFamily, pressOpacity, radius, useTheme } from '@/theme'
import {
  SUBSCRIPTION_TAB,
  SUBSCRIPTION_TAB_DEPARTMENT,
} from '@/types/category.type'
import { showSuccessToast } from '@/utils/toastUtils'

export default function ManagingNotificationSubscriptions() {
  const { theme } = useTheme()
  const insets = useSafeAreaInsets()
  const router = useRouter()

  const [activeTab, setActiveTab] = useState<string>(SUBSCRIPTION_TAB[0])
  const [departmentTab, setDepartmentTab] = useState<string>(
    SUBSCRIPTION_TAB_DEPARTMENT[0]
  )
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedItems, setSelectedItems] = useState<string[]>([])

  const subscribedCategories = useCategoryStore((s) => s.subscribedCategories)
  const setSubscribedCategories = useCategoryStore(
    (s) => s.setSubscribedCategories
  )

  const initialSubscribedItems = useMemo(
    () => subscribedCategories.map((c) => c.name),
    [subscribedCategories]
  )

  useEffect(() => {
    setSelectedItems(initialSubscribedItems)
  }, [initialSubscribedItems])

  const hasChanges = useMemo(() => {
    if (selectedItems.length !== initialSubscribedItems.length) return true
    return !selectedItems.every((item) => initialSubscribedItems.includes(item))
  }, [selectedItems, initialSubscribedItems])

  const segmentOptions = useMemo(
    () => SUBSCRIPTION_TAB.map((tab) => ({ value: tab, label: tab })),
    []
  )

  // 중복 이름 제거된 목록 필터링
  const visibleDepartments = useMemo(() => {
    const query = searchQuery.trim().toLowerCase()
    const seen = new Set<string>()
    const list: { name: string; category: string }[] = []

    for (const item of DEPARTMENT_LIST) {
      if (query) {
        if (
          !item.name.toLowerCase().includes(query) &&
          !item.category.toLowerCase().includes(query)
        ) {
          continue
        }
      } else if (activeTab === SUBSCRIPTION_TAB[0]) {
        if (item.category !== '정보광장') continue
      } else {
        if (item.category !== departmentTab) continue
      }

      if (seen.has(item.name)) continue
      seen.add(item.name)
      list.push(item)
    }

    return list
  }, [activeTab, departmentTab, searchQuery])

  const handleToggle = useCallback((name: string) => {
    Haptics.selectionAsync().catch(() => {})
    setSelectedItems((prev) =>
      prev.includes(name) ? prev.filter((x) => x !== name) : [...prev, name]
    )
  }, [])

  const handleSave = useCallback(() => {
    setSubscribedCategories(selectedItems.map((name) => ({ id: name, name })))
    const { selectedCategory, clearCategory } =
      useCategoryFilterStore.getState()
    if (selectedCategory && !selectedItems.includes(selectedCategory)) {
      clearCategory()
    }
    showSuccessToast('공지 피드 설정을 저장했어요')
    router.back()
  }, [selectedItems, setSubscribedCategories, router])

  return (
    <View
      className="flex-1"
      style={{ backgroundColor: theme.background.canvas }}
    >
      <NotificationSettingHeader title="공지 피드 관리" />

      {/* 검색 입력창 */}
      <View
        className="px-4 pb-3 pt-3"
        style={{ backgroundColor: theme.background.layer1 }}
      >
        <View
          className="flex-row items-center px-3.5"
          style={{
            height: 42,
            borderRadius: radius.sm,
            backgroundColor: theme.background.layer3,
            borderWidth: 1,
            borderColor: theme.line.normal,
          }}
        >
          <Ionicons name="search" size={17} color={theme.text.alternative} />
          <TextInput
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholder="학과나 기관명을 빠르게 찾아보세요"
            placeholderTextColor={theme.text.alternative}
            style={{
              flex: 1,
              marginLeft: 8,
              color: theme.text.strong,
              fontFamily: fontFamily.regular,
              fontSize: 14,
            }}
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity
              onPress={() => setSearchQuery('')}
              activeOpacity={pressOpacity.icon}
            >
              <Ionicons
                name="close-circle"
                size={18}
                color={theme.text.alternative}
              />
            </TouchableOpacity>
          )}
        </View>

        {!searchQuery.trim() && (
          <View className="mt-3">
            <SegmentedControl
              options={segmentOptions}
              value={activeTab}
              onChange={setActiveTab}
            />
          </View>
        )}
      </View>

      {/* 단과대학 가로 필터 */}
      {!searchQuery.trim() && activeTab === SUBSCRIPTION_TAB[1] && (
        <View
          className="py-2.5"
          style={{
            backgroundColor: theme.background.layer1,
            borderBottomWidth: 1,
            borderBottomColor: theme.line.normal,
          }}
        >
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ paddingHorizontal: 16, gap: 8 }}
          >
            {SUBSCRIPTION_TAB_DEPARTMENT.map((col) => (
              <Chip
                key={col}
                label={col}
                tier="filter"
                active={departmentTab === col}
                onPress={() => setDepartmentTab(col)}
              />
            ))}
          </ScrollView>
        </View>
      )}

      {/* 스크롤 가능한 학과/게시판 칩 영역 (24개 학과도 잘리지 않도록 flex-1 ScrollView 적용) */}
      <ScrollView
        className="flex-1"
        contentContainerStyle={{
          padding: 16,
          paddingBottom: 24,
          flexGrow: 1,
        }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator
        indicatorStyle={theme.isDark ? 'white' : 'black'}
      >
        <View className="mb-3 flex-row items-center justify-between px-1">
          <AppText variant="body13Medium" color={theme.text.alternative}>
            {searchQuery.trim()
              ? `검색 결과 ${visibleDepartments.length}개`
              : activeTab === SUBSCRIPTION_TAB[0]
                ? '학교 주요 게시판'
                : departmentTab}
          </AppText>
          <AppText variant="body13SemiBold" color={theme.brand.strong} tabular>
            {selectedItems.length}개 선택됨
          </AppText>
        </View>

        {visibleDepartments.length === 0 ? (
          <StateView
            icon="search-outline"
            title="일치하는 게시판이 없어요"
            description="다른 학과명이나 기관명으로 다시 검색해 보세요."
            actionLabel="검색어 지우기"
            onAction={() => setSearchQuery('')}
          />
        ) : (
          <View className="flex-row flex-wrap gap-2">
            {visibleDepartments.map((item) => {
              const isSelected = selectedItems.includes(item.name)
              return (
                <Chip
                  key={item.name}
                  label={item.name}
                  tier="control"
                  active={isSelected}
                  leftIcon={isSelected ? 'checkmark' : undefined}
                  onPress={() => handleToggle(item.name)}
                />
              )
            })}
          </View>
        )}
      </ScrollView>

      {/* 하단 저장 CTA */}
      <View
        className="px-4 pt-3"
        style={{
          paddingBottom: Math.max(insets.bottom, 16),
          backgroundColor: theme.background.layer1,
          borderTopWidth: 1,
          borderTopColor: theme.line.normal,
        }}
      >
        <Button
          title={
            hasChanges
              ? `공지 피드 ${selectedItems.length}개 저장하기`
              : '변경된 항목이 없어요'
          }
          disabled={!hasChanges}
          onPress={handleSave}
        />
      </View>
    </View>
  )
}
