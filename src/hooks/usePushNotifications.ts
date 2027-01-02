import { useCallback } from 'react'

import Constants from 'expo-constants'
import * as Device from 'expo-device'
import * as Notifications from 'expo-notifications'
import { Alert, Linking, Platform } from 'react-native'

// 포그라운드 수신 시에도 배너·사운드가 정상 표시되도록 전역 핸들러 등록
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldPlaySound: true,
    shouldSetBadge: true,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
})

export async function resolveExpoPushToken(): Promise<string | null> {
  try {
    if (!Device.isDevice) return null
    const { status } = await Notifications.getPermissionsAsync()
    if (status !== 'granted') return null

    const constantsTyped = Constants as unknown as {
      easConfig?: { projectId?: string }
      expoConfig?: { extra?: { eas?: { projectId?: string } } }
    }
    const projectId =
      constantsTyped?.easConfig?.projectId ||
      constantsTyped?.expoConfig?.extra?.eas?.projectId

    const tokenResponse = projectId
      ? await Notifications.getExpoPushTokenAsync({ projectId })
      : await Notifications.getExpoPushTokenAsync()

    return tokenResponse?.data ?? null
  } catch {
    return null
  }
}

export function usePushNotifications() {
  const requestPushPermission = useCallback(async () => {
    try {
      if (!Device.isDevice) {
        Alert.alert(
          '실제 기기에서 설정할 수 있어요',
          '푸시 알림 권한은 시뮬레이터에서 동작하지 않아요. 실제 기기에서 설정해 주세요.'
        )
        return false
      }

      const { status: existingStatus, canAskAgain } =
        await Notifications.getPermissionsAsync()
      let finalStatus = existingStatus
      if (existingStatus !== 'granted' && canAskAgain) {
        const { status } = await Notifications.requestPermissionsAsync()
        finalStatus = status
      }

      if (finalStatus !== 'granted') {
        Alert.alert(
          '알림 권한이 필요해요',
          '기기 설정에서 알림 권한을 허용하면 새 공지와 마감 리마인더를 받을 수 있어요.',
          [
            { text: '취소', style: 'cancel' },
            {
              text: '설정 열기',
              onPress: () => {
                Linking.openSettings().catch(() => {})
              },
            },
          ]
        )
        return false
      }

      if (Platform.OS === 'android') {
        await Notifications.setNotificationChannelAsync('default', {
          name: '동리미',
          importance: Notifications.AndroidImportance.MAX,
          vibrationPattern: [0, 250, 250, 250],
        })
      }

      return true
    } catch {
      Alert.alert(
        '알림 권한을 확인하지 못했어요',
        '잠시 후 다시 시도해 주세요.'
      )
      return false
    }
  }, [])

  const getPushToken = useCallback(async (): Promise<string | null> => {
    return resolveExpoPushToken()
  }, [])

  const handleToggleNotification = useCallback(
    async (
      value: boolean,
      setNotificationEnabled: (enabled: boolean) => void
    ) => {
      setNotificationEnabled(value)
      if (value) {
        const ok = await requestPushPermission()
        if (!ok) setNotificationEnabled(false)
      }
    },
    [requestPushPermission]
  )

  return { requestPushPermission, getPushToken, handleToggleNotification }
}
