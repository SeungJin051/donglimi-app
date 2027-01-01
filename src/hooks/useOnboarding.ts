import { useEffect, useState } from 'react'

import AsyncStorage from '@react-native-async-storage/async-storage'
import { useRouter, useSegments } from 'expo-router'

import { devWarn } from '@/utils/security'

// AsyncStorage 키
const ONBOARDING_KEY = 'hasSeenOnboarding'

// Android 등에서 router.replace 후 루트 리마운트 시 AsyncStorage 지연을 보완 (모듈 변수는 리마운트 후에도 유지됨)
let justCompletedOnboarding = false
const completionListeners = new Set<() => void>()

export function setJustCompletedOnboarding() {
  justCompletedOnboarding = true
  completionListeners.forEach((listener) => listener())
}

export function useOnboarding() {
  const [isOnboardingComplete, setIsOnboardingComplete] = useState<
    boolean | null
  >(null)
  const router = useRouter()
  const segments = useSegments()

  // 온보딩 완료 이벤트 즉시 반영 (AsyncStorage 왕복 전 리다이렉트 레이스 방지)
  useEffect(() => {
    const onCompleted = () => {
      justCompletedOnboarding = false
      setIsOnboardingComplete(true)
    }
    completionListeners.add(onCompleted)
    return () => {
      completionListeners.delete(onCompleted)
    }
  }, [])

  // 온보딩 완료 여부 체크
  useEffect(() => {
    const checkOnboarding = async () => {
      try {
        if (justCompletedOnboarding) {
          justCompletedOnboarding = false
          setIsOnboardingComplete(true)
          return
        }
        const value = await AsyncStorage.getItem(ONBOARDING_KEY)
        setIsOnboardingComplete(value === 'true')
      } catch (error) {
        devWarn('[useOnboarding] status check failed:', error)
        setIsOnboardingComplete(false)
      }
    }

    checkOnboarding()
  }, [])

  // 온보딩 완료 여부에 따라 라우팅
  useEffect(() => {
    let cancelled = false

    const handleRouting = async () => {
      if (isOnboardingComplete === null) return // 로딩 중

      const inOnboarding = segments[0] === 'onboarding'
      const inTabs = segments[0] === '(tabs)'

      // (tabs)로 이동하려는 경우 AsyncStorage를 다시 체크
      if (inTabs && !isOnboardingComplete) {
        const value = await AsyncStorage.getItem(ONBOARDING_KEY)
        if (cancelled) return
        if (value === 'true') {
          setIsOnboardingComplete(true)
          return
        }
      }

      if (cancelled) return

      if (!isOnboardingComplete && !inOnboarding) {
        // 온보딩 미완료 상태이고 온보딩 화면이 아니면 온보딩으로 이동
        router.replace('/onboarding')
      } else if (isOnboardingComplete && inOnboarding) {
        // 온보딩 완료 상태인데 온보딩 화면에 있으면 메인으로 이동
        router.replace('/(tabs)')
      }
    }

    void handleRouting()
    return () => {
      cancelled = true
    }
  }, [isOnboardingComplete, segments, router])

  return { isOnboardingComplete }
}
