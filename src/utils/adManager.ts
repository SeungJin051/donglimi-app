/**
 * 동리미 v2.0 광고 노출 규칙
 * - 스크랩·탭 전환 전면 광고 제거 (UX 방해 최소화)
 * - 원문 복귀 전면 광고: 2·4·6…회째(짝수 회차) + 75초 쿨다운 + 일 최대 8회
 * - 피드 탐색 전면 광고: 4·8·12…회째 + 75초 쿨다운 + 일 최대 8회
 * - 지연 프리로드(Show Rate 최적화): 노출 예정 직전에만 전면 광고를 로드해 미노출 폐기율 최소화
 * - 앱 오픈 광고(App Open Ad): 45분 쿨다운 적용
 */

export const MAX_DAILY_INTERSTITIAL_ADS = 8
export const INTERSTITIAL_COOLDOWN_MS = 75 * 1000 // 75초
export const APP_OPEN_COOLDOWN_MS = 45 * 60 * 1000 // 45분
// 원문 열람 중 쿨다운이 끝날 가능성을 고려한 프리로드 선행 여유 시간(25초)
const PRELOAD_COOLDOWN_GRACE_MS = 25 * 1000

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
  return count % 2 === 0
}

/**
 * 공지 원문을 여는 시점에 닫기 후 전면 광고가 노출될 예정인지 판별합니다.
 * (노출 예정 회차에만 지연 프리로드해 AdMob Show Rate 개선)
 */
export function shouldPreloadLinkReturnInterstitial({
  upcomingCount,
  todayCount,
  lastInterstitialAt,
  now = Date.now(),
}: {
  upcomingCount: number
  todayCount: number
  lastInterstitialAt: number
  now?: number
}): boolean {
  if (todayCount >= MAX_DAILY_INTERSTITIAL_ADS) return false
  if (upcomingCount < 2 || upcomingCount % 2 !== 0) return false
  if (
    lastInterstitialAt > 0 &&
    now + PRELOAD_COOLDOWN_GRACE_MS - lastInterstitialAt <
      INTERSTITIAL_COOLDOWN_MS
  ) {
    return false
  }
  return true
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

export function shouldPreloadFeedLoadMoreInterstitial({
  nextCount,
  todayCount,
  lastInterstitialAt,
  now = Date.now(),
}: {
  nextCount: number
  todayCount: number
  lastInterstitialAt: number
  now?: number
}): boolean {
  if (todayCount >= MAX_DAILY_INTERSTITIAL_ADS) return false
  if (nextCount < 3 || nextCount % 4 !== 3) return false
  if (
    lastInterstitialAt > 0 &&
    now + PRELOAD_COOLDOWN_GRACE_MS - lastInterstitialAt <
      INTERSTITIAL_COOLDOWN_MS
  ) {
    return false
  }
  return true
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
