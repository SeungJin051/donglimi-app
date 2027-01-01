import { Linking, Platform } from 'react-native'

import { sanitizeStoreUrl } from '@/utils/security'
import { showInfoToast } from '@/utils/toastUtils'

export const IOS_APP_STORE_ID = '6754769898'
export const ANDROID_PACKAGE_NAME = 'com.seungjin051.donglimiapp'

export const DEFAULT_IOS_STORE_URL = `https://apps.apple.com/app/id${IOS_APP_STORE_ID}`
export const DEFAULT_IOS_REVIEW_URL = `${DEFAULT_IOS_STORE_URL}?action=write-review`
export const DEFAULT_ANDROID_STORE_URL = `https://play.google.com/store/apps/details?id=${ANDROID_PACKAGE_NAME}`
export const DEFAULT_ANDROID_MARKET_URL = `market://details?id=${ANDROID_PACKAGE_NAME}`

export async function openStorePage(overrideUrl?: string | null) {
  const validatedOverride = sanitizeStoreUrl(overrideUrl)
  const url =
    validatedOverride ||
    (Platform.OS === 'ios' ? DEFAULT_IOS_STORE_URL : DEFAULT_ANDROID_STORE_URL)

  try {
    if (Platform.OS === 'android' && !validatedOverride) {
      const canMarket = await Linking.canOpenURL(DEFAULT_ANDROID_MARKET_URL)
      if (canMarket) {
        await Linking.openURL(DEFAULT_ANDROID_MARKET_URL)
        return
      }
    }
    await Linking.openURL(url)
  } catch {
    showInfoToast('스토어 페이지를 열지 못했어요')
  }
}

export async function openStoreReview() {
  try {
    if (Platform.OS === 'ios') {
      await Linking.openURL(DEFAULT_IOS_REVIEW_URL)
      return
    }
    const canMarket = await Linking.canOpenURL(DEFAULT_ANDROID_MARKET_URL)
    if (canMarket) {
      await Linking.openURL(DEFAULT_ANDROID_MARKET_URL)
      return
    }
    await Linking.openURL(DEFAULT_ANDROID_STORE_URL)
  } catch {
    showInfoToast('스토어 리뷰 화면을 열지 못했어요')
  }
}
