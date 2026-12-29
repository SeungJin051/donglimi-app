import { useEffect, useState } from 'react'

import { useOnboarding } from '@/hooks/useOnboarding'
import { useAdStore } from '@/store/adStore'
import { useReminderStore } from '@/store/reminderStore'
import { devLog } from '@/utils/security'

export function useOnboardingCheck() {
  const { isOnboardingComplete } = useOnboarding()
  const hasHydrated = useAdStore((s) => s._hasHydrated)
  const [hydrationTimeout, setHydrationTimeout] = useState(false)

  useEffect(() => {
    const timer = setTimeout(() => {
      setHydrationTimeout(true)
    }, 5000)

    return () => clearTimeout(timer)
  }, [])

  const isStoreReady = hasHydrated || hydrationTimeout

  useEffect(() => {
    if (!isStoreReady || isOnboardingComplete === null) return

    devLog('[useOnboardingCheck] ready, syncing daily ad counters & reminders')
    const adState = useAdStore.getState()
    adState.resetIfDateChanged()
    adState.resetLinkCount()
    useReminderStore.getState().pruneExpired()
  }, [isStoreReady, isOnboardingComplete])

  return {
    isReady: isStoreReady && isOnboardingComplete !== null,
    isOnboardingComplete,
  }
}
