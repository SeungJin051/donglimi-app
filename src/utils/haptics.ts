import * as Haptics from 'expo-haptics'

/**
 * 시뮬레이터·미지원 기기에서도 예외를 던지지 않는 안전한 햅틱 피드백 유틸리티
 */
export function hapticSelection(): void {
  Haptics.selectionAsync().catch(() => {})
}

export function hapticLight(): void {
  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {})
}

export function hapticMedium(): void {
  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {})
}

export function hapticSuccess(): void {
  Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(
    () => {}
  )
}

export function hapticWarning(): void {
  Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(
    () => {}
  )
}
