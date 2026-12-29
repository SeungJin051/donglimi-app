import React, { useCallback, useMemo, useRef, useState } from 'react'

import { Ionicons } from '@expo/vector-icons'
import { BottomSheetModal } from '@gorhom/bottom-sheet'
import { TextInput, TouchableOpacity, View } from 'react-native'

import { CenterAdCard } from '@/components/notice/CenterAdCard/CenterAdCard'
import { ScrapList } from '@/components/scrap/ScrapList/ScrapList'
import { BottomSheetBackdropComponent } from '@/components/ui/BottomSheetBackdropComponent/BottomSheetBackdropComponent'
import { AppText, Chip } from '@/components/ui/primitives'
import { ScrapFilterBottomSheet } from '@/components/ui/ScrapFilterBottomSheet/ScrapFilterBottomSheet'
import { useFilteredAndSortedScraps } from '@/hooks/useFilteredAndSortedScraps'
import { useScrapStore } from '@/store/scrapStore'
import { fontFamily, pressOpacity, radius, useTheme } from '@/theme'

export function ScrapContent() {
  const { theme } = useTheme()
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
      {/* 상단 배너 */}
      {scraps.length > 0 && <CenterAdCard variant="compact" />}

      {/* 스크랩 검색 + 정렬/필터 바 */}
      {scraps.length > 0 && (
        <View className="px-4 pb-2.5 pt-3">
          <View
            className="flex-row items-center px-3.5"
            style={{
              height: 42,
              borderRadius: radius.sm,
              backgroundColor: theme.background.layer1,
              borderWidth: 1,
              borderColor: theme.line.normal,
            }}
          >
            <Ionicons name="search" size={17} color={theme.text.alternative} />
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

          <View className="mt-2.5 flex-row items-center justify-between">
            <View className="flex-row items-center gap-1.5">
              <Chip
                label={sortPreference === 'latest' ? '최신순' : '오래된순'}
                tier="filter"
                leftIcon="swap-vertical"
                active={Boolean(selectedDepartment)}
                onPress={() => filterSheetRef.current?.present()}
              />
              {selectedDepartment && (
                <Chip
                  label={selectedDepartment}
                  tier="filter"
                  active
                  onRemove={() => setSelectedDepartment(null)}
                />
              )}
            </View>

            <AppText variant="caption12" color={theme.text.alternative} tabular>
              {filteredScraps.length}건
            </AppText>
          </View>
        </View>
      )}

      <ScrapList
        scraps={filteredScraps}
        hasActiveFilter={hasActiveFilter}
        onResetFilter={handleResetFilter}
      />

      {/* 정렬/필터 바텀시트 (index=0 수정) */}
      <BottomSheetModal
        ref={filterSheetRef}
        index={0}
        snapPoints={snapPoints}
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
