import { useRefetchOnReconnect } from '@/hooks/useRefetchOnReconnect'

export function RefetchOnReconnectBridge() {
  useRefetchOnReconnect()
  return null
}
