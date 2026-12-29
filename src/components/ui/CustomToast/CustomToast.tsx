import React from 'react'

import { Ionicons } from '@expo/vector-icons'
import { View } from 'react-native'
import { ToastConfig, ToastConfigParams } from 'react-native-toast-message'

import { AppText } from '@/components/ui/primitives'
import { radius, useTheme } from '@/theme'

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
  const { theme } = useTheme()
  const statusPair = theme.status[tone]

  return (
    <View
      className="mx-4 flex-row items-center px-4 py-3"
      style={{
        backgroundColor: theme.background.elevated,
        borderRadius: radius.md,
        borderWidth: 1,
        borderColor: theme.line.normal,
        maxWidth: 420,
        width: '92%',
      }}
    >
      <View
        className="mr-3 h-8 w-8 items-center justify-center rounded-full"
        style={{ backgroundColor: statusPair.bg }}
      >
        <Ionicons name={icon} size={18} color={statusPair.text} />
      </View>
      <View className="flex-1">
        {text1 && (
          <AppText variant="body14SemiBold" color={theme.text.strong}>
            {text1}
          </AppText>
        )}
        {text2 && (
          <AppText
            variant="caption12"
            color={theme.text.alternative}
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
