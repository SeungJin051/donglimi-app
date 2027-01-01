import React, { useEffect, useState } from 'react'

import { Ionicons } from '@expo/vector-icons'
import {
  BottomSheetScrollView,
  BottomSheetTextInput,
} from '@gorhom/bottom-sheet'
import * as Haptics from 'expo-haptics'
import { TouchableOpacity, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { AppText, Button, Chip } from '@/components/ui/primitives'
import { fontFamily, pressOpacity, radius, useTheme } from '@/theme'
import { parseDateKey, toDateKey } from '@/utils/dDay'
import { sanitizeUserText } from '@/utils/security'

export interface EditableSchedulePayload {
  id: string
  title: string
  startDate: string
  endDate: string
  memo?: string
}

interface AddScheduleSheetProps {
  initialDateKey?: string | null
  editingItem?: EditableSchedulePayload | null
  onSubmit: (payload: {
    id?: string
    title: string
    startDate: string
    endDate: string
    memo?: string
  }) => void
  onClose: () => void
}

function addDaysToKey(baseKey: string, delta: number): string {
  const parsed = parseDateKey(baseKey) ?? new Date()
  const next = new Date(parsed.getTime())
  next.setDate(next.getDate() + delta)
  return toDateKey(next)
}

function offsetFromToday(delta: number): string {
  const d = new Date()
  d.setHours(0, 0, 0, 0)
  d.setDate(d.getDate() + delta)
  return toDateKey(d)
}

export function AddScheduleSheet({
  initialDateKey,
  editingItem,
  onSubmit,
  onClose,
}: AddScheduleSheetProps) {
  const { theme } = useTheme()
  const insets = useSafeAreaInsets()
  const isEditing = Boolean(editingItem)

  const defaultDate = initialDateKey || offsetFromToday(0)
  const [title, setTitle] = useState(editingItem?.title ?? '')
  const [startDate, setStartDate] = useState(
    editingItem?.startDate ?? defaultDate
  )
  const [endDate, setEndDate] = useState(editingItem?.endDate ?? defaultDate)
  const [memo, setMemo] = useState(editingItem?.memo ?? '')

  useEffect(() => {
    if (editingItem) {
      setTitle(editingItem.title)
      setStartDate(editingItem.startDate)
      setEndDate(editingItem.endDate)
      setMemo(editingItem.memo ?? '')
      return
    }
    const nextDefault = initialDateKey || offsetFromToday(0)
    setTitle('')
    setStartDate(nextDefault)
    setEndDate(nextDefault)
    setMemo('')
  }, [editingItem, initialDateKey])

  const cleanedTitle = sanitizeUserText(title, 60)
  const parsedStart = parseDateKey(startDate)
  const parsedEnd = parseDateKey(endDate)
  const isRangeValid = Boolean(
    parsedStart && parsedEnd && parsedEnd.getTime() >= parsedStart.getTime()
  )
  const canSave = cleanedTitle.length >= 1 && isRangeValid

  const handleChangeStart = (nextKey: string) => {
    setStartDate(nextKey)
    const s = parseDateKey(nextKey)
    const e = parseDateKey(endDate)
    if (s && e && e.getTime() < s.getTime()) {
      setEndDate(nextKey)
    }
  }

  const handleSave = () => {
    if (!canSave) return
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(
      () => {}
    )
    onSubmit({
      id: editingItem?.id,
      title: cleanedTitle,
      startDate: startDate.trim(),
      endDate: endDate.trim(),
      memo: sanitizeUserText(memo, 200, { allowNewlines: true }) || undefined,
    })
    setTitle('')
    setMemo('')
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
            {isEditing ? '내 마감 일정 수정' : '내 마감 일정 추가'}
          </AppText>
          <AppText
            variant="caption12"
            color={theme.text.alternative}
            className="mt-0.5"
          >
            {isEditing
              ? '일정 이름, 기간, 메모를 바로 수정할 수 있어요'
              : '과제, 장학 신청, 공모전 마감일을 캘린더에 등록해 보세요'}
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
        contentContainerStyle={{ padding: 20, gap: 18, paddingBottom: 28 }}
        keyboardShouldPersistTaps="handled"
      >
        {/* 제목 */}
        <View>
          <AppText
            variant="body14Bold"
            color={theme.text.strong}
            className="mb-2"
          >
            일정 이름
          </AppText>
          <BottomSheetTextInput
            value={title}
            onChangeText={setTitle}
            maxLength={60}
            placeholder="예: 국가장학금 서류 제출 마감"
            placeholderTextColor={theme.text.alternative}
            style={{
              backgroundColor: theme.background.layer2,
              borderWidth: 1,
              borderColor: theme.line.strong,
              borderRadius: radius.sm,
              paddingHorizontal: 14,
              height: 46,
              color: theme.text.strong,
              fontFamily: fontFamily.regular,
              fontSize: 15,
            }}
          />
        </View>

        {/* 시작일 */}
        <View>
          <View className="mb-2 flex-row items-center justify-between">
            <AppText variant="body14Bold" color={theme.text.strong}>
              시작일
            </AppText>
            <View className="flex-row gap-1.5">
              <Chip
                label="오늘"
                tier="badge"
                onPress={() => handleChangeStart(offsetFromToday(0))}
              />
              <Chip
                label="내일"
                tier="badge"
                onPress={() => handleChangeStart(offsetFromToday(1))}
              />
            </View>
          </View>
          <View className="flex-row items-center gap-2">
            <TouchableOpacity
              onPress={() => handleChangeStart(addDaysToKey(startDate, -1))}
              activeOpacity={pressOpacity.icon}
              className="h-11 w-11 items-center justify-center rounded-xl"
              style={{
                backgroundColor: theme.background.layer2,
                borderWidth: 1,
                borderColor: theme.line.normal,
              }}
            >
              <Ionicons name="remove" size={18} color={theme.text.strong} />
            </TouchableOpacity>
            <BottomSheetTextInput
              value={startDate}
              onChangeText={handleChangeStart}
              placeholder="YYYY-MM-DD"
              placeholderTextColor={theme.text.alternative}
              keyboardType="numbers-and-punctuation"
              maxLength={10}
              style={{
                flex: 1,
                backgroundColor: theme.background.layer2,
                borderWidth: 1,
                borderColor: parsedStart
                  ? theme.line.strong
                  : theme.status.urgent.text,
                borderRadius: radius.sm,
                paddingHorizontal: 14,
                height: 44,
                textAlign: 'center',
                color: theme.text.strong,
                fontFamily: fontFamily.bold,
                fontSize: 15,
              }}
            />
            <TouchableOpacity
              onPress={() => handleChangeStart(addDaysToKey(startDate, 1))}
              activeOpacity={pressOpacity.icon}
              className="h-11 w-11 items-center justify-center rounded-xl"
              style={{
                backgroundColor: theme.background.layer2,
                borderWidth: 1,
                borderColor: theme.line.normal,
              }}
            >
              <Ionicons name="add" size={18} color={theme.text.strong} />
            </TouchableOpacity>
          </View>
        </View>

        {/* 마감일 */}
        <View>
          <View className="mb-2 flex-row items-center justify-between">
            <AppText variant="body14Bold" color={theme.text.strong}>
              마감일
            </AppText>
            <View className="flex-row gap-1.5">
              <Chip
                label="당일"
                tier="badge"
                onPress={() => setEndDate(startDate)}
              />
              <Chip
                label="+3일"
                tier="badge"
                onPress={() => setEndDate(addDaysToKey(startDate, 3))}
              />
              <Chip
                label="+7일"
                tier="badge"
                onPress={() => setEndDate(addDaysToKey(startDate, 7))}
              />
            </View>
          </View>
          <View className="flex-row items-center gap-2">
            <TouchableOpacity
              onPress={() => setEndDate(addDaysToKey(endDate, -1))}
              activeOpacity={pressOpacity.icon}
              className="h-11 w-11 items-center justify-center rounded-xl"
              style={{
                backgroundColor: theme.background.layer2,
                borderWidth: 1,
                borderColor: theme.line.normal,
              }}
            >
              <Ionicons name="remove" size={18} color={theme.text.strong} />
            </TouchableOpacity>
            <BottomSheetTextInput
              value={endDate}
              onChangeText={setEndDate}
              placeholder="YYYY-MM-DD"
              placeholderTextColor={theme.text.alternative}
              keyboardType="numbers-and-punctuation"
              maxLength={10}
              style={{
                flex: 1,
                backgroundColor: theme.background.layer2,
                borderWidth: 1,
                borderColor: isRangeValid
                  ? theme.line.strong
                  : theme.status.urgent.text,
                borderRadius: radius.sm,
                paddingHorizontal: 14,
                height: 44,
                textAlign: 'center',
                color: theme.text.strong,
                fontFamily: fontFamily.bold,
                fontSize: 15,
              }}
            />
            <TouchableOpacity
              onPress={() => setEndDate(addDaysToKey(endDate, 1))}
              activeOpacity={pressOpacity.icon}
              className="h-11 w-11 items-center justify-center rounded-xl"
              style={{
                backgroundColor: theme.background.layer2,
                borderWidth: 1,
                borderColor: theme.line.normal,
              }}
            >
              <Ionicons name="add" size={18} color={theme.text.strong} />
            </TouchableOpacity>
          </View>
          {!isRangeValid && (
            <AppText
              variant="caption12"
              color={theme.status.urgent.text}
              className="mt-1.5"
            >
              마감일은 시작일과 같거나 이후(YYYY-MM-DD)로 입력해 주세요.
            </AppText>
          )}
        </View>

        {/* 메모 */}
        <View>
          <AppText
            variant="body14Bold"
            color={theme.text.strong}
            className="mb-2"
          >
            메모 (선택)
          </AppText>
          <BottomSheetTextInput
            value={memo}
            onChangeText={setMemo}
            maxLength={200}
            multiline
            textAlignVertical="top"
            placeholder="준비물, 제출 링크 등 간단한 메모를 적어두세요"
            placeholderTextColor={theme.text.alternative}
            style={{
              backgroundColor: theme.background.layer2,
              borderWidth: 1,
              borderColor: theme.line.strong,
              borderRadius: radius.sm,
              padding: 12,
              minHeight: 84,
              color: theme.text.strong,
              fontFamily: fontFamily.regular,
              fontSize: 14,
            }}
          />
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
        <Button
          title={isEditing ? '수정 내용 저장하기' : '내 마감 일정 저장하기'}
          disabled={!canSave}
          onPress={handleSave}
        />
      </View>
    </View>
  )
}
