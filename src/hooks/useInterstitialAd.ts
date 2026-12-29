import { useAds } from '@/providers/AdProvider'

/**
 * 전역 AdProvider에 연결된 안정적인 전면 광고 훅.
 * 모든 메서드가 useCallback으로 메모이즈되어 있어 리스너 재등록 버그가 발생하지 않습니다.
 */
export function useInterstitialAd() {
  return useAds()
}
