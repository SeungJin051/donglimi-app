import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'

import { Ionicons } from '@expo/vector-icons'
import { BottomSheetModal } from '@gorhom/bottom-sheet'
import { ScrollView, TextInput, TouchableOpacity, View } from 'react-native'

import { ScrapList } from '@/components/scrap/ScrapList/ScrapList'
import { BottomSheetBackdropComponent } from '@/components/ui/BottomSheetBackdropComponent/BottomSheetBackdropComponent'
import { AppText, Chip } from '@/components/ui/primitives'
import { ScrapFilterBottomSheet } from '@/components/ui/ScrapFilterBottomSheet/ScrapFilterBottomSheet'
import { useFilteredAndSortedScraps } from '@/hooks/useFilteredAndSortedScraps'
import { useResponsiveLayout } from '@/hooks/useResponsiveLayout'
import { useScrapStore } from '@/store/scrapStore'
import { fontFamily, pressOpacity, radius, useTheme } from '@/theme'
import { getDepartmentTone } from '@/utils/departmentStyles'

export function ScrapContent() {
  const { theme } = useTheme()
  const { readingMaxWidth, isTabletOrFoldable } = useResponsiveLayout()
  const scraps = useScrapStore((s) => s.scraps)
  const sortPreference = useScrapStore((s) => s.sortPreference)
  const setSortPreference = useScrapStore((s) => s.setSortPreference)

  const [selectedDepartment, setSelectedDepartment] = useState<string | null>(
    null
  )
  const [searchQuery, setSearchQuery] = useState('')

  const filterSheetRef = useRef<BottomSheetModal>(null)
  const snapPoints = useMemo(() => ['65%'], [])

  const departments = useMemo(() => {
    const set = new Set<string>()
    scraps.forEach((s) => {
      if (s.notice.department) set.add(s.notice.department)
    })
    return Array.from(set).sort()
  }, [scraps])

  // 선택된 학과 필터의 마지막 스크랩이 삭제되면 자동으로 전체 보기로 복귀
  useEffect(() => {
    if (selectedDepartment && !departments.includes(selectedDepartment)) {
      setSelectedDepartment(null)
    }
  }, [selectedDepartment, departments])

  const filteredScraps = useFilteredAndSortedScraps(
    scraps,
    selectedDepartment,
    sortPreference,
    searchQuery
  )

  const hasActiveFilter = Boolean(selectedDepartment || searchQuery.trim())

  const handleResetFilter = useCallback(() => {
    setSelectedDepartment(null)
    setSearchQuery('')
  }, [])

  return (
    <View
      className="flex-1"
      style={{ backgroundColor: theme.background.canvas }}
    >
      <View
        className="flex-1"
        style={
          isTabletOrFoldable
            ? { width: '100%', maxWidth: readingMaxWidth, alignSelf: 'center' }
            : undefined
        }
      >
        {/* 스크랩 검색 + 학과 컬러 칩 + 정렬 바 */}
        {scraps.length > 0 && (
          <View
            className="pb-3 pt-3"
            style={{
              borderBottomWidth: 1,
              borderBottomColor: theme.line.neutral,
            }}
          >
            <View className="px-5">
              <View
                className="flex-row items-center px-3.5"
                style={{
                  height: 42,
                  borderRadius: radius.sm,
                  backgroundColor: theme.background.layer2,
                }}
              >
                <Ionicons
                  name="search"
                  size={17}
                  color={theme.text.alternative}
                />
                <TextInput
                  value={searchQuery}
                  onChangeText={setSearchQuery}
                  placeholder="스크랩한 공지 제목·학과 검색"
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
            </View>

            {/* 저장된 학과 빠른 컬러 필터 칩 */}
            {departments.length > 1 && (
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={{
                  paddingHorizontal: 20,
                  paddingTop: 10,
                  gap: 8,
                }}
              >
                <Chip
                  label="전체"
                  tier="filter"
                  active={!selectedDepartment}
                  onPress={() => setSelectedDepartment(null)}
                />
                {departments.map((dept) => {
                  const deptTone = getDepartmentTone(dept, theme)
                  const isActive = selectedDepartment === dept
                  return (
                    <Chip
                      key={dept}
                      label={dept}
                      tier="filter"
                      active={isActive}
                      dotColor={deptTone.text}
                      bgColor={isActive ? deptTone.bg : theme.background.layer2}
                      textColor={isActive ? deptTone.text : theme.text.normal}
                      borderColor={isActive ? deptTone.text : theme.line.normal}
                      onPress={() =>
                        setSelectedDepartment((prev) =>
                          prev === dept ? null : dept
                        )
                      }
                    />
                  )
                })}
              </ScrollView>
            )}

            <View className="mt-2.5 flex-row items-center justify-between px-5">
              <TouchableOpacity
                onPress={() => filterSheetRef.current?.present()}
                activeOpacity={pressOpacity.icon}
                className="flex-row items-center gap-1 py-0.5"
              >
                <Ionicons
                  name="swap-vertical"
                  size={14}
                  color={theme.text.alternative}
                />
                <AppText variant="caption12Bold" color={theme.text.neutral}>
                  {sortPreference === 'latest' ? '최신순' : '오래된순'}
                </AppText>
              </TouchableOpacity>

              <AppText
                variant="caption12"
                color={theme.text.alternative}
                tabular
              >
                총 {filteredScraps.length}건
              </AppText>
            </View>
          </View>
        )}

        <ScrapList
          scraps={filteredScraps}
          hasActiveFilter={hasActiveFilter}
          onResetFilter={handleResetFilter}
        />
      </View>

      {/* 정렬/필터 바텀시트 */}
      <BottomSheetModal
        ref={filterSheetRef}
        index={0}
        snapPoints={snapPoints}
        enableDynamicSizing={false}
        backdropComponent={BottomSheetBackdropComponent}
        enablePanDownToClose
        backgroundStyle={{ backgroundColor: theme.background.layer1 }}
        handleIndicatorStyle={{ backgroundColor: theme.line.strong }}
      >
        <ScrapFilterBottomSheet
          departments={departments}
          selectedDepartment={selectedDepartment}
          sortOrder={sortPreference}
          onSelectDepartment={setSelectedDepartment}
          onSelectSort={setSortPreference}
          onClose={() => filterSheetRef.current?.dismiss()}
        />
      </BottomSheetModal>
    </View>
  )
}
