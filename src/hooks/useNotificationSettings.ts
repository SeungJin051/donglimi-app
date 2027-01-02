import { useCallback, useEffect, useMemo, useRef, useState } from 'react'

import { deleteDoc, doc, serverTimestamp, setDoc } from 'firebase/firestore'

import { requireDb } from '@/config/firebaseConfig'
import {
  NOTIFICATION_KEYWORDS,
  type SelectedKeywords,
} from '@/constants/keyword'
import { usePushNotifications } from '@/hooks/usePushNotifications'
import { useNotificationStore } from '@/store/notificationStore'
import { hapticSelection } from '@/utils/haptics'
import { devWarn } from '@/utils/security'
import { showInfoToast, showSuccessToast } from '@/utils/toastUtils'

type SyncedSettingsSnapshot = {
  notificationEnabled: boolean
  selectedKeywords: string[]
  selectedDepartment: string | null
}

/**
 * 알림 설정 비즈니스 로직 훅
 * - 화면 진입만으로는 불필요한 Firestore 쓰기/삭제를 발생시키지 않음(비용 최적화)
 * - 알림 ON 토글로 권한을 새로 허용한 직후에도 토큰을 즉시 갱신하여 저장
 * - 변경 시 즉각적인 피드백 토스트를 제공하고, Firestore 동기화 실패 시 이전 상태로 롤백 + 안내
 */
