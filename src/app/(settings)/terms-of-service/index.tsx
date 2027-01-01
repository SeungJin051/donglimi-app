import React from 'react'

import { useRouter } from 'expo-router'
import { ScrollView, TouchableOpacity, View } from 'react-native'

import { SettingDetailHeader } from '@/components/layout/SettingDetailHeader/SettingDetailHeader'
import { AppText, Card } from '@/components/ui/primitives'
import { pressOpacity, useTheme } from '@/theme'

const ARTICLES = [
  {
    title: '제1조 (목적)',
    body: '이 약관은 동리미(이하 "개발자")가 제공하는 서비스의 이용 조건과 절차, 개발자와 이용자의 권리·의무를 규정하는 것을 목적으로 합니다.',
  },
  {
    title: '제2조 (용어의 정의)',
    body: '• "서비스"란 개발자가 제공하는 모든 기능과 콘텐츠를 의미합니다.\n• "이용자"란 서비스 이용을 위해 동리미에 접속하거나 사용하는 사람을 의미합니다.\n• "콘텐츠"란 서비스에서 제공되는 텍스트, 이미지, 영상, 기타 자료를 의미합니다.',
  },
  {
    title: '제3조 (약관의 게시 및 개정)',
    body: '1. 개발자는 약관을 앱 내에 게시하거나 공지합니다.\n2. 개발자는 필요 시 약관을 변경할 수 있으며, 변경 사항은 공지한 날로부터 7일 후 효력을 가집니다.',
  },
  {
    title: '제4조 (서비스 제공 및 변경)',
    body: '1. 개발자는 학사 공지사항 확인, 알림 서비스 및 기타 부가 기능을 제공합니다.\n2. 개발자는 서비스 내용, 이용 방법, 이용 시간을 변경할 수 있으며 변경 시 사전에 공지합니다.',
  },
  {
    title: '제5조 (이용자의 의무)',
    body: '1. 이용자는 약관과 서비스 이용 안내를 준수해야 합니다.\n2. 타인의 정보 도용, 서비스 안정성 방해, 허위 정보 등록 및 법령 위반 행위를 해서는 안 됩니다.',
  },
  {
    title: '제7조 (서비스 중단)',
    body: '1. 개발자는 시스템 점검, 서비스 장애, 외부 요인 등으로 서비스를 일시 중단할 수 있습니다.\n2. 서비스 중단으로 발생하는 이용자 피해에 대해서는 책임을 지지 않습니다.',
  },
  {
    title: '제8조 (면책 사항)',
    body: '1. 개발자는 천재지변 등 불가항력적 상황으로 인한 서비스 중단에 대해 책임을 지지 않습니다.\n2. 학교 홈페이지 공지사항 변경·지연 등으로 발생한 불이익에 대해 개발자는 법적 책임을 지지 않습니다.',
  },
] as const

export default function TermsOfServiceScreen() {
  const { theme } = useTheme()
  const router = useRouter()

  return (
    <View
      className="flex-1"
      style={{ backgroundColor: theme.background.canvas }}
    >
      <SettingDetailHeader title="이용 약관" />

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
            동리미 서비스 이용 약관
          </AppText>

          {ARTICLES.slice(0, 5).map((art) => (
            <View key={art.title} className="gap-1.5">
              <AppText variant="body15Bold" color={theme.text.strong}>
                {art.title}
              </AppText>
              <AppText variant="body14" color={theme.text.neutral}>
                {art.body}
              </AppText>
            </View>
          ))}

          <View className="gap-2">
            <AppText variant="body15Bold" color={theme.text.strong}>
              제6조 (개인정보 보호)
            </AppText>
            <AppText variant="body14" color={theme.text.neutral}>
              개발자는 이용자의 개인정보를 보호하며, 개인정보 처리방침에 따라
              관리합니다.
            </AppText>
            <TouchableOpacity
              activeOpacity={pressOpacity.icon}
              onPress={() => router.push('/privacy-policy')}
            >
              <AppText
                variant="body14SemiBold"
                color={theme.brand.strong}
                style={{ textDecorationLine: 'underline' }}
              >
                개인정보 처리방침 자세히 보기
              </AppText>
            </TouchableOpacity>
          </View>

          {ARTICLES.slice(5).map((art) => (
            <View key={art.title} className="gap-1.5">
              <AppText variant="body15Bold" color={theme.text.strong}>
                {art.title}
              </AppText>
              <AppText variant="body14" color={theme.text.neutral}>
                {art.body}
              </AppText>
            </View>
          ))}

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
              본 약관은 2025년 11월 1일부터 시행됩니다.{'\n'}최종 수정일: 2025년
              11월 1일
            </AppText>
          </View>
        </Card>
      </ScrollView>
    </View>
  )
}
