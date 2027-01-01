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
        className="px-5 py-4"
        style={{
          backgroundColor: theme.background.canvas,
          borderBottomWidth: 1,
          borderBottomColor: theme.line.neutral,
        }}
      >
        <View
          className="overflow-hidden"
          style={{
            backgroundColor: theme.background.layer2,
            borderRadius: radius.md,
          }}
        >
          <View className="flex-row items-center justify-between px-3.5 pb-1 pt-2.5">
            <AppText variant="caption10Bold" color={theme.text.alternative}>
              AD
            </AppText>
            <AppText variant="caption12" color={theme.text.disable}>
              스폰서
            </AppText>
          </View>
          <View className="items-center justify-center pb-2.5 pt-1">
            <BannerAd
              ref={bannerRef}
              unitId={adUnitId}
              size={BannerAdSize.MEDIUM_RECTANGLE}
              requestOptions={{
                requestNonPersonalizedAdsOnly: false,
              }}
              onAdFailedToLoad={(error) => {
                devWarn(
                  '[CenterAdCard] inline MREC load failed:',
                  error.message
                )
                setHasError(true)
              }}
            />
          </View>
        </View>
      </View>
    )
  }

  return (
    <View
      className="items-center justify-center overflow-hidden py-2"
      style={{
        backgroundColor: theme.background.canvas,
        borderTopWidth: 1,
        borderBottomWidth: 1,
        borderColor: theme.line.neutral,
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
