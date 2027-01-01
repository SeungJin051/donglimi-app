import React from 'react'

import { useRouter } from 'expo-router'
import { ScrollView, TouchableOpacity, View } from 'react-native'

import { SettingDetailHeader } from '@/components/layout/SettingDetailHeader/SettingDetailHeader'
import { AppText, Card } from '@/components/ui/primitives'
import { pressOpacity, useTheme } from '@/theme'

export default function PrivacyPolicyScreen() {
  const { theme } = useTheme()
  const router = useRouter()

  return (
    <View
      className="flex-1"
      style={{ backgroundColor: theme.background.canvas }}
    >
      <SettingDetailHeader title="개인정보 처리방침" />

      <ScrollView
        contentContainerStyle={{ padding: 16, paddingBottom: 36 }}
        showsVerticalScrollIndicator
        indicatorStyle={theme.isDark ? 'white' : 'black'}
      >
        <Card className="gap-5 p-5">
          <AppText
            variant="head18"
            color={theme.text.strong}
            className="text-center"
          >
            동리미 개인정보 처리방침
          </AppText>

          <AppText variant="body14" color={theme.text.neutral}>
            동리미(이하 &ldquo;개발자&rdquo;)는 이용자의 개인정보 보호를
            중요하게 생각하며, 관련 법령을 준수합니다. 이 방침은 앱 사용 시
            수집되는 개인정보의 종류와 이용 목적, 보관 방법 및 이용자의 권리를
            안내합니다.
          </AppText>

          <View className="gap-1.5">
            <AppText variant="body15Bold" color={theme.text.strong}>
              1. 수집하는 개인정보
            </AppText>
            <AppText variant="body14" color={theme.text.neutral}>
              • 디바이스 토큰: 푸시 알림 발송을 위해 수집됩니다.
            </AppText>
          </View>

          <View className="gap-1.5">
            <AppText variant="body15Bold" color={theme.text.strong}>
              2. 개인정보 수집 및 이용 목적
            </AppText>
            <AppText variant="body14" color={theme.text.neutral}>
              • 푸시 알림 제공 및 서비스 개선
            </AppText>
          </View>

          <View className="gap-1.5">
            <AppText variant="body15Bold" color={theme.text.strong}>
              3. 개인정보 보관 기간
            </AppText>
            <AppText variant="body14" color={theme.text.neutral}>
              • 디바이스 토큰은 푸시 알림 사용 목적 달성 후 또는 이용자가 알림
              수신을 해제하거나 앱을 삭제하면 파기됩니다.
            </AppText>
          </View>

          <View className="gap-2">
            <AppText variant="body15Bold" color={theme.text.strong}>
              4. 이용자의 권리
            </AppText>
            <AppText variant="body14" color={theme.text.neutral}>
              • 이용자는 언제든지 알림 수신 동의를 철회할 수 있습니다.
            </AppText>
            <TouchableOpacity
              activeOpacity={pressOpacity.icon}
              onPress={() => router.push('/terms-of-service')}
            >
              <AppText
                variant="body14SemiBold"
                color={theme.brand.strong}
                style={{ textDecorationLine: 'underline' }}
              >
                서비스 이용약관 자세히 보기
              </AppText>
            </TouchableOpacity>
          </View>

          <View
            className="pt-4"
            style={{
              borderTopWidth: 1,
              borderTopColor: theme.line.normal,
            }}
          >
            <AppText
              variant="caption12"
              color={theme.text.alternative}
              className="text-center"
              tabular
            >
              본 방침은 2025년 11월 1일부터 시행됩니다.{'\n'}최종 수정일: 2025년
              11월 1일
            </AppText>
          </View>
        </Card>
      </ScrollView>
    </View>
  )
}
