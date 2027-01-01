import { useCallback, useEffect, useMemo, useRef, useState } from 'react'

import { deleteDoc, doc, serverTimestamp, setDoc } from 'firebase/firestore'

import { requireDb } from '@/config/firebaseConfig'
import {
  NOTIFICATION_KEYWORDS,
  type SelectedKeywords,
} from '@/constants/keyword'
import { usePushNotifications } from '@/hooks/usePushNotifications'
import { useNotificationStore } from '@/store/notificationStore'
import { devWarn } from '@/utils/security'

/**
 * 알림 설정 비즈니스 로직 훅
 * - 화면 진입만으로는 불필요한 Firestore 쓰기/삭제를 발생시키지 않음(비용 최적화)
 * - 알림 ON 토글로 권한을 새로 허용한 직후에도 토큰을 즉시 갱신하여 저장(기존 버그 수정)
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

  const saveSettingsToFirestore = useCallback(
    async (explicitToken?: string | null) => {
      const tokenToUse = explicitToken ?? pushToken ?? (await getPushToken())
      if (!tokenToUse) return

      if (tokenToUse !== pushToken) {
        setPushToken(tokenToUse)
      }

      const firestoreDb = requireDb()
      const docRef = doc(firestoreDb, 'device_tokens', tokenToUse)

      if (!notificationEnabled) {
        try {
          await deleteDoc(docRef)
        } catch (err) {
          devWarn('[useNotificationSettings] deleteDoc failed:', err)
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
      } catch (err) {
        devWarn('[useNotificationSettings] setDoc failed:', err)
      }
    },
    [
      pushToken,
      getPushToken,
      notificationEnabled,
      selectedKeywordsArray,
      selectedDepartments,
      selectedDepartment,
    ]
  )

  useEffect(() => {
    saveSettingsRef.current = () => saveSettingsToFirestore()
  }, [saveSettingsToFirestore])

  // 사용자가 실제로 설정을 변경한 경우에만 600ms 디바운스로 Firestore 동기화
  useEffect(() => {
    if (!hasUserMutatedRef.current) return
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
    },
    [setSelectedKeywordsArray]
  )

  const handleDepartmentUpdate = useCallback(
    (newSelectedDepartments: string[]) => {
      hasUserMutatedRef.current = true
      setSelectedDepartment(newSelectedDepartments[0] || null)
    },
    [setSelectedDepartment]
  )

  const handleKeywordRemove = useCallback(
    (keywordKey: string) => {
      hasUserMutatedRef.current = true
      toggleKeyword(keywordKey)
    },
    [toggleKeyword]
  )

  const handleDepartmentRemove = useCallback(
    (departmentName: string) => {
      if (selectedDepartment === departmentName) {
        hasUserMutatedRef.current = true
        setSelectedDepartment(null)
      }
    },
    [selectedDepartment, setSelectedDepartment]
  )

  const handleNotificationToggle = useCallback(
    async (value: boolean) => {
      hasUserMutatedRef.current = true
      await handleToggleNotification(value, setNotificationEnabled)
      if (value) {
        const freshToken = await getPushToken()
        if (freshToken) {
          setPushToken(freshToken)
        }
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