export function useNotificationSettings() {
  const { getPushToken, handleToggleNotification } = usePushNotifications()

  const selectedKeywordsArray = useNotificationStore((s) => s.selectedKeywords)
  const selectedDepartment = useNotificationStore((s) => s.selectedDepartment)
  const notificationEnabled = useNotificationStore((s) => s.notificationEnabled)
  const toggleKeyword = useNotificationStore((s) => s.toggleKeyword)
  const setSelectedKeywordsArray = useNotificationStore(
    (s) => s.setSelectedKeywords
  )
  const setSelectedDepartment = useNotificationStore(
    (s) => s.setSelectedDepartment
  )
  const setNotificationEnabled = useNotificationStore(
    (s) => s.setNotificationEnabled
  )

  const [pushToken, setPushToken] = useState<string | null>(null)
  const hasUserMutatedRef = useRef(false)
  const pendingSyncRef = useRef(false)
  const isRollingBackRef = useRef(false)
  const lastSyncedRef = useRef<SyncedSettingsSnapshot>({
    notificationEnabled,
    selectedKeywords: [...selectedKeywordsArray],
    selectedDepartment,
  })
  const saveSettingsRef = useRef<() => Promise<void>>(async () => {})

  useEffect(() => {
    let mounted = true
    getPushToken().then((token) => {
      if (mounted) setPushToken(token)
    })
    return () => {
      mounted = false
    }
  }, [getPushToken])

  const selectedKeywords: SelectedKeywords = useMemo(() => {
    return selectedKeywordsArray.reduce((acc, key) => {
      if (key in NOTIFICATION_KEYWORDS) {
        acc[key as keyof typeof NOTIFICATION_KEYWORDS] = true
      }
      return acc
    }, {} as SelectedKeywords)
  }, [selectedKeywordsArray])

  const selectedDepartments = useMemo(() => {
    return selectedDepartment ? [selectedDepartment] : []
  }, [selectedDepartment])

  const rollbackToLastSynced = useCallback(() => {
    const prev = lastSyncedRef.current
    isRollingBackRef.current = true
    setNotificationEnabled(prev.notificationEnabled)
    setSelectedKeywordsArray([...prev.selectedKeywords])
    setSelectedDepartment(prev.selectedDepartment)
    showInfoToast(
      '알림 설정을 저장하지 못했어요',
      '네트워크 상태를 확인한 뒤 다시 시도해 주세요.'
    )
  }, [setNotificationEnabled, setSelectedKeywordsArray, setSelectedDepartment])

  const saveSettingsToFirestore = useCallback(
    async (explicitToken?: string | null) => {
      const tokenToUse = explicitToken ?? pushToken ?? (await getPushToken())
      if (!tokenToUse) {
        if (notificationEnabled) {
          rollbackToLastSynced()
        }
        return
      }

      if (tokenToUse !== pushToken) {
        setPushToken(tokenToUse)
      }

      const firestoreDb = requireDb()
      const docRef = doc(firestoreDb, 'device_tokens', tokenToUse)

      if (!notificationEnabled) {
        try {
          await deleteDoc(docRef)
          lastSyncedRef.current = {
            notificationEnabled: false,
            selectedKeywords: [...selectedKeywordsArray],
            selectedDepartment,
          }
        } catch (err) {
          devWarn('[useNotificationSettings] deleteDoc failed:', err)
          rollbackToLastSynced()
        }
        return
      }

      const keywordTopics = selectedKeywordsArray
        .filter((key): key is keyof typeof NOTIFICATION_KEYWORDS =>
          Object.prototype.hasOwnProperty.call(NOTIFICATION_KEYWORDS, key)
        )
        .map((key) => NOTIFICATION_KEYWORDS[key].title)

      const merged = Array.from(
        new Set([...selectedDepartments, ...keywordTopics])
      )

      try {
        await setDoc(
          docRef,
          {
            token: tokenToUse,
            subscribed_topics: merged,
            user_department: selectedDepartment || null,
            notification_enabled: true,
            updated_at: serverTimestamp(),
          },
          { merge: true }
        )
        lastSyncedRef.current = {
          notificationEnabled: true,
          selectedKeywords: [...selectedKeywordsArray],
          selectedDepartment,
        }
      } catch (err) {
        devWarn('[useNotificationSettings] setDoc failed:', err)
        rollbackToLastSynced()
      }
    },
    [
      pushToken,
      getPushToken,
      notificationEnabled,
      selectedKeywordsArray,
      selectedDepartments,
      selectedDepartment,
      rollbackToLastSynced,
    ]
  )

  useEffect(() => {
    saveSettingsRef.current = () => saveSettingsToFirestore()
  }, [saveSettingsToFirestore])

  // 사용자가 실제로 설정을 변경한 경우에만 600ms 디바운스로 Firestore 동기화
  useEffect(() => {
    if (!hasUserMutatedRef.current) return
    if (isRollingBackRef.current) {
      isRollingBackRef.current = false
      return
    }
    pendingSyncRef.current = true
    const timer = setTimeout(() => {
      pendingSyncRef.current = false
      void saveSettingsToFirestore()
    }, 600)
    return () => clearTimeout(timer)
  }, [
    notificationEnabled,
    selectedKeywordsArray,
    selectedDepartment,
    saveSettingsToFirestore,
  ])

  // 600ms 이내 화면을 벗어나도 미저장 변경사항을 즉시 Firestore에 플러시
  useEffect(() => {
    return () => {
      if (pendingSyncRef.current) {
        pendingSyncRef.current = false
        void saveSettingsRef.current()
      }
    }
  }, [])

  const handleKeywordUpdate = useCallback(
    (newSelectedKeywords: SelectedKeywords) => {
      hasUserMutatedRef.current = true
      const keywordsArray = Object.keys(newSelectedKeywords).filter(
        (key) => newSelectedKeywords[key as keyof typeof NOTIFICATION_KEYWORDS]
      )
      setSelectedKeywordsArray(keywordsArray)
      showSuccessToast('실시간 푸시 키워드를 저장했어요')
    },
    [setSelectedKeywordsArray]
  )

  const handleDepartmentUpdate = useCallback(
    (newSelectedDepartments: string[]) => {
      hasUserMutatedRef.current = true
      const nextDept = newSelectedDepartments[0] || null
      setSelectedDepartment(nextDept)
      showSuccessToast(
        nextDept
          ? `'${nextDept}' 공지 알림을 설정했어요`
          : '학과 공지 알림을 해제했어요'
      )
    },
    [setSelectedDepartment]
  )

  const handleKeywordRemove = useCallback(
    (keywordKey: string) => {
      hasUserMutatedRef.current = true
      hapticSelection()
      toggleKeyword(keywordKey)
      showSuccessToast('키워드 알림을 해제했어요')
    },
    [toggleKeyword]
  )

  const handleDepartmentRemove = useCallback(
    (departmentName: string) => {
      if (selectedDepartment === departmentName) {
        hasUserMutatedRef.current = true
        hapticSelection()
        setSelectedDepartment(null)
        showSuccessToast('학과 공지 알림을 해제했어요')
      }
    },
    [selectedDepartment, setSelectedDepartment]
  )

  const handleNotificationToggle = useCallback(
    async (value: boolean) => {
      hasUserMutatedRef.current = true
      await handleToggleNotification(value, setNotificationEnabled)
      const isNowEnabled = useNotificationStore.getState().notificationEnabled
      if (value) {
        if (isNowEnabled) {
          showSuccessToast('공지 푸시 알림을 켰어요')
          const freshToken = await getPushToken()
          if (freshToken) {
            setPushToken(freshToken)
          }
        }
      } else {
        showInfoToast('공지 푸시 알림을 껐어요')
      }
    },
    [handleToggleNotification, setNotificationEnabled, getPushToken]
  )

  return {
    selectedKeywords,
    selectedKeywordsArray,
    selectedDepartment,
    selectedDepartments,
    notificationEnabled,
    handleNotificationToggle,
    handleKeywordUpdate,
    handleDepartmentUpdate,
    handleKeywordRemove,
    handleDepartmentRemove,
    pushToken,
    saveSettingsToFirestore,
  }
}
