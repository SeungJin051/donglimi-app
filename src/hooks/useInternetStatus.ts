import { useNetworkContext } from '@/providers/NetworkProvider'

/**
 * 전역 NetworkProvider에서 온라인 상태를 O(1)로 구독합니다.
 * 더 이상 컴포넌트마다 NetInfo 리스너나 HTTP 핑을 중복 생성하지 않습니다.
 */
export function useInternetStatus() {
  return useNetworkContext()
}
