import React, { useRef, useState } from 'react'

import { Platform, View } from 'react-native'
import {
  BannerAd,
  BannerAdSize,
  useForeground,
} from 'react-native-google-mobile-ads'

import { AppText } from '@/components/ui/primitives'
import { radius, useTheme } from '@/theme'
import { getBannerAdUnitId } from '@/utils/adUnits'
import { devWarn } from '@/utils/security'

interface CenterAdCardProps {
  variant?: 'compact' | 'inline-card'
}

export const CenterAdCard = React.memo(function CenterAdCard({
  variant = 'compact',
}: CenterAdCardProps) {
  const { theme } = useTheme()
  const bannerRef = useRef<BannerAd>(null)
  const [hasError, setHasError] = useState(false)
  const adUnitId = getBannerAdUnitId()

  useForeground(() => {
    if (Platform.OS === 'ios' && adUnitId && !hasError) {
      bannerRef.current?.load()
    }
  })

  if (!adUnitId || hasError) {
    return null
  }

  if (variant === 'inline-card') {
    return (
      <View
        className="mx-4 mb-3 overflow-hidden"
        style={{
          backgroundColor: theme.background.layer1,
          borderWidth: 1,
          borderColor: theme.line.normal,
          borderRadius: radius.md,
        }}
      >
        <View
          className="flex-row items-center justify-between px-3.5 py-2"
          style={{
            borderBottomWidth: 1,
            borderBottomColor: theme.line.neutral,
          }}
        >
          <View
            className="rounded px-1.5 py-0.5"
            style={{ backgroundColor: theme.background.layer3 }}
          >
            <AppText variant="caption10Bold" color={theme.text.alternative}>
              AD
            </AppText>
          </View>
          <AppText variant="caption12" color={theme.text.disable}>
            스폰서
          </AppText>
        </View>
        <View className="items-center justify-center py-2.5">
          <BannerAd
            ref={bannerRef}
            unitId={adUnitId}
            size={BannerAdSize.MEDIUM_RECTANGLE}
            requestOptions={{
              requestNonPersonalizedAdsOnly: false,
            }}
            onAdFailedToLoad={(error) => {
              devWarn('[CenterAdCard] inline MREC load failed:', error.message)
              setHasError(true)
            }}
          />
        </View>
      </View>
    )
  }

  return (
    <View
      className="items-center justify-center py-1.5"
      style={{
        backgroundColor: theme.background.canvas,
        borderBottomWidth: 1,
        borderBottomColor: theme.line.neutral,
      }}
    >
      <BannerAd
        ref={bannerRef}
        unitId={adUnitId}
        size={BannerAdSize.ANCHORED_ADAPTIVE_BANNER}
        requestOptions={{
          requestNonPersonalizedAdsOnly: false,
        }}
        onAdFailedToLoad={(error) => {
          devWarn('[CenterAdCard] compact banner load failed:', error.message)
          setHasError(true)
        }}
      />
    </View>
  )
})
