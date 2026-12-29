import React from 'react'

import { Ionicons } from '@expo/vector-icons'
import { BottomSheetScrollView } from '@gorhom/bottom-sheet'
import { TouchableOpacity, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import {
  AppText,
  Button,
  Chip,
  SegmentedControl,
} from '@/components/ui/primitives'
import { pressOpacity, useTheme } from '@/theme'

interface ScrapFilterBottomSheetProps {
  departments: string[]
  selectedDepartment: string | null
  sortOrder: 'latest' | 'oldest'
  onSelectDepartment: (department: string | null) => void
  onSelectSort: (sort: 'latest' | 'oldest') => void
  onClose: () => void
}

const SORT_OPTIONS = [
  { value: 'latest' as const, label: '최신순' },
  { value: 'oldest' as const, label: '오래된순' },
]

export function ScrapFilterBottomSheet({
  departments,
  selectedDepartment,
  sortOrder,
  onSelectDepartment,
  onSelectSort,
  onClose,
}: ScrapFilterBottomSheetProps) {
  const { theme } = useTheme()
  const insets = useSafeAreaInsets()

  const handleReset = () => {
    onSelectDepartment(null)
    onSelectSort('latest')
  }

  return (
    <View
      className="flex-1"
      style={{ backgroundColor: theme.background.layer1 }}
    >
      <View
        className="flex-row items-center justify-between px-5 pb-3 pt-1"
        style={{
          borderBottomWidth: 1,
          borderBottomColor: theme.line.normal,
        }}
      >
        <AppText variant="head18" color={theme.text.strong}>
          정렬 · 필터
        </AppText>
        <View className="flex-row items-center gap-2">
          <TouchableOpacity
            onPress={handleReset}
            activeOpacity={pressOpacity.icon}
            className="rounded-lg px-2.5 py-1"
            style={{ backgroundColor: theme.background.layer2 }}
          >
            <AppText variant="caption12SemiBold" color={theme.text.neutral}>
              초기화
            </AppText>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={onClose}
            activeOpacity={pressOpacity.icon}
            className="h-8 w-8 items-center justify-center rounded-full"
          >
            <Ionicons name="close" size={22} color={theme.text.neutral} />
          </TouchableOpacity>
        </View>
      </View>

      <BottomSheetScrollView
        contentContainerStyle={{ padding: 20, gap: 22, paddingBottom: 28 }}
      >
        {/* 정렬 */}
        <View>
          <AppText
            variant="body14Bold"
            color={theme.text.strong}
            className="mb-2.5"
          >
            정렬 기준
          </AppText>
          <SegmentedControl
            options={SORT_OPTIONS}
            value={sortOrder}
            onChange={onSelectSort}
          />
        </View>

        {/* 학과/부서 필터 */}
        <View>
          <AppText
            variant="body14Bold"
            color={theme.text.strong}
            className="mb-2.5"
          >
            게시판 필터
          </AppText>
          <View className="flex-row flex-wrap gap-2">
            <Chip
              label="전체"
              tier="control"
              active={selectedDepartment === null}
              onPress={() => onSelectDepartment(null)}
            />
            {departments.map((dept) => (
              <Chip
                key={dept}
                label={dept}
                tier="control"
                active={selectedDepartment === dept}
                onPress={() => onSelectDepartment(dept)}
              />
            ))}
          </View>
        </View>
      </BottomSheetScrollView>

      <View
        className="px-5 pt-3"
        style={{
          paddingBottom: Math.max(insets.bottom, 16),
          borderTopWidth: 1,
          borderTopColor: theme.line.normal,
        }}
      >
        <Button title="적용하기" onPress={onClose} />
      </View>
    </View>
  )
}
