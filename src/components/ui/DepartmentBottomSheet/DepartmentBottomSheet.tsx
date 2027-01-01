import React, { useEffect, useMemo, useState } from 'react'

import { Ionicons } from '@expo/vector-icons'
import { BottomSheetScrollView } from '@gorhom/bottom-sheet'
import * as Haptics from 'expo-haptics'
import { ScrollView, TouchableOpacity, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { AppText, Button, Chip } from '@/components/ui/primitives'
import { DEPARTMENTS_BY_COLLEGE } from '@/constants/colleges'
import { pressOpacity, radius, useTheme } from '@/theme'

interface DepartmentBottomSheetProps {
  initialDepartments: string[]
  onSave: (departments: string[]) => void
  onClose: () => void
}

export function DepartmentBottomSheet({
  initialDepartments,
  onSave,
  onClose,
}: DepartmentBottomSheetProps) {
  const { theme } = useTheme()
  const insets = useSafeAreaInsets()

  const colleges = useMemo(() => Object.entries(DEPARTMENTS_BY_COLLEGE), [])
  const [selectedCollegeKey, setSelectedCollegeKey] = useState<string>(
    colleges[0]?.[0] ?? 'humanities'
  )
  const [selectedDept, setSelectedDept] = useState<string | null>(
    initialDepartments[0] ?? null
  )

  useEffect(() => {
    const initial = initialDepartments[0] ?? null
    setSelectedDept(initial)
    if (initial) {
      const found = colleges.find(([, col]) =>
        col.departments.some((d) => d.name === initial)
      )
      if (found) setSelectedCollegeKey(found[0])
    }
  }, [initialDepartments, colleges])

  const currentCollege = useMemo(() => {
    return colleges.find(([k]) => k === selectedCollegeKey)?.[1]
  }, [colleges, selectedCollegeKey])

  const handleSelectDept = (name: string) => {
    Haptics.selectionAsync().catch(() => {})
    setSelectedDept((prev) => (prev === name ? null : name))
  }

  const handleSave = () => {
    onSave(selectedDept ? [selectedDept] : [])
    onClose()
  }

  return (
    <View
      className="flex-1"
      style={{ backgroundColor: theme.background.layer1 }}
    >
      {/* 헤더 */}
      <View
        className="flex-row items-center justify-between px-5 pb-3 pt-1"
        style={{
          borderBottomWidth: 1,
          borderBottomColor: theme.line.normal,
        }}
      >
        <View>
          <AppText variant="head18" color={theme.text.strong}>
            내 학과 선택
          </AppText>
          <AppText
            variant="caption12"
            color={theme.text.alternative}
            className="mt-0.5"
          >
            선택한 학과의 공지가 올라오면 푸시 알림을 받아요
          </AppText>
        </View>
        <TouchableOpacity
          onPress={onClose}
          activeOpacity={pressOpacity.icon}
          className="h-9 w-9 items-center justify-center rounded-full"
        >
          <Ionicons name="close" size={22} color={theme.text.neutral} />
        </TouchableOpacity>
      </View>

      {/* 단과대학 가로 필터 칩 */}
      <View
        className="py-3"
        style={{
          borderBottomWidth: 1,
          borderBottomColor: theme.line.neutral,
        }}
      >
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ paddingHorizontal: 16, gap: 8 }}
        >
          {colleges.map(([key, college]) => (
            <Chip
              key={key}
              label={college.title}
              tier="filter"
              active={selectedCollegeKey === key}
              onPress={() => setSelectedCollegeKey(key)}
            />
          ))}
        </ScrollView>
      </View>

      {/* 학과 목록 */}
      <BottomSheetScrollView
        contentContainerStyle={{ padding: 16, gap: 8, paddingBottom: 24 }}
      >
        {currentCollege?.departments.map((dept) => {
          const isSelected = selectedDept === dept.name
          return (
            <TouchableOpacity
              key={dept.id}
              activeOpacity={pressOpacity.row}
              onPress={() => handleSelectDept(dept.name)}
              className="flex-row items-center justify-between px-4 py-3.5"
              style={{
                backgroundColor: isSelected
                  ? theme.brand.bg
                  : theme.background.layer2,
                borderRadius: radius.sm,
                borderWidth: 1,
                borderColor: isSelected
                  ? theme.brand.normal
                  : theme.line.normal,
              }}
            >
              <AppText
                variant={isSelected ? 'body15Bold' : 'body15Medium'}
                color={isSelected ? theme.brand.strong : theme.text.strong}
              >
                {dept.name}
              </AppText>
              <Ionicons
                name={isSelected ? 'checkmark-circle' : 'ellipse-outline'}
                size={20}
                color={isSelected ? theme.brand.normal : theme.text.disable}
              />
            </TouchableOpacity>
          )
        })}
      </BottomSheetScrollView>

      {/* 하단 저장 CTA */}
      <View
        className="px-5 pt-3"
        style={{
          paddingBottom: Math.max(insets.bottom, 16),
          borderTopWidth: 1,
          borderTopColor: theme.line.normal,
        }}
      >
        <Button
          title={selectedDept ? `'${selectedDept}' 저장하기` : '선택 해제 저장'}
          onPress={handleSave}
        />
      </View>
    </View>
  )
}
