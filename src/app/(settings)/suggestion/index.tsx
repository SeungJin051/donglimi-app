import React, { useCallback, useState } from 'react'

import { Ionicons } from '@expo/vector-icons'
import { useFocusEffect, useRouter } from 'expo-router'
import { addDoc, collection, serverTimestamp } from 'firebase/firestore'
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { SettingDetailHeader } from '@/components/layout/SettingDetailHeader/SettingDetailHeader'
import { AppText, Button } from '@/components/ui/primitives'
import { requireDb } from '@/config/firebaseConfig'
import { useInternetStatus } from '@/hooks/useInternetStatus'
import { fontFamily, pressOpacity, radius, useTheme } from '@/theme'
import { devWarn, sanitizeUserText } from '@/utils/security'
import { showInfoToast, showSuccessToast } from '@/utils/toastUtils'

type SuggestionType = 'bug' | 'feature' | 'ui' | 'etc'

const SUGGESTION_TYPES: {
  id: SuggestionType
  title: string
  desc: string
  icon: keyof typeof Ionicons.glyphMap
}[] = [
  {
    id: 'bug',
    title: '오류 제보',
    desc: '앱이 멈추거나 화면이 이상해요',
    icon: 'bug-outline',
  },
  {
    id: 'feature',
    title: '기능 제안',
    desc: '이런 기능이 있으면 좋겠어요',
    icon: 'bulb-outline',
  },
  {
    id: 'ui',
    title: '디자인 · UX',
    desc: '화면이나 사용성을 개선해 주세요',
    icon: 'color-palette-outline',
  },
  {
    id: 'etc',
    title: '기타 문의',
    desc: '그 외 궁금한 점이나 의견이에요',
    icon: 'chatbox-ellipses-outline',
  },
]

