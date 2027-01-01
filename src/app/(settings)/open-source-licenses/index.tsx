import React from 'react'

import { Ionicons } from '@expo/vector-icons'
import { ScrollView, TouchableOpacity, View } from 'react-native'

import { SettingDetailHeader } from '@/components/layout/SettingDetailHeader/SettingDetailHeader'
import { AppText, Card } from '@/components/ui/primitives'
import { useInAppBrowser } from '@/providers/InAppBrowserProvider'
import { pressOpacity, radius, useTheme } from '@/theme'

const LICENSES = [
  {
    name: 'Pretendard',
    license: 'SIL Open Font License 1.1',
    description: '한글·영문 UI 가독성을 위한 오픈소스 산세리프 서체',
    licenseUrl: 'https://github.com/orioncactus/pretendard/blob/main/LICENSE',
  },
  {
    name: 'React Native',
    license: 'MIT License',
    description: 'A framework for building native apps using React',
    licenseUrl: 'https://github.com/facebook/react-native/blob/main/LICENSE',
  },
  {
    name: 'Expo',
    license: 'MIT License',
    description: 'An open-source platform for making universal native apps',
    licenseUrl: 'https://github.com/expo/expo/blob/main/LICENSE',
  },
  {
    name: 'React Navigation',
    license: 'MIT License',
    description: 'Routing and navigation for React Native apps',
    licenseUrl:
      'https://github.com/react-navigation/react-navigation/blob/main/LICENSE',
  },
  {
    name: 'Firebase',
    license: 'Apache License 2.0',
    description: "Google's mobile platform for app development",
    licenseUrl:
      'https://github.com/firebase/firebase-ios-sdk/blob/master/LICENSE',
  },
  {
    name: 'AsyncStorage',
    license: 'MIT License',
    description: 'An asynchronous, persistent key-value storage system',
    licenseUrl:
      'https://github.com/react-native-async-storage/async-storage/blob/main/LICENSE',
  },
  {
    name: 'React Native Safe Area Context',
    license: 'MIT License',
    description: 'A flexible way to handle safe area insets in React Native',
    licenseUrl:
      'https://github.com/th3rdwave/react-native-safe-area-context/blob/main/LICENSE',
  },
  {
    name: 'TanStack Query',
    license: 'MIT License',
    description: 'Powerful asynchronous state management for React',
    licenseUrl: 'https://github.com/TanStack/query/blob/main/LICENSE',
  },
  {
    name: 'Zustand',
    license: 'MIT License',
    description: 'A small, fast and scalable state-management solution',
    licenseUrl: 'https://github.com/pmndrs/zustand/blob/main/LICENSE',
  },
  {
    name: 'Tailwind CSS & NativeWind',
    license: 'MIT License',
    description: 'Utility-first styling system for React Native',
    licenseUrl: 'https://github.com/nativewind/nativewind/blob/main/LICENSE',
  },
  {
    name: 'React Native Reanimated',
    license: 'MIT License',
    description: "React Native's animation library",
    licenseUrl:
      'https://github.com/software-mansion/react-native-reanimated/blob/main/LICENSE',
  },
  {
    name: 'Algolia Search',
    license: 'MIT License',
    description: 'Fast and relevant full-text search client for JavaScript',
    licenseUrl:
      'https://github.com/algolia/algoliasearch-client-javascript/blob/main/LICENSE',
  },
  {
    name: 'React Native Google Mobile Ads',
    license: 'Apache License 2.0',
    description: 'Google AdMob integration for React Native',
    licenseUrl:
      'https://github.com/invertase/react-native-google-mobile-ads/blob/main/LICENSE',
  },
  {
    name: 'React Native WebView',
    license: 'MIT License',
    description: 'Modern, cross-platform WebView for React Native',
    licenseUrl:
      'https://github.com/react-native-webview/react-native-webview/blob/master/LICENSE',
  },
  {
    name: 'Gorhom Bottom Sheet',
    license: 'MIT License',
    description: 'Performant interactive bottom sheet for React Native',
    licenseUrl:
      'https://github.com/gorhom/react-native-bottom-sheet/blob/master/LICENSE',
  },
  {
    name: 'React Native Gesture Handler',
    license: 'MIT License',
    description:
      'Declarative API exposing platform native touch and gesture system',
    licenseUrl:
      'https://github.com/software-mansion/react-native-gesture-handler/blob/main/LICENSE',
  },
  {
    name: 'React Native Toast Message',
    license: 'MIT License',
    description: 'Animated toast message component for React Native',
    licenseUrl:
      'https://github.com/calintamas/react-native-toast-message/blob/main/LICENSE',
  },
] as const

export default function OpenSourceLicensesScreen() {
  const { theme } = useTheme()
  const { openUrl } = useInAppBrowser()

  return (
    <View
      className="flex-1"
      style={{ backgroundColor: theme.background.canvas }}
    >
      <SettingDetailHeader title="오픈소스 라이선스" />

      <ScrollView
        contentContainerStyle={{ padding: 16, gap: 10, paddingBottom: 36 }}
        showsVerticalScrollIndicator
        indicatorStyle={theme.isDark ? 'white' : 'black'}
      >
        <AppText
          variant="body14"
          color={theme.text.alternative}
          className="mb-1 px-1"
        >
          동리미 앱은 다음과 같은 오픈소스 소프트웨어를 사용하고 있어요.
        </AppText>

        {LICENSES.map((item) => (
          <Card key={item.name}>
            <View className="flex-row items-center justify-between">
              <AppText variant="body15Bold" color={theme.text.strong}>
                {item.name}
              </AppText>
              <View
                className="rounded-full px-2 py-0.5"
                style={{ backgroundColor: theme.brand.weak }}
              >
                <AppText variant="caption12SemiBold" color={theme.brand.strong}>
                  {item.license}
                </AppText>
              </View>
            </View>
            <AppText
              variant="body13"
              color={theme.text.alternative}
              className="mt-1.5"
            >
              {item.description}
            </AppText>
            <TouchableOpacity
              activeOpacity={pressOpacity.icon}
              onPress={() => openUrl(item.licenseUrl, { title: item.name })}
              className="mt-2.5 flex-row items-center gap-1 self-start rounded-lg px-2.5 py-1"
              style={{
                backgroundColor: theme.background.layer2,
                borderRadius: radius.xs,
              }}
            >
              <AppText variant="caption12SemiBold" color={theme.brand.strong}>
                라이선스 전문 보기
              </AppText>
              <Ionicons
                name="open-outline"
                size={12}
                color={theme.brand.strong}
              />
            </TouchableOpacity>
          </Card>
        ))}
      </ScrollView>
    </View>
  )
}
