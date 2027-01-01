import React from 'react'

import { Ionicons } from '@expo/vector-icons'
import { View } from 'react-native'
import { ToastConfig, ToastConfigParams } from 'react-native-toast-message'

import { AppText } from '@/components/ui/primitives'
import { darkTheme, lightTheme, radius, useTheme } from '@/theme'

function ToastCard({
  icon,
  tone,
  text1,
  text2,
}: {
  icon: keyof typeof Ionicons.glyphMap
  tone: 'eligible' | 'urgent' | 'info'
  text1?: string
  text2?: string
}) {
  const { isDark } = useTheme()
  // 현재 앱 테마의 반대 톤을 사용해 라이트 모드에서는 다크 토스트, 다크 모드에서는 라이트 토스트를 표시
  const invertedTheme = isDark ? lightTheme : darkTheme
  const statusPair = invertedTheme.status[tone]
  const surfaceBg = isDark ? '#FFFFFF' : '#181B20'

  return (
    <View
      className="mx-4 flex-row items-center px-4 py-3"
      style={{
        backgroundColor: surfaceBg,
        borderRadius: radius.lg,
        maxWidth: 420,
        width: '92%',
        shadowColor: '#000000',
        shadowOffset: { width: 0, height: 6 },
        shadowOpacity: isDark ? 0.24 : 0.18,
        shadowRadius: 16,
        elevation: 8,
      }}
    >
      <View
        className="mr-3 h-7 w-7 items-center justify-center rounded-full"
        style={{ backgroundColor: statusPair.bg }}
      >
        <Ionicons name={icon} size={17} color={statusPair.text} />
      </View>
      <View className="flex-1">
        {text1 && (
          <AppText variant="body14Bold" color={invertedTheme.text.strong}>
            {text1}
          </AppText>
        )}
        {text2 && (
          <AppText
            variant="caption12"
            color={invertedTheme.text.alternative}
            className="mt-0.5"
          >
            {text2}
          </AppText>
        )}
      </View>
    </View>
  )
}

export const toastConfig: ToastConfig = {
  success: ({ text1, text2 }: ToastConfigParams<unknown>) => (
    <ToastCard
      icon="checkmark-circle"
      tone="eligible"
      text1={text1}
      text2={text2}
    />
  ),
  error: ({ text1, text2 }: ToastConfigParams<unknown>) => (
    <ToastCard icon="alert-circle" tone="urgent" text1={text1} text2={text2} />
  ),
  info: ({ text1, text2 }: ToastConfigParams<unknown>) => (
    <ToastCard
      icon="information-circle"
      tone="info"
      text1={text1}
      text2={text2}
    />
  ),
}
