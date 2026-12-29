import React, { useCallback, useEffect, useState } from 'react'

import { Ionicons } from '@expo/vector-icons'
import { BottomSheetScrollView } from '@gorhom/bottom-sheet'
import * as Haptics from 'expo-haptics'
import { TouchableOpacity, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { AppText, Button, StateView } from '@/components/ui/primitives'
import { useCategoryStore } from '@/store/categoryStore'
import { pressOpacity, radius, useTheme } from '@/theme'
import type { Subscription } from '@/types/category.type'
import { showSuccessToast } from '@/utils/toastUtils'

interface EditSubscriptionsSheetProps {
  onClose: () => void
}

export function EditSubscriptionsSheet({
  onClose,
}: EditSubscriptionsSheetProps) {
  const { theme } = useTheme()
  const insets = useSafeAreaInsets()
  const subscribedCategories = useCategoryStore((s) => s.subscribedCategories)
  const setSubscribedCategories = useCategoryStore(
    (s) => s.setSubscribedCategories
  )

  const [items, setItems] = useState<Subscription[]>(subscribedCategories)

  useEffect(() => {
    setItems(subscribedCategories)
  }, [subscribedCategories])

  const moveItem = useCallback((index: number, direction: -1 | 1) => {
    const nextIndex = index + direction
    setItems((prev) => {
      if (nextIndex < 0 || nextIndex >= prev.length) return prev
      const copy = [...prev]
      const [target] = copy.splice(index, 1)
      copy.splice(nextIndex, 0, target)
      return copy
    })
    Haptics.selectionAsync().catch(() => {})
  }, [])

  const removeItem = useCallback((id: string) => {
    setItems((prev) => prev.filter((item) => item.id !== id))
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {})
  }, [])

  const handleSave = () => {
    setSubscribedCategories(items)
    showSuccessToast('피드 순서를 저장했어요')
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
            피드 순서 · 편집
          </AppText>
          <AppText
            variant="caption12"
            color={theme.text.alternative}
            className="mt-0.5"
          >
            자주 보는 게시판을 위쪽으로 올려보세요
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

      {/* 목록 */}
      {items.length === 0 ? (
        <StateView
          icon="albums-outline"
          title="구독 중인 게시판이 없어요"
          description="드로어에서 게시판을 추가해 보세요."
        />
      ) : (
        <BottomSheetScrollView
          contentContainerStyle={{ padding: 16, gap: 8, paddingBottom: 24 }}
        >
          {items.map((item, index) => (
            <View
              key={item.id}
              className="flex-row items-center justify-between px-4 py-3"
              style={{
                backgroundColor: theme.background.layer2,
                borderRadius: radius.sm,
                borderWidth: 1,
                borderColor: theme.line.normal,
              }}
            >
              <View className="flex-1 flex-row items-center gap-3 pr-2">
                <View
                  className="h-6 w-6 items-center justify-center rounded-full"
                  style={{ backgroundColor: theme.brand.weak }}
                >
                  <AppText
                    variant="caption12Bold"
                    color={theme.brand.strong}
                    tabular
                  >
                    {index + 1}
                  </AppText>
                </View>
                <AppText
                  variant="body15Medium"
                  color={theme.text.strong}
                  numberOfLines={1}
                  className="flex-1"
                >
                  {item.name}
                </AppText>
              </View>

              <View className="flex-row items-center gap-1">
                <TouchableOpacity
                  onPress={() => moveItem(index, -1)}
                  disabled={index === 0}
                  activeOpacity={pressOpacity.icon}
                  className="h-8 w-8 items-center justify-center rounded-lg"
                  style={{ backgroundColor: theme.background.layer1 }}
                >
                  <Ionicons
                    name="chevron-up"
                    size={18}
                    color={index === 0 ? theme.text.disable : theme.text.strong}
                  />
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() => moveItem(index, 1)}
                  disabled={index === items.length - 1}
                  activeOpacity={pressOpacity.icon}
                  className="h-8 w-8 items-center justify-center rounded-lg"
                  style={{ backgroundColor: theme.background.layer1 }}
                >
                  <Ionicons
                    name="chevron-down"
                    size={18}
                    color={
                      index === items.length - 1
                        ? theme.text.disable
                        : theme.text.strong
                    }
                  />
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() => removeItem(item.id)}
                  activeOpacity={pressOpacity.icon}
                  className="ml-1 h-8 w-8 items-center justify-center rounded-lg"
                  style={{ backgroundColor: theme.status.urgent.bg }}
                >
                  <Ionicons
                    name="trash-outline"
                    size={16}
                    color={theme.status.urgent.text}
                  />
                </TouchableOpacity>
              </View>
            </View>
          ))}
        </BottomSheetScrollView>
      )}

      {/* 하단 저장 CTA */}
      <View
        className="px-5 pt-3"
        style={{
          paddingBottom: Math.max(insets.bottom, 16),
          borderTopWidth: 1,
          borderTopColor: theme.line.normal,
          backgroundColor: theme.background.layer1,
        }}
      >
        <Button title="변경 사항 저장하기" onPress={handleSave} />
      </View>
    </View>
  )
}
