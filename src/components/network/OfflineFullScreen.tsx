import React from 'react'

import { Ionicons } from '@expo/vector-icons'
import { View } from 'react-native'

import { AppText, Button } from '@/components/ui/primitives'
import { useTheme } from '@/theme'

type OfflineFullScreenProps = {
  title?: string
  description?: string
  onRetry?: () => void
  retrying?: boolean
}

export function OfflineFullScreen({
  title = '오프라인 상태예요',
  description = '인터넷에 연결되면 바로 사용할 수 있어요.\n연결 상태를 확인한 뒤 다시 시도해 주세요.',
  onRetry,
  retrying = false,
}: OfflineFullScreenProps) {
  const { theme } = useTheme()

  return (
    <View
      className="flex-1 items-center justify-center px-8"
      style={{ backgroundColor: theme.background.canvas }}
    >
      <View
        className="mb-5 h-20 w-20 items-center justify-center rounded-full"
        style={{ backgroundColor: theme.background.layer3 }}
      >
        <Ionicons
          name="cloud-offline-outline"
          size={36}
          color={theme.text.alternative}
        />
      </View>
      <AppText
        variant="head20"
        color={theme.text.strong}
        className="text-center"
      >
        {title}
      </AppText>
      <AppText
        variant="body14"
        color={theme.text.alternative}
        className="mt-2.5 text-center"
      >
        {description}
      </AppText>
      {onRetry && (
        <View className="mt-7 w-full max-w-[220px]">
          <Button
            title="다시 시도"
            onPress={onRetry}
            loading={retrying}
            leftIcon="refresh"
          />
        </View>
      )}
    </View>
  )
}
