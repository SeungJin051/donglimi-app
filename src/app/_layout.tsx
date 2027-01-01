import '@/utils/suppressDevWarnings'
import 'react-native-gesture-handler'
import '../../global.css'

import { useEffect, useState } from 'react'

import { BottomSheetModalProvider } from '@gorhom/bottom-sheet'
import { QueryClientProvider } from '@tanstack/react-query'
import { useFonts } from 'expo-font'
import { Stack, useSegments } from 'expo-router'
import * as SplashScreen from 'expo-splash-screen'
import { StatusBar } from 'expo-status-bar'
import { GestureHandlerRootView } from 'react-native-gesture-handler'
import {
  SafeAreaProvider,
  useSafeAreaInsets,
} from 'react-native-safe-area-context'
import Toast from 'react-native-toast-message'

import PretendardBold from '@/assets/fonts/Pretendard-Bold.otf'
import PretendardExtraBold from '@/assets/fonts/Pretendard-ExtraBold.otf'
import PretendardMedium from '@/assets/fonts/Pretendard-Medium.otf'
import PretendardRegular from '@/assets/fonts/Pretendard-Regular.otf'
import PretendardSemiBold from '@/assets/fonts/Pretendard-SemiBold.otf'
import { ErrorBoundary } from '@/components/layout/ErrorBoundary/ErrorBoundary'
import { RefetchOnReconnectBridge } from '@/components/network/RefetchOnReconnectBridge'
import { toastConfig } from '@/components/ui/CustomToast/CustomToast'
import { UpdatePromptModal } from '@/components/update/UpdatePromptModal'
import { WhatsNewModal } from '@/components/update/WhatsNewModal'
import { useAndroidChannel } from '@/hooks/useAndroidChannel'
import { useNotificationResponseLinkAd } from '@/hooks/useNotificationResponseLinkAd'
import { useOnboardingCheck } from '@/hooks/useOnboardingCheck'
import { AdProvider } from '@/providers/AdProvider'
import { InAppBrowserProvider } from '@/providers/InAppBrowserProvider'
import { NetworkProvider } from '@/providers/NetworkProvider'
import { ThemeProvider, useTheme } from '@/theme'
import { queryClient } from '@/utils/queryClient'

SplashScreen.preventAutoHideAsync().catch(() => {})

function AppShell() {
  const { theme, isDark } = useTheme()
  const insets = useSafeAreaInsets()
  const { isReady, isOnboardingComplete } = useOnboardingCheck()
  const segments = useSegments()
  const [splashFallbackReady, setSplashFallbackReady] = useState(false)

  const [fontsLoaded, fontError] = useFonts({
    'Pretendard-Regular': PretendardRegular,
    'Pretendard-Medium': PretendardMedium,
    'Pretendard-SemiBold': PretendardSemiBold,
    'Pretendard-Bold': PretendardBold,
    'Pretendard-ExtraBold': PretendardExtraBold,
  })

  const inOnboarding = segments[0] === 'onboarding'
  const isRouteAligned =
    isOnboardingComplete === null
      ? false
      : isOnboardingComplete
        ? !inOnboarding
        : inOnboarding

  const appReady = isReady && (fontsLoaded || Boolean(fontError))
  const canHideSplash = appReady && (isRouteAligned || splashFallbackReady)

  useAndroidChannel()

  useEffect(() => {
    if (!appReady) return
    const timer = setTimeout(() => setSplashFallbackReady(true), 1500)
    return () => clearTimeout(timer)
  }, [appReady])

  useEffect(() => {
    if (canHideSplash) {
      SplashScreen.hideAsync().catch(() => {})
    }
  }, [canHideSplash])

  return (
    <AdProvider enabled={Boolean(appReady && isOnboardingComplete)}>
      <InAppBrowserProvider>
        <NotificationDeepLinkBridge
          enabled={Boolean(appReady && isOnboardingComplete)}
        />
        <GestureHandlerRootView
          style={{ flex: 1, backgroundColor: theme.background.canvas }}
        >
          <StatusBar style={isDark ? 'light' : 'dark'} />
          <BottomSheetModalProvider>
            <RefetchOnReconnectBridge />
            <Stack
              screenOptions={{
                headerShown: false,
                contentStyle: {
                  backgroundColor: theme.background.canvas,
                },
              }}
            >
              <Stack.Screen name="(tabs)" />
              <Stack.Screen name="onboarding" />
              <Stack.Screen name="notifications/index" />
              <Stack.Screen name="homepage-search/index" />
              <Stack.Screen name="managing-notification-subscriptions/index" />
              <Stack.Screen name="notification-setting/index" />
              <Stack.Screen name="(settings)/open-source-licenses/index" />
              <Stack.Screen name="(settings)/privacy-policy/index" />
              <Stack.Screen name="(settings)/suggestion/index" />
              <Stack.Screen name="(settings)/terms-of-service/index" />
            </Stack>
            <UpdatePromptModal
              enabled={Boolean(appReady && isOnboardingComplete)}
            />
            <WhatsNewModal
              enabled={Boolean(appReady && isOnboardingComplete)}
            />
            <Toast
              config={toastConfig}
              bottomOffset={Math.max(insets.bottom, 12) + 78}
            />
          </BottomSheetModalProvider>
        </GestureHandlerRootView>
      </InAppBrowserProvider>
    </AdProvider>
  )
}

function NotificationDeepLinkBridge({ enabled }: { enabled: boolean }) {
  useNotificationResponseLinkAd(enabled)
  return null
}

export default function RootLayout() {
  return (
    <ErrorBoundary>
      <SafeAreaProvider>
        <ThemeProvider>
          <NetworkProvider>
            <QueryClientProvider client={queryClient}>
              <AppShell />
            </QueryClientProvider>
          </NetworkProvider>
        </ThemeProvider>
      </SafeAreaProvider>
    </ErrorBoundary>
  )
}
