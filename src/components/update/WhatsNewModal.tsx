import React, { useEffect, useState } from 'react'

import { Ionicons } from '@expo/vector-icons'
import AsyncStorage from '@react-native-async-storage/async-storage'
import Constants from 'expo-constants'
import { Image, Modal, TouchableOpacity, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import donglimiLogo from '@/assets/images/donglimi-logo.png'
import { AppText, Button } from '@/components/ui/primitives'
import { useAppVersionCheck } from '@/hooks/useAppVersionCheck'
import { radius, useTheme } from '@/theme'
import { hapticSelection } from '@/utils/haptics'

export const WHATS_NEW_VERSION = '2.0.0'
export const WHATS_NEW_STORAGE_KEY = 'donglimi-whats-new-seen-version'

export async function markWhatsNewSeen(version = WHATS_NEW_VERSION) {
  try {
    await AsyncStorage.setItem(WHATS_NEW_STORAGE_KEY, version)
  } catch {
    // ignore storage failures
  }
}

const HIGHLIGHTS: readonly {
  icon: keyof typeof Ionicons.glyphMap
  title: string
  description: string
}[] = [
  {
    icon: 'home-outline',
    title: '홈과 공지 탭 정리',
    description: '홈에서 다가오는 일정과 캠퍼스 바로가기를 바로 확인해요.',
  },
  {
    icon: 'calendar-outline',
    title: '일정 캘린더 추가',
    description: '2027 학사일정과 내 마감을 달력에서 한눈에 챙겨요.',
  },
  {
    icon: 'pricetag-outline',
    title: '공지 상단 뱃지 필터',
    description: '왼쪽 메뉴 대신 공지 상단에서 학과와 키워드를 바로 골라요.',
  },
  {
    icon: 'notifications-outline',
    title: '우측 상단 알림함',
    description: '알림은 어느 탭에서나 오른쪽 위 종 아이콘에서 확인해요.',
  },
]

interface WhatsNewModalProps {
  enabled: boolean
}

/**
 * 기존 v1.x 사용자가 v2.0.0으로 업데이트한 뒤 첫 실행 시 1회만 노출되는 변경 안내 시트.
 * 신규 설치 사용자는 온보딩 완료 시 자동으로 확인 처리되어 중복 노출되지 않습니다.
 */
export function WhatsNewModal({ enabled }: WhatsNewModalProps) {
  const { theme } = useTheme()
  const insets = useSafeAreaInsets()
  const { hasUpdate } = useAppVersionCheck(enabled)
  const currentVersion = Constants.expoConfig?.version ?? WHATS_NEW_VERSION

  const [visible, setVisible] = useState(false)

  useEffect(() => {
    let active = true
    if (!enabled || hasUpdate) return
    if (currentVersion !== WHATS_NEW_VERSION) return

    AsyncStorage.getItem(WHATS_NEW_STORAGE_KEY)
      .then((seenVersion) => {
        if (active && seenVersion !== WHATS_NEW_VERSION) {
          setVisible(true)
        }
      })
      .catch(() => {})

    return () => {
      active = false
    }
  }, [enabled, hasUpdate, currentVersion])

  if (!visible) return null

  const handleClose = () => {
    hapticSelection()
    setVisible(false)
    void markWhatsNewSeen(WHATS_NEW_VERSION)
  }

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={handleClose}
    >
      <TouchableOpacity
        activeOpacity={1}
        onPress={handleClose}
        className="flex-1 justify-end"
        style={{ backgroundColor: theme.background.overlay }}
      >
        <TouchableOpacity
          activeOpacity={1}
          onPress={(e) => e.stopPropagation()}
          style={{
            width: '100%',
            maxWidth: 460,
            alignSelf: 'center',
          }}
        >
          <View
            className="px-6 pt-3"
            style={{
              backgroundColor: theme.background.elevated,
              borderTopLeftRadius: radius.xl,
              borderTopRightRadius: radius.xl,
              paddingBottom: Math.max(insets.bottom, 20) + 4,
            }}
          >
            {/* 핸들 바 */}
            <View className="mb-5 items-center">
              <View
                className="h-1 w-9 rounded-full"
                style={{ backgroundColor: theme.line.strong }}
              />
            </View>

            {/* 브랜드 아이콘 + 버전 타이틀 */}
            <View className="mb-5 flex-row items-center gap-3.5">
              <Image
                source={donglimiLogo}
                style={{
                  width: 44,
                  height: 44,
                  borderRadius: 12,
                  borderWidth: 1,
                  borderColor: theme.line.normal,
                }}
                resizeMode="cover"
              />
              <View className="flex-1">
                <AppText
                  variant="caption12"
                  color={theme.text.alternative}
                  tabular
                >
                  동리미 v{WHATS_NEW_VERSION}
                </AppText>
                <AppText
                  variant="head20"
                  color={theme.text.strong}
                  className="mt-0.5"
                >
                  동리미가 새로워졌어요
                </AppText>
              </View>
            </View>

            {/* 핵심 변경점 4가지 — 얇은 1px 구분선 리스트 */}
            <View
              style={{
                borderTopWidth: 1,
                borderTopColor: theme.line.neutral,
              }}
            >
              {HIGHLIGHTS.map((item, idx) => (
                <View
                  key={item.title}
                  className="flex-row items-start gap-3.5 py-3.5"
                  style={{
                    borderBottomWidth: idx === HIGHLIGHTS.length - 1 ? 0 : 1,
                    borderBottomColor: theme.line.neutral,
                  }}
                >
                  <View
                    className="mt-0.5 h-8 w-8 items-center justify-center rounded-xl"
                    style={{ backgroundColor: theme.background.layer2 }}
                  >
                    <Ionicons
                      name={item.icon}
                      size={17}
                      color={theme.text.strong}
                    />
                  </View>
                  <View className="flex-1">
                    <AppText variant="body14Bold" color={theme.text.strong}>
                      {item.title}
                    </AppText>
                    <AppText
                      variant="body13"
                      color={theme.text.alternative}
                      className="mt-0.5"
                    >
                      {item.description}
                    </AppText>
                  </View>
                </View>
              ))}
            </View>

            {/* 단일 확인 CTA */}
            <View className="mt-5">
              <Button title="시작하기" onPress={handleClose} />
            </View>
          </View>
        </TouchableOpacity>
      </TouchableOpacity>
    </Modal>
  )
}
