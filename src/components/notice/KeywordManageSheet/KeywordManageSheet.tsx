import React, { useState } from 'react'

import { Ionicons } from '@expo/vector-icons'
import {
  BottomSheetScrollView,
  BottomSheetTextInput,
} from '@gorhom/bottom-sheet'
import * as Haptics from 'expo-haptics'
import { TouchableOpacity, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { AppText, Button, Chip } from '@/components/ui/primitives'
import { SUGGESTED_KEYWORDS, useKeywordStore } from '@/store/keywordStore'
import { fontFamily, pressOpacity, radius, useTheme } from '@/theme'
import { showInfoToast, showSuccessToast } from '@/utils/toastUtils'

interface KeywordManageSheetProps {
  onClose: () => void
}

export function KeywordManageSheet({ onClose }: KeywordManageSheetProps) {
  const { theme } = useTheme()
  const insets = useSafeAreaInsets()
  const keywords = useKeywordStore((s) => s.keywords)
  const addKeyword = useKeywordStore((s) => s.addKeyword)
  const removeKeyword = useKeywordStore((s) => s.removeKeyword)

  const [input, setInput] = useState('')

  const handleAdd = (raw: string) => {
    const cleaned = raw.trim().replace(/^#+/, '')
    if (!cleaned) return
    if (keywords.length >= 12) {
      showInfoToast('관심 키워드는 최대 12개까지 등록할 수 있어요')
      return
    }
    const added = addKeyword(cleaned)
    if (added) {
      Haptics.selectionAsync().catch(() => {})
      setInput('')
      showSuccessToast(`'${cleaned}' 키워드를 추가했어요`)
    } else {
      showInfoToast('이미 등록된 키워드예요')
    }
  }

  const handleRemove = (kw: string) => {
    Haptics.selectionAsync().catch(() => {})
    removeKeyword(kw)
    showSuccessToast(`'${kw}' 키워드를 삭제했어요`)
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
        <View className="flex-1 pr-3">
          <AppText variant="head18" color={theme.text.strong}>
            피드 강조 키워드
          </AppText>
          <AppText
            variant="caption12"
            color={theme.text.alternative}
            className="mt-0.5"
          >
            공지 목록에서 강조·모아보기용이며, 실시간 푸시는 설정 › 알림 구독
            설정에서 관리해요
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
        contentContainerStyle={{ padding: 20, gap: 20, paddingBottom: 28 }}
        keyboardShouldPersistTaps="handled"
      >
        {/* 직접 입력 */}
        <View className="flex-row items-center gap-2">
          <BottomSheetTextInput
            value={input}
            onChangeText={setInput}
            onSubmitEditing={() => handleAdd(input)}
            returnKeyType="done"
            maxLength={20}
            placeholder="예: 장학, 근로, 기숙사"
            placeholderTextColor={theme.text.alternative}
            style={{
              flex: 1,
              backgroundColor: theme.background.layer2,
              borderRadius: radius.sm,
              paddingHorizontal: 14,
              height: 44,
              color: theme.text.strong,
              fontFamily: fontFamily.regular,
              fontSize: 15,
            }}
          />
          <TouchableOpacity
            onPress={() => handleAdd(input)}
            disabled={!input.trim()}
            activeOpacity={pressOpacity.button}
            className="h-11 items-center justify-center px-4"
            style={{
              borderRadius: radius.sm,
              backgroundColor: input.trim()
                ? theme.brand.cta
                : theme.background.layer3,
            }}
          >
            <AppText
              variant="body14Bold"
              color={input.trim() ? theme.brand.onBrand : theme.text.disable}
            >
              추가
            </AppText>
          </TouchableOpacity>
        </View>

        {/* 내 관심 키워드 */}
        <View>
          <View className="mb-2.5 flex-row items-center justify-between">
            <AppText variant="body14Bold" color={theme.text.strong}>
              등록된 키워드
            </AppText>
            <AppText variant="caption12" color={theme.text.alternative} tabular>
              {keywords.length} / 12
            </AppText>
          </View>

          {keywords.length === 0 ? (
            <View
              className="items-center py-5"
              style={{
                backgroundColor: theme.background.layer2,
                borderRadius: radius.md,
              }}
            >
              <AppText variant="body13" color={theme.text.alternative}>
                아래 추천 키워드를 눌러 바로 추가해 보세요
              </AppText>
            </View>
          ) : (
            <View className="flex-row flex-wrap gap-2">
              {keywords.map((kw) => (
                <Chip
                  key={kw}
                  label={`#${kw}`}
                  tier="control"
                  active
                  onRemove={() => handleRemove(kw)}
                />
              ))}
            </View>
          )}
        </View>

        {/* 추천 키워드 */}
        <View>
          <AppText
            variant="body14Bold"
            color={theme.text.strong}
            className="mb-2.5"
          >
            자주 등록하는 키워드
          </AppText>
          <View className="flex-row flex-wrap gap-2">
            {SUGGESTED_KEYWORDS.map((kw) => {
              const isAdded = keywords.some(
                (k) => k.toLowerCase() === kw.toLowerCase()
              )
              return (
                <Chip
                  key={kw}
                  label={kw}
                  tier="filter"
                  active={isAdded}
                  leftIcon={isAdded ? 'checkmark' : 'add'}
                  onPress={() => {
                    if (isAdded) {
                      handleRemove(kw)
                    } else {
                      handleAdd(kw)
                    }
                  }}
                />
              )
            })}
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
        <Button title="완료" onPress={onClose} />
      </View>
    </View>
  )
}
