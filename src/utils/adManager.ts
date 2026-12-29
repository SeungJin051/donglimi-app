/**
 * 동리미 v2.0 광고 노출 규칙
 * - 스크랩·탭 전환 전면 광고 제거 (UX 방해 최소화)
 * - 원문 복귀·피드 탐색 전면 광고에 75초 쿨다운 + 일 최대 8회 적용
 * - 앱 오픈 광고(App Open Ad)에 45분 쿨다운 적용
 */

export const MAX_DAILY_INTERSTITIAL_ADS = 8
export const INTERSTITIAL_COOLDOWN_MS = 75 * 1000 // 75초
export const APP_OPEN_COOLDOWN_MS = 45 * 60 * 1000 // 45분

export interface InterstitialCheckParams {
  count: number
  todayCount: number
  lastInterstitialAt: number
  now?: number
}

export function canShowLinkReturnInterstitial({
  count,
  todayCount,
  lastInterstitialAt,
  now = Date.now(),
}: InterstitialCheckParams): boolean {
  if (todayCount >= MAX_DAILY_INTERSTITIAL_ADS) return false
  if (now - lastInterstitialAt < INTERSTITIAL_COOLDOWN_MS) return false
  if (count < 2) return false
  return count % 3 === 0 || count === 2
}

export function canShowFeedLoadMoreInterstitial({
  count,
  todayCount,
  lastInterstitialAt,
  now = Date.now(),
}: InterstitialCheckParams): boolean {
  if (todayCount >= MAX_DAILY_INTERSTITIAL_ADS) return false
  if (now - lastInterstitialAt < INTERSTITIAL_COOLDOWN_MS) return false
  if (count < 4) return false
  return count % 4 === 0
}

export function canShowAppOpenAd(params: {
  lastAppOpenAt: number
  lastInterstitialAt: number
  now?: number
}): boolean {
  const now = params.now ?? Date.now()
  if (now - params.lastAppOpenAt < APP_OPEN_COOLDOWN_MS) return false
  // 직전에 전면 광고를 봤다면 최소 3분간 앱 오픈 광고 생략
  if (now - params.lastInterstitialAt < 3 * 60 * 1000) return false
  return true
}
