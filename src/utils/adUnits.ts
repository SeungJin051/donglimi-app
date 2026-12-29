import Constants from 'expo-constants'
import { Platform } from 'react-native'
import { TestIds } from 'react-native-google-mobile-ads'

type ExtraConfig = {
  EXPO_PUBLIC_IOS_BANNER_AD_UNIT?: string
  EXPO_PUBLIC_ANDROID_BANNER_AD_UNIT?: string
  EXPO_PUBLIC_IOS_INTERSTITIAL_AD_UNIT?: string
  EXPO_PUBLIC_ANDROID_INTERSTITIAL_AD_UNIT?: string
  EXPO_PUBLIC_IOS_APP_OPEN_AD_UNIT?: string
  EXPO_PUBLIC_ANDROID_APP_OPEN_AD_UNIT?: string
}

function getExtra(): ExtraConfig {
  return (Constants.expoConfig?.extra ?? {}) as ExtraConfig
}

export function getBannerAdUnitId(): string | null {
  if (__DEV__) return TestIds.ADAPTIVE_BANNER
  const extra = getExtra()
  const unitId = Platform.select({
    ios: extra.EXPO_PUBLIC_IOS_BANNER_AD_UNIT,
    android: extra.EXPO_PUBLIC_ANDROID_BANNER_AD_UNIT,
  })
  return unitId?.trim() || null
}

export function getInterstitialAdUnitId(): string | null {
  if (__DEV__) return TestIds.INTERSTITIAL
  const extra = getExtra()
  const unitId = Platform.select({
    ios: extra.EXPO_PUBLIC_IOS_INTERSTITIAL_AD_UNIT,
    android: extra.EXPO_PUBLIC_ANDROID_INTERSTITIAL_AD_UNIT,
  })
  return unitId?.trim() || null
}

export function getAppOpenAdUnitId(): string | null {
  if (__DEV__) return TestIds.APP_OPEN
  const extra = getExtra()
  const unitId = Platform.select({
    ios: extra.EXPO_PUBLIC_IOS_APP_OPEN_AD_UNIT,
    android: extra.EXPO_PUBLIC_ANDROID_APP_OPEN_AD_UNIT,
  })
  return unitId?.trim() || null
}
