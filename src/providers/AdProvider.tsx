import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
} from 'react'

import { AppState, Platform, StatusBar } from 'react-native'
import mobileAds, {
  AdEventType,
  AppOpenAd,
  InterstitialAd,
} from 'react-native-google-mobile-ads'

import { useAdStore } from '@/store/adStore'
import {
  canShowAppOpenAd,
  canShowFeedLoadMoreInterstitial,
  canShowLinkReturnInterstitial,
} from '@/utils/adManager'
import { getAppOpenAdUnitId, getInterstitialAdUnitId } from '@/utils/adUnits'
import { devLog, devWarn } from '@/utils/security'

interface AdContextValue {
  showAd: () => boolean
  trackLinkOpenAndMaybeShowAd: (delayMs?: number) => void
  trackFeedLoadMoreAndMaybeShowAd: (delayMs?: number) => void
  setSuppressAppOpen: (suppressed: boolean) => void
}

const AdContext = createContext<AdContextValue>({
  showAd: () => false,
  trackLinkOpenAndMaybeShowAd: () => {},
  trackFeedLoadMoreAndMaybeShowAd: () => {},
  setSuppressAppOpen: () => {},
})

const MAX_RETRY_ATTEMPTS = 3

export function AdProvider({
  enabled,
  children,
}: {
  enabled: boolean
  children: React.ReactNode
}) {
  const interstitialRef = useRef<InterstitialAd | null>(null)
  const interstitialLoadedRef = useRef(false)
  const interstitialRetryCountRef = useRef(0)
  const interstitialRetryTimerRef = useRef<ReturnType<
    typeof setTimeout
  > | null>(null)

  const appOpenRef = useRef<AppOpenAd | null>(null)
  const appOpenLoadedRef = useRef(false)
  const appOpenRetryCountRef = useRef(0)
  const appOpenRetryTimerRef = useRef<ReturnType<typeof setTimeout> | null>(
    null
  )

  const isAdPresentingRef = useRef(false)
  const suppressAppOpenRef = useRef(false)
  const appStateRef = useRef(AppState.currentState)
  const backgroundedAtRef = useRef<number | null>(null)

  const setSuppressAppOpen = useCallback((suppressed: boolean) => {
    suppressAppOpenRef.current = suppressed
  }, [])

  // SDK 1회 초기화 + Interstitial & AppOpen 프리로드
  useEffect(() => {
    let isMounted = true
    const cleanups: (() => void)[] = []

    const initAds = async () => {
      try {
        await mobileAds().initialize()
        if (!isMounted) return

        // 1) Interstitial Ad 설정
        const interstitialUnitId = getInterstitialAdUnitId()
        if (interstitialUnitId) {
          const ad = InterstitialAd.createForAdRequest(interstitialUnitId, {
            requestNonPersonalizedAdsOnly: false,
          })
          interstitialRef.current = ad

          const unsubLoaded = ad.addAdEventListener(AdEventType.LOADED, () => {
            interstitialLoadedRef.current = true
            interstitialRetryCountRef.current = 0
            devLog('[AdProvider] Interstitial loaded')
          })

          const unsubOpened = ad.addAdEventListener(AdEventType.OPENED, () => {
            isAdPresentingRef.current = true
            interstitialLoadedRef.current = false
            useAdStore.getState().recordInterstitialShown()
            if (Platform.OS === 'ios') {
              StatusBar.setHidden(true)
            }
          })

          const unsubClosed = ad.addAdEventListener(AdEventType.CLOSED, () => {
            isAdPresentingRef.current = false
            interstitialLoadedRef.current = false
            if (Platform.OS === 'ios') {
              StatusBar.setHidden(false)
            }
            try {
              ad.load()
            } catch {
              // ignore
            }
          })

          const unsubError = ad.addAdEventListener(
            AdEventType.ERROR,
            (error) => {
              interstitialLoadedRef.current = false
              devWarn('[AdProvider] Interstitial error:', error.message)
              if (interstitialRetryCountRef.current < MAX_RETRY_ATTEMPTS) {
                interstitialRetryCountRef.current += 1
                const backoffMs =
                  10_000 * 2 ** (interstitialRetryCountRef.current - 1)
                interstitialRetryTimerRef.current = setTimeout(() => {
                  try {
                    ad.load()
                  } catch {
                    // ignore
                  }
                }, backoffMs)
              }
            }
          )

          cleanups.push(unsubLoaded, unsubOpened, unsubClosed, unsubError)
          ad.load()
        }

        // 2) App Open Ad 설정 (환경변수 미설정 시 운영에서 안전하게 비활성)
        const appOpenUnitId = getAppOpenAdUnitId()
        if (appOpenUnitId) {
          const openAd = AppOpenAd.createForAdRequest(appOpenUnitId, {
            requestNonPersonalizedAdsOnly: false,
          })
          appOpenRef.current = openAd

          const unsubLoaded = openAd.addAdEventListener(
            AdEventType.LOADED,
            () => {
              appOpenLoadedRef.current = true
              appOpenRetryCountRef.current = 0
              devLog('[AdProvider] AppOpen loaded')
            }
          )

          const unsubOpened = openAd.addAdEventListener(
            AdEventType.OPENED,
            () => {
              isAdPresentingRef.current = true
              appOpenLoadedRef.current = false
              useAdStore.getState().recordAppOpenShown()
            }
          )

          const unsubClosed = openAd.addAdEventListener(
            AdEventType.CLOSED,
            () => {
              isAdPresentingRef.current = false
              appOpenLoadedRef.current = false
              try {
                openAd.load()
              } catch {
                // ignore
              }
            }
          )

          const unsubError = openAd.addAdEventListener(
            AdEventType.ERROR,
            (error) => {
              appOpenLoadedRef.current = false
              devWarn('[AdProvider] AppOpen error:', error.message)
              if (appOpenRetryCountRef.current < MAX_RETRY_ATTEMPTS) {
                appOpenRetryCountRef.current += 1
                const backoffMs =
                  15_000 * 2 ** (appOpenRetryCountRef.current - 1)
                appOpenRetryTimerRef.current = setTimeout(() => {
                  try {
                    openAd.load()
                  } catch {
                    // ignore
                  }
                }, backoffMs)
              }
            }
          )

          cleanups.push(unsubLoaded, unsubOpened, unsubClosed, unsubError)
          openAd.load()
        }
      } catch (error) {
        devWarn('[AdProvider] AdMob init failed:', error)
      }
    }

    initAds()

    return () => {
      isMounted = false
      if (interstitialRetryTimerRef.current) {
        clearTimeout(interstitialRetryTimerRef.current)
      }
      if (appOpenRetryTimerRef.current) {
        clearTimeout(appOpenRetryTimerRef.current)
      }
      cleanups.forEach((fn) => fn())
    }
  }, [])

  // 백그라운드 → 포그라운드 복귀 시 App Open Ad 노출 (45분 쿨다운)
  useEffect(() => {
    const sub = AppState.addEventListener('change', (nextState) => {
      const prevState = appStateRef.current
      appStateRef.current = nextState

      if (nextState === 'background') {
        backgroundedAtRef.current = Date.now()
        return
      }

      if (prevState === 'background' && nextState === 'active') {
        useAdStore.getState().resetIfDateChanged()

        const awayDurationMs = backgroundedAtRef.current
          ? Date.now() - backgroundedAtRef.current
          : 0
        backgroundedAtRef.current = null

        // 최소 10초 이상 백그라운드에 있다 복귀한 경우에만 App Open Ad 검사
        if (
          !enabled ||
          suppressAppOpenRef.current ||
          isAdPresentingRef.current ||
          awayDurationMs < 10_000
        ) {
          return
        }

        const { lastAppOpenAt, lastInterstitialAt } = useAdStore.getState()
        if (!canShowAppOpenAd({ lastAppOpenAt, lastInterstitialAt })) {
          return
        }

        const openAd = appOpenRef.current
        if (openAd && appOpenLoadedRef.current) {
          try {
            openAd.show()
          } catch (error) {
            devWarn('[AdProvider] AppOpen show failed:', error)
          }
        } else if (openAd) {
          try {
            openAd.load()
          } catch {
            // ignore
          }
        }
      }
    })

    return () => sub.remove()
  }, [enabled])

  const showAd = useCallback((): boolean => {
    if (!enabled || isAdPresentingRef.current) return false
    const ad = interstitialRef.current
    if (!ad) return false

    if (!interstitialLoadedRef.current) {
      // 로드되지 않았을 때는 일일 한도를 차감하지 않고 재로드만 시도
      try {
        ad.load()
      } catch {
        // ignore
      }
      return false
    }

    try {
      ad.show()
      return true
    } catch (error) {
      devWarn('[AdProvider] Interstitial show failed:', error)
      interstitialLoadedRef.current = false
      return false
    }
  }, [enabled])

  const trackLinkOpenAndMaybeShowAd = useCallback(
    (delayMs = 450) => {
      if (!enabled) return
      const store = useAdStore.getState()
      store.resetIfDateChanged()
      const nextCount = store.incrementLinkCount()
      const { todayAdCount, lastInterstitialAt } = useAdStore.getState()

      if (
        canShowLinkReturnInterstitial({
          count: nextCount,
          todayCount: todayAdCount,
          lastInterstitialAt,
        })
      ) {
        setTimeout(() => {
          showAd()
        }, delayMs)
      }
    },
    [enabled, showAd]
  )

  const trackFeedLoadMoreAndMaybeShowAd = useCallback(
    (delayMs = 400) => {
      if (!enabled) return
      const store = useAdStore.getState()
      store.resetIfDateChanged()
      const nextCount = store.incrementHomeFeedLoadMoreCount()
      const { todayAdCount, lastInterstitialAt } = useAdStore.getState()

      if (
        canShowFeedLoadMoreInterstitial({
          count: nextCount,
          todayCount: todayAdCount,
          lastInterstitialAt,
        })
      ) {
        setTimeout(() => {
          showAd()
        }, delayMs)
      }
    },
    [enabled, showAd]
  )

  const value = useMemo<AdContextValue>(
    () => ({
      showAd,
      trackLinkOpenAndMaybeShowAd,
      trackFeedLoadMoreAndMaybeShowAd,
      setSuppressAppOpen,
    }),
    [
      showAd,
      trackLinkOpenAndMaybeShowAd,
      trackFeedLoadMoreAndMaybeShowAd,
      setSuppressAppOpen,
    ]
  )

  return <AdContext.Provider value={value}>{children}</AdContext.Provider>
}

export function useAds() {
  return useContext(AdContext)
}
