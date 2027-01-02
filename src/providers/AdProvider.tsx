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
  MAX_DAILY_INTERSTITIAL_ADS,
  shouldPreloadFeedLoadMoreInterstitial,
  shouldPreloadLinkReturnInterstitial,
} from '@/utils/adManager'
import { getAppOpenAdUnitId, getInterstitialAdUnitId } from '@/utils/adUnits'
import { devLog, devWarn } from '@/utils/security'

interface AdContextValue {
  showAd: () => boolean
  preloadInterstitialIfNeeded: (trigger: 'link-open' | 'feed-load') => void
  trackLinkOpenAndMaybeShowAd: (delayMs?: number) => void
  trackFeedLoadMoreAndMaybeShowAd: (delayMs?: number) => void
  setSuppressAppOpen: (suppressed: boolean) => void
}

const AdContext = createContext<AdContextValue>({
  showAd: () => false,
  preloadInterstitialIfNeeded: () => {},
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
  const interstitialLoadingRef = useRef(false)
  const pendingPreloadRef = useRef(false)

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
  const pendingShowTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const hasInitializedRef = useRef(false)
  const isMountedRef = useRef(true)
  const cleanupsRef = useRef<(() => void)[]>([])

  const setSuppressAppOpen = useCallback((suppressed: boolean) => {
    suppressAppOpenRef.current = suppressed
  }, [])

  // 언마운트 시 모든 리스너·타이머 정리
  useEffect(() => {
    isMountedRef.current = true
    return () => {
      isMountedRef.current = false
      if (appOpenRetryTimerRef.current) {
        clearTimeout(appOpenRetryTimerRef.current)
      }
      if (pendingShowTimerRef.current) {
        clearTimeout(pendingShowTimerRef.current)
      }
      cleanupsRef.current.forEach((fn) => fn())
      cleanupsRef.current = []
    }
  }, [])

  // 온보딩 완료(enabled=true) 이후 1회만 SDK 초기화 + Interstitial & AppOpen 프리로드
  useEffect(() => {
    if (!enabled || hasInitializedRef.current) return
    hasInitializedRef.current = true

    const initAds = async () => {
      try {
        await mobileAds().initialize()
        if (!isMountedRef.current) return

        // 1) Interstitial Ad 인스턴스만 준비 (Show Rate 최적화를 위해 앱 시작 시 무조건 선로딩하지 않음)
        const interstitialUnitId = getInterstitialAdUnitId()
        if (interstitialUnitId) {
          const ad = InterstitialAd.createForAdRequest(interstitialUnitId, {
            requestNonPersonalizedAdsOnly: false,
          })
          interstitialRef.current = ad

          const unsubLoaded = ad.addAdEventListener(AdEventType.LOADED, () => {
            interstitialLoadedRef.current = true
            interstitialLoadingRef.current = false
            devLog('[AdProvider] Interstitial loaded')
          })

          const unsubOpened = ad.addAdEventListener(AdEventType.OPENED, () => {
            isAdPresentingRef.current = true
            interstitialLoadedRef.current = false
            interstitialLoadingRef.current = false
            useAdStore.getState().recordInterstitialShown()
            if (Platform.OS === 'ios') {
              StatusBar.setHidden(true)
            }
          })

          const unsubClosed = ad.addAdEventListener(AdEventType.CLOSED, () => {
            isAdPresentingRef.current = false
            interstitialLoadedRef.current = false
            interstitialLoadingRef.current = false
            if (Platform.OS === 'ios') {
              StatusBar.setHidden(false)
            }
          })

          const unsubError = ad.addAdEventListener(
            AdEventType.ERROR,
            (error) => {
              interstitialLoadedRef.current = false
              interstitialLoadingRef.current = false
              devWarn('[AdProvider] Interstitial error:', error.message)
            }
          )

          cleanupsRef.current.push(
            unsubLoaded,
            unsubOpened,
            unsubClosed,
            unsubError
          )

          // SDK 초기화 도중 이미 프리로드 요청이 들어와 있었다면 즉시 1회 로드
          if (pendingPreloadRef.current) {
            pendingPreloadRef.current = false
            interstitialLoadingRef.current = true
            try {
              ad.load()
            } catch {
              interstitialLoadingRef.current = false
            }
          }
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
                if (appOpenRetryTimerRef.current) {
                  clearTimeout(appOpenRetryTimerRef.current)
                }
                appOpenRetryTimerRef.current = setTimeout(() => {
                  if (!isMountedRef.current) return
                  try {
                    openAd.load()
                  } catch {
                    // ignore
                  }
                }, backoffMs)
              }
            }
          )

          cleanupsRef.current.push(
            unsubLoaded,
            unsubOpened,
            unsubClosed,
            unsubError
          )
          openAd.load()
        }
      } catch (error) {
        hasInitializedRef.current = false
        devWarn('[AdProvider] AdMob init failed:', error)
      }
    }

    void initAds()
  }, [enabled])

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
          Promise.resolve(openAd.show()).catch((error) => {
            appOpenLoadedRef.current = false
            devWarn('[AdProvider] AppOpen show failed:', error)
          })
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

  const triggerInterstitialLoad = useCallback(() => {
    if (
      !enabled ||
      isAdPresentingRef.current ||
      interstitialLoadedRef.current ||
      interstitialLoadingRef.current
    ) {
      return
    }
    const store = useAdStore.getState()
    store.resetIfDateChanged()
    if (useAdStore.getState().todayAdCount >= MAX_DAILY_INTERSTITIAL_ADS) {
      return
    }

    const ad = interstitialRef.current
    if (!ad) {
      // SDK 초기화 완료 직후 1회 로드되도록 예약
      pendingPreloadRef.current = true
      return
    }

    interstitialLoadingRef.current = true
    try {
      ad.load()
    } catch {
      interstitialLoadingRef.current = false
    }
  }, [enabled])

  const preloadInterstitialIfNeeded = useCallback(
    (trigger: 'link-open' | 'feed-load') => {
      if (!enabled) return
      const store = useAdStore.getState()
      store.resetIfDateChanged()
      const {
        todayAdCount,
        lastInterstitialAt,
        linkOpenCount,
        homeFeedLoadMoreCount,
      } = useAdStore.getState()

      if (trigger === 'link-open') {
        if (
          shouldPreloadLinkReturnInterstitial({
            upcomingCount: linkOpenCount + 1,
            todayCount: todayAdCount,
            lastInterstitialAt,
          })
        ) {
          triggerInterstitialLoad()
        }
        return
      }

      if (
        shouldPreloadFeedLoadMoreInterstitial({
          nextCount: homeFeedLoadMoreCount,
          todayCount: todayAdCount,
          lastInterstitialAt,
        })
      ) {
        triggerInterstitialLoad()
      }
    },
    [enabled, triggerInterstitialLoad]
  )

  const showAd = useCallback((): boolean => {
    if (!enabled || isAdPresentingRef.current) return false
    const ad = interstitialRef.current
    if (!ad) return false

    if (!interstitialLoadedRef.current) {
      // 로드되지 않았을 때는 일일 한도를 차감하지 않고 조용히 생략
      return false
    }

    try {
      Promise.resolve(ad.show()).catch((error) => {
        devWarn('[AdProvider] Interstitial show failed:', error)
        interstitialLoadedRef.current = false
      })
      return true
    } catch (error) {
      devWarn('[AdProvider] Interstitial show failed:', error)
      interstitialLoadedRef.current = false
      return false
    }
  }, [enabled])

  const scheduleShowAd = useCallback(
    (delayMs: number) => {
      if (pendingShowTimerRef.current) {
        clearTimeout(pendingShowTimerRef.current)
      }
      pendingShowTimerRef.current = setTimeout(() => {
        pendingShowTimerRef.current = null
        if (!isMountedRef.current) return
        showAd()
      }, delayMs)
    },
    [showAd]
  )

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
        scheduleShowAd(delayMs)
      }
    },
    [enabled, scheduleShowAd]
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
        scheduleShowAd(delayMs)
      } else if (
        shouldPreloadFeedLoadMoreInterstitial({
          nextCount,
          todayCount: todayAdCount,
          lastInterstitialAt,
        })
      ) {
        // 다음 페이지(4·8·12회째) 노출 직전에 미리 1회만 지연 프리로드
        triggerInterstitialLoad()
      }
    },
    [enabled, scheduleShowAd, triggerInterstitialLoad]
  )

  const value = useMemo<AdContextValue>(
    () => ({
      showAd,
      preloadInterstitialIfNeeded,
      trackLinkOpenAndMaybeShowAd,
      trackFeedLoadMoreAndMaybeShowAd,
      setSuppressAppOpen,
    }),
    [
      showAd,
      preloadInterstitialIfNeeded,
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
