import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react'

import NetInfo, { type NetInfoState } from '@react-native-community/netinfo'
import { AppState } from 'react-native'

import { flushScrapQueue } from '@/utils/scrapSync'

interface NetworkContextValue {
  isOnline: boolean
  isConnected: boolean | null
  isInternetReachable: boolean | null
  checking: boolean
  refresh: () => Promise<boolean>
  retry: () => Promise<boolean>
}

const NetworkContext = createContext<NetworkContextValue>({
  isOnline: true,
  isConnected: true,
  isInternetReachable: true,
  checking: false,
  refresh: async () => true,
  retry: async () => true,
})

function resolveOnline(state: NetInfoState): boolean {
  if (state.isConnected === false) return false
  if (state.isInternetReachable === false) return false
  return true
}

export function NetworkProvider({ children }: { children: React.ReactNode }) {
  const [isConnected, setIsConnected] = useState<boolean | null>(true)
  const [isInternetReachable, setIsInternetReachable] = useState<
    boolean | null
  >(true)
  const [checking, setChecking] = useState<boolean>(true)
  const wasOfflineRef = useRef<boolean>(false)
  const hasFlushedOnStartRef = useRef<boolean>(false)

  const applyNetState = useCallback((state: NetInfoState) => {
    setIsConnected(state.isConnected)
    setIsInternetReachable(state.isInternetReachable)
    setChecking(false)

    const online = resolveOnline(state)
    if (!online) {
      wasOfflineRef.current = true
    } else if (wasOfflineRef.current || !hasFlushedOnStartRef.current) {
      wasOfflineRef.current = false
      hasFlushedOnStartRef.current = true
      void flushScrapQueue()
    }
  }, [])

  const refresh = useCallback(async () => {
    setChecking(true)
    try {
      const state = await NetInfo.fetch()
      applyNetState(state)
      return resolveOnline(state)
    } catch {
      setChecking(false)
      return true
    }
  }, [applyNetState])

  useEffect(() => {
    let mounted = true

    NetInfo.fetch()
      .then((state) => {
        if (mounted) applyNetState(state)
      })
      .catch(() => {
        if (mounted) setChecking(false)
      })

    const unsubscribe = NetInfo.addEventListener((state) => {
      if (mounted) applyNetState(state)
    })

    const appStateSub = AppState.addEventListener('change', (next) => {
      if (next === 'active' && mounted) {
        NetInfo.fetch()
          .then((state) => {
            if (mounted) applyNetState(state)
          })
          .catch(() => {})
      }
    })

    return () => {
      mounted = false
      unsubscribe()
      appStateSub.remove()
    }
  }, [applyNetState])

  const isOnline = useMemo(() => {
    if (isConnected === false) return false
    if (isInternetReachable === false) return false
    return true
  }, [isConnected, isInternetReachable])

  const value = useMemo<NetworkContextValue>(
    () => ({
      isOnline,
      isConnected,
      isInternetReachable,
      checking,
      refresh,
      retry: refresh,
    }),
    [isOnline, isConnected, isInternetReachable, checking, refresh]
  )

  return (
    <NetworkContext.Provider value={value}>{children}</NetworkContext.Provider>
  )
}

export function useNetworkContext() {
  return useContext(NetworkContext)
}
