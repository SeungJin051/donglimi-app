import React, { useEffect, useState } from 'react'

import { Ionicons } from '@expo/vector-icons'
import { Modal, View } from 'react-native'

import { AppText, Button } from '@/components/ui/primitives'
import {
  isUpdateDismissedRecently,
  markUpdateDismissed,
  useAppVersionCheck,
} from '@/hooks/useAppVersionCheck'
import { radius, useTheme } from '@/theme'
import { openStorePage } from '@/utils/storeLinks'

interface UpdatePromptModalProps {
  enabled: boolean
}

export function UpdatePromptModal({ enabled }: UpdatePromptModalProps) {
  const { theme } = useTheme()
  const {
    currentVersion,
    latestVersion,
    releaseNotes,
    hasUpdate,
    isForceUpdate,
    storeUrl,
  } = useAppVersionCheck(enabled)

  const [visible, setVisible] = useState(false)

  useEffect(() => {
    let active = true
    if (!enabled || !hasUpdate) {
      setVisible(false)
      return
    }
    if (isForceUpdate) {
      setVisible(true)
      return
    }
    isUpdateDismissedRecently(latestVersion)
      .then((dismissed) => {
        if (active && !dismissed) {
          setVisible(true)
        }
      })
      .catch(() => {})

    return () => {
      active = false
    }
  }, [enabled, hasUpdate, isForceUpdate, latestVersion])

  if (!visible) return null

  const handleLater = () => {
    if (isForceUpdate) return
    setVisible(false)
    void markUpdateDismissed(latestVersion)
  }

  const handleUpdate = () => {
    void openStorePage(storeUrl)
    if (!isForceUpdate) {
      setVisible(false)
    }
  }

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={handleLater}
    >
      <View
        className="flex-1 items-center justify-center px-6"
        style={{ backgroundColor: theme.background.overlay }}
      >
        <View
          className="w-full max-w-[360px] p-6"
          style={{
            backgroundColor: theme.background.elevated,
            borderRadius: radius.lg,
          }}
        >
          <View
            className="mb-4 h-11 w-11 items-center justify-center rounded-2xl"
            style={{ backgroundColor: theme.brand.weak }}
          >
            <Ionicons
              name="arrow-up-circle"
              size={24}
              color={theme.brand.normal}
            />
          </View>

          <AppText variant="head18" color={theme.text.strong}>
            {isForceUpdate
              ? '필수 업데이트가 필요해요'
              : '새 버전이 출시되었어요'}
          </AppText>

          <AppText
            variant="caption12"
            color={theme.text.alternative}
            className="mt-1"
            tabular
          >
            현재 v{currentVersion} → 최신 v{latestVersion}
          </AppText>

          <AppText variant="body14" color={theme.text.neutral} className="mt-3">
            {releaseNotes ||
              '더 안정적이고 편리한 동리미 이용을 위해 최신 버전으로 업데이트해 주세요.'}
          </AppText>

          <View className="mt-6 gap-2">
            <Button title="지금 업데이트하기" onPress={handleUpdate} />
            {!isForceUpdate && (
              <Button
                title="나중에 하기"
                variant="ghost"
                onPress={handleLater}
              />
            )}
          </View>
        </View>
      </View>
    </Modal>
  )
}
