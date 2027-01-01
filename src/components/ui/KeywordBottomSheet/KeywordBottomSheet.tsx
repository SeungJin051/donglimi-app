import React, { useEffect, useState } from 'react'

import { Ionicons } from '@expo/vector-icons'
import { BottomSheetScrollView } from '@gorhom/bottom-sheet'
import * as Haptics from 'expo-haptics'
import { TouchableOpacity, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { AppText, Button } from '@/components/ui/primitives'
import {
  NOTIFICATION_KEYWORDS,
  type SelectedKeywords,
} from '@/constants/keyword'
import { pressOpacity, radius, useTheme } from '@/theme'

interface KeywordBottomSheetProps {
  initialKeywords: SelectedKeywords
  onSave: (keywords: SelectedKeywords) => void
  onClose: () => void
}

export function KeywordBottomSheet({
  initialKeywords,
  onSave,
  onClose,
}: KeywordBottomSheetProps) {
  const { theme } = useTheme()
  const insets = useSafeAreaInsets()
  const [selected, setSelected] = useState<SelectedKeywords>(initialKeywords)

  useEffect(() => {
    setSelected(initialKeywords)
  }, [initialKeywords])

  const keywordEntries = Object.entries(NOTIFICATION_KEYWORDS) as [
    keyof typeof NOTIFICATION_KEYWORDS,
    (typeof NOTIFICATION_KEYWORDS)[keyof typeof NOTIFICATION_KEYWORDS],
  ][]

  const toggle = (key: keyof typeof NOTIFICATION_KEYWORDS) => {
    Haptics.selectionAsync().catch(() => {})
    setSelected((prev) => ({
      ...prev,
      [key]: !prev[key],
    }))
  }

  const handleSave = () => {
    onSave(selected)
    onClose()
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
        <View>
          <AppText variant="head18" color={theme.text.strong}>
            맞춤 키워드 알림
          </AppText>
          <AppText
            variant="caption12"
            color={theme.text.alternative}
            className="mt-0.5"
          >
            선택한 주제의 공지가 올라오면 푸시로 알려드려요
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

      <BottomSheetScrollView
        contentContainerStyle={{ padding: 16, gap: 10, paddingBottom: 24 }}
      >
        {keywordEntries.map(([key, info]) => {
          const isSelected = Boolean(selected[key])
          return (
            <TouchableOpacity
              key={key}
              activeOpacity={pressOpacity.row}
              onPress={() => toggle(key)}
              className="flex-row items-center justify-between px-4 py-3.5"
              style={{
                backgroundColor: isSelected
                  ? theme.brand.bg
                  : theme.background.layer2,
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
                  color={isSelected ? theme.brand.strong : theme.text.strong}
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
                name={isSelected ? 'checkmark-circle' : 'ellipse-outline'}
                size={22}
                color={isSelected ? theme.brand.normal : theme.text.disable}
              />
            </TouchableOpacity>
          )
        })}
      </BottomSheetScrollView>

      <View
        className="px-5 pt-3"
        style={{
          paddingBottom: Math.max(insets.bottom, 16),
          borderTopWidth: 1,
          borderTopColor: theme.line.normal,
        }}
      >
        <Button title="키워드 저장하기" onPress={handleSave} />
      </View>
    </View>
  )
}