export default function SuggestionScreen() {
  const { theme } = useTheme()
  const insets = useSafeAreaInsets()
  const router = useRouter()
  const { isOnline } = useInternetStatus()

  const [selectedType, setSelectedType] = useState<SuggestionType | null>(null)
  const [title, setTitle] = useState('')
  const [content, setContent] = useState('')
  const [submitting, setSubmitting] = useState(false)

  useFocusEffect(
    useCallback(() => {
      setSelectedType(null)
      setTitle('')
      setContent('')
    }, [])
  )

  const cleanedTitle = sanitizeUserText(title, 100)
  const cleanedContent = sanitizeUserText(content, 1000, {
    allowNewlines: true,
  })
  const canSubmit =
    Boolean(selectedType) &&
    cleanedTitle.length >= 5 &&
    cleanedContent.length >= 5

  const handleSubmit = async () => {
    if (!canSubmit || submitting) return
    if (!isOnline) {
      showInfoToast('오프라인 상태예요', '인터넷 연결 후 다시 시도해 주세요.')
      return
    }

    setSubmitting(true)
    try {
      const firestoreDb = requireDb()
      await addDoc(collection(firestoreDb, 'suggestions'), {
        type: selectedType,
        title: cleanedTitle,
        content: cleanedContent,
        timestamp: serverTimestamp(),
      })
      showSuccessToast('소중한 의견을 전달했어요', '빠르게 검토해 반영할게요.')
      router.back()
    } catch (error) {
      devWarn('[SuggestionScreen] submit failed:', error)
      Alert.alert(
        '전송 실패',
        '건의사항을 전송하지 못했어요. 잠시 후 다시 시도해 주세요.'
      )
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <View
      className="flex-1"
      style={{ backgroundColor: theme.background.canvas }}
    >
      <SettingDetailHeader title="건의하기" />

      <KeyboardAvoidingView
        className="flex-1"
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView
          contentContainerStyle={{ padding: 20, gap: 20, paddingBottom: 32 }}
          keyboardShouldPersistTaps="handled"
        >
          {/* 유형 선택 */}
          <View>
            <AppText
              variant="body15Bold"
              color={theme.text.strong}
              className="mb-2.5"
            >
              어떤 내용인가요?
            </AppText>
            <View className="flex-row flex-wrap justify-between gap-y-2.5">
              {SUGGESTION_TYPES.map((item) => {
                const isSelected = selectedType === item.id
                return (
                  <TouchableOpacity
                    key={item.id}
                    activeOpacity={pressOpacity.card}
                    onPress={() => setSelectedType(item.id)}
                    className="w-[48.5%] p-3.5"
                    style={{
                      backgroundColor: isSelected
                        ? theme.brand.bg
                        : theme.background.layer1,
                      borderRadius: radius.md,
                      borderWidth: 1,
                      borderColor: isSelected
                        ? theme.brand.normal
                        : theme.line.normal,
                    }}
                  >
                    <Ionicons
                      name={item.icon}
                      size={22}
                      color={
                        isSelected ? theme.brand.normal : theme.text.neutral
                      }
                    />
                    <AppText
                      variant="body14Bold"
                      color={
                        isSelected ? theme.brand.strong : theme.text.strong
                      }
                      className="mt-2"
                    >
                      {item.title}
                    </AppText>
                    <AppText
                      variant="caption12"
                      color={theme.text.alternative}
                      className="mt-0.5"
                    >
                      {item.desc}
                    </AppText>
                  </TouchableOpacity>
                )
              })}
            </View>
          </View>

          {/* 제목 */}
          <View>
            <View className="mb-2 flex-row items-center justify-between">
              <AppText variant="body14Bold" color={theme.text.strong}>
                제목
              </AppText>
              <AppText
                variant="caption12"
                color={
                  cleanedTitle.length > 0 && cleanedTitle.length < 5
                    ? theme.status.caution.text
                    : theme.text.alternative
                }
                tabular
              >
                {cleanedTitle.length > 0 && cleanedTitle.length < 5
                  ? `최소 5자 필요 · ${title.length} / 100`
                  : `${title.length} / 100`}
              </AppText>
            </View>
            <TextInput
              value={title}
              onChangeText={setTitle}
              maxLength={100}
              placeholder="5자 이상 입력해 주세요"
              placeholderTextColor={theme.text.alternative}
              style={{
                backgroundColor: theme.background.layer1,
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

          {/* 내용 */}
          <View>
            <View className="mb-2 flex-row items-center justify-between">
              <AppText variant="body14Bold" color={theme.text.strong}>
                상세 내용
              </AppText>
              <AppText
                variant="caption12"
                color={
                  cleanedContent.length > 0 && cleanedContent.length < 5
                    ? theme.status.caution.text
                    : theme.text.alternative
                }
                tabular
              >
                {cleanedContent.length > 0 && cleanedContent.length < 5
                  ? `최소 5자 필요 · ${content.length} / 1000`
                  : `${content.length} / 1000`}
              </AppText>
            </View>
            <TextInput
              value={content}
              onChangeText={setContent}
              maxLength={1000}
              multiline
              textAlignVertical="top"
              placeholder="자세히 적어주실수록 빠르게 개선할 수 있어요 (5자 이상)"
              placeholderTextColor={theme.text.alternative}
              style={{
                backgroundColor: theme.background.layer1,
                borderWidth: 1,
                borderColor: theme.line.strong,
                borderRadius: radius.sm,
                padding: 14,
                minHeight: 150,
                color: theme.text.strong,
                fontFamily: fontFamily.regular,
                fontSize: 15,
              }}
            />
          </View>
        </ScrollView>

        <View
          className="px-5 pt-3"
          style={{
            paddingBottom: Math.max(insets.bottom, 16),
            backgroundColor: theme.background.layer1,
            borderTopWidth: 1,
            borderTopColor: theme.line.normal,
          }}
        >
          <Button
            title="건의사항 보내기"
            disabled={!canSubmit}
            loading={submitting}
            onPress={() => void handleSubmit()}
          />
        </View>
      </KeyboardAvoidingView>
    </View>
  )
}
