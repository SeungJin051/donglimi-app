import 'react-native-gesture-handler'
import '../../global.css'

import { useEffect } from 'react'

import { BottomSheetModalProvider } from '@gorhom/bottom-sheet'
import { QueryClientProvider } from '@tanstack/react-query'
import { useFonts } from 'expo-font'
import { Drawer } from 'expo-router/drawer'
import * as SplashScreen from 'expo-splash-screen'
import { StatusBar } from 'expo-status-bar'
import { GestureHandlerRootView } from 'react-native-gesture-handler'
import { SafeAreaProvider } from 'react-native-safe-area-context'
import Toast from 'react-native-toast-message'

import PretendardBold from '@/assets/fonts/Pretendard-Bold.otf'
import PretendardExtraBold from '@/assets/fonts/Pretendard-ExtraBold.otf'
import PretendardMedium from '@/assets/fonts/Pretendard-Medium.otf'
import PretendardRegular from '@/assets/fonts/Pretendard-Regular.otf'
import PretendardSemiBold from '@/assets/fonts/Pretendard-SemiBold.otf'
import { ErrorBoundary } from '@/components/layout/ErrorBoundary/ErrorBoundary'
import HomeDrawer from '@/components/layout/HomeDrawer/HomeDrawer'
import { RefetchOnReconnectBridge } from '@/components/network/RefetchOnReconnectBridge'
import { toastConfig } from '@/components/ui/CustomToast/CustomToast'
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
  const { isReady, isOnboardingComplete } = useOnboardingCheck()

  const [fontsLoaded, fontError] = useFonts({
    'Pretendard-Regular': PretendardRegular,
    'Pretendard-Medium': PretendardMedium,
    'Pretendard-SemiBold': PretendardSemiBold,
    'Pretendard-Bold': PretendardBold,
    'Pretendard-ExtraBold': PretendardExtraBold,
  })

  const appReady = isReady && (fontsLoaded || Boolean(fontError))

  useAndroidChannel()

  useEffect(() => {
    if (appReady) {
      SplashScreen.hideAsync().catch(() => {})
    }
  }, [appReady])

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
            <Drawer
              drawerContent={(props) => <HomeDrawer {...props} />}
              screenOptions={{
                headerShown: false,
                swipeEnabled: false,
                drawerStyle: {
                  backgroundColor: theme.background.layer1,
                  width: '82%',
                },
              }}
            >
              <Drawer.Screen
                name="(tabs)"
                options={{ drawerLabel: '홈', title: '홈' }}
              />
            </Drawer>
            <Toast config={toastConfig} />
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
