import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'

import { Ionicons } from '@expo/vector-icons'
import * as Clipboard from 'expo-clipboard'
import * as Haptics from 'expo-haptics'
import * as WebBrowser from 'expo-web-browser'
import {
  ActivityIndicator,
  Alert,
  Animated,
  Linking,
  Modal,
  Platform,
  Share,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import Toast from 'react-native-toast-message'
import { WebView as RNWebView, type WebViewProps } from 'react-native-webview'
import type {
  ShouldStartLoadRequest,
  WebViewNavigation,
} from 'react-native-webview/lib/WebViewTypes'

import { toastConfig } from '@/components/ui/CustomToast/CustomToast'
import { AppText, Button, Chip } from '@/components/ui/primitives'
import { useInternetStatus } from '@/hooks/useInternetStatus'
import { useReminderStore } from '@/store/reminderStore'
import { useScheduleStore } from '@/store/scheduleStore'
import { useScrapStore } from '@/store/scrapStore'
import { fontFamily, pressOpacity, radius, useTheme } from '@/theme'
import type { Notice } from '@/types/notice.type'
import { extractDeadlineFromText, parseDateKey, toDateKey } from '@/utils/dDay'
import {
  cancelLocalReminder,
  scheduleLocalReminder,
} from '@/utils/localReminders'
import { applyNoticeScrapDelta, enqueueScrapDelta } from '@/utils/scrapSync'
import {
  devWarn,
  getSafeHostname,
  isAllowedExternalScheme,
  isLibraryDomain,
  sanitizeHttpUrl,
  sanitizeUserText,
} from '@/utils/security'
import { showInfoToast, showSuccessToast } from '@/utils/toastUtils'

function offsetDateKey(delta: number, baseKey?: string): string {
  const base = baseKey ? (parseDateKey(baseKey) ?? new Date()) : new Date()
  const d = new Date(base.getTime())
  d.setHours(0, 0, 0, 0)
  d.setDate(d.getDate() + delta)
  return toDateKey(d)
}

type WebViewHandle = {
  goBack: () => void
  goForward: () => void
  reload: () => void
}

type SafeWebViewProps = WebViewProps & {
  ref?: React.Ref<WebViewHandle>
}

const SafeWebView =
  RNWebView as unknown as React.ComponentType<SafeWebViewProps>

interface InAppBrowserProps {
  visible: boolean
  url: string | null
  initialTitle?: string
  notice?: Notice
  onClose: () => void
}

const ORIGIN_WHITELIST = ['https://*', 'http://lib.deu.ac.kr/*', 'about:blank']

const INJECTED_SCROLL_JS = `
(function() {
  function postSnippet() {
    try {
      if (window.ReactNativeWebView && typeof window.ReactNativeWebView.postMessage === 'function') {
        const bodyText = (document.body && document.body.innerText ? document.body.innerText : '').replace(/\\s+/g, ' ').slice(0, 1500);
        if (bodyText) {
          window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'pageText', text: bodyText }));
        }
      }
    } catch (e) {}
  }
  setTimeout(postSnippet, 450);

  if (window.__donglimiScrollBound) return;
  window.__donglimiScrollBound = true;
  let ticking = false;
  window.addEventListener('scroll', function() {
    if (!ticking) {
      window.requestAnimationFrame(function() {
        const scrollY = window.pageYOffset || document.documentElement.scrollTop || 0;
        if (window.ReactNativeWebView && typeof window.ReactNativeWebView.postMessage === 'function') {
          window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'scroll', scrollY: Number(scrollY) }));
        }
        ticking = false;
      });
      ticking = true;
    }
  }, { passive: true });
})();
true;
`

export default function InAppBrowser({
  visible,
  url,
  initialTitle,
  notice,
  onClose,
}: InAppBrowserProps) {
  const { theme } = useTheme()
  const insets = useSafeAreaInsets()
  const { isOnline } = useInternetStatus()

  const webViewRef = useRef<WebViewHandle>(null)
  const isMutatingScrapRef = useRef(false)
  const [canGoBack, setCanGoBack] = useState(false)
  const [canGoForward, setCanGoForward] = useState(false)
  const [currentUrl, setCurrentUrl] = useState<string | null>(url)
  const [pageTitle, setPageTitle] = useState(initialTitle ?? '')
  const [showActionSheet, setShowActionSheet] = useState(false)
  const [showReminderSheet, setShowReminderSheet] = useState(false)
  const [showDeadlineSheet, setShowDeadlineSheet] = useState(false)
  const [deadlineTitle, setDeadlineTitle] = useState('')
  const [deadlineStart, setDeadlineStart] = useState(() => offsetDateKey(0))
  const [deadlineEnd, setDeadlineEnd] = useState(() => offsetDateKey(7))
  const [autoDetectedDeadline, setAutoDetectedDeadline] = useState(false)
  const [hasError, setHasError] = useState(false)
  const pageBodySnippetRef = useRef('')

  const footerTranslateY = useRef(new Animated.Value(0)).current
  const lastScrollY = useRef(0)

  const isScraped = useScrapStore((s) =>
    notice
      ? s.scraps.some((x) => x.notice.content_hash === notice.content_hash)
      : false
  )
  const addScrap = useScrapStore((s) => s.addScrap)
  const removeScrap = useScrapStore((s) => s.removeScrap)
  const addPersonalSchedule = useScheduleStore((s) => s.addSchedule)

  const reminderKey = notice ? `notice:${notice.content_hash}` : null
  const activeReminder = useReminderStore((s) => {
    if (!reminderKey) return undefined
    const item = s.reminders[reminderKey]
    return item && item.triggerAt > Date.now() ? item : undefined
  })

  useEffect(() => {
    setCurrentUrl(url)
    setPageTitle(initialTitle ?? '')
    setHasError(false)
    setShowActionSheet(false)
    setShowReminderSheet(false)
    setShowDeadlineSheet(false)
    setAutoDetectedDeadline(false)
    pageBodySnippetRef.current = ''
    lastScrollY.current = 0
    footerTranslateY.setValue(0)
  }, [url, initialTitle, visible, footerTranslateY])

  const activeUrl = currentUrl || url
  const hostname = useMemo(() => getSafeHostname(activeUrl), [activeUrl])
  const isHttps = Boolean(activeUrl?.startsWith('https://'))

  const handleGoBack = useCallback(() => {
    if (canGoBack) webViewRef.current?.goBack()
  }, [canGoBack])

  const handleGoForward = useCallback(() => {
    if (canGoForward) webViewRef.current?.goForward()
  }, [canGoForward])

  const handleReload = useCallback(() => {
    setHasError(false)
    webViewRef.current?.reload()
  }, [])

  const handleCopyLink = useCallback(async () => {
    if (!activeUrl) return
    try {
      await Clipboard.setStringAsync(activeUrl)
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(
        () => {}
      )
      showSuccessToast('링크를 복사했어요')
      setShowActionSheet(false)
    } catch {
      showInfoToast('링크 복사에 실패했어요')
    }
  }, [activeUrl])

  const handleOpenInBrowser = useCallback(async () => {
    const safeUrl = sanitizeHttpUrl(activeUrl)
    if (!safeUrl) return
    try {
      await WebBrowser.openBrowserAsync(safeUrl)
      setShowActionSheet(false)
    } catch {
      showInfoToast('외부 브라우저를 열 수 없어요')
    }
  }, [activeUrl])

  const handleShare = useCallback(async () => {
    if (!activeUrl) return
    const displayTitle = pageTitle || initialTitle || '동의대 공지사항'
    try {
      await Share.share(
        Platform.OS === 'android'
          ? { message: `${displayTitle}\n${activeUrl}`, title: displayTitle }
          : { title: displayTitle, message: displayTitle, url: activeUrl }
      )
      setShowActionSheet(false)
    } catch {
      // user dismissed
    }
  }, [activeUrl, pageTitle, initialTitle])

  const handleToggleScrap = useCallback(async () => {
    if (!notice || isMutatingScrapRef.current) return
    isMutatingScrapRef.current = true
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {})
    const removing = isScraped

    if (removing) {
      removeScrap({ notice })
    } else {
      addScrap({ notice })
    }

    const delta: 1 | -1 = removing ? -1 : 1
    try {
      if (!isOnline) {
        await enqueueScrapDelta(notice.content_hash, delta, notice.target_id)
      } else {
        await applyNoticeScrapDelta({
          contentHash: notice.content_hash,
          targetId: notice.target_id,
          delta,
        })
      }
      showSuccessToast(
        removing ? '스크랩에서 삭제했어요' : '내 스크랩에 저장했어요'
      )
    } catch (error) {
      devWarn('[InAppBrowser] scrap sync failed:', error)
      if (removing) {
        addScrap({ notice })
      } else {
        removeScrap({ notice })
      }
      showInfoToast('스크랩을 변경하지 못했어요', '잠시 후 다시 시도해 주세요.')
    } finally {
      isMutatingScrapRef.current = false
    }
  }, [notice, isScraped, addScrap, removeScrap, isOnline])

  const handleScheduleNoticeReminder = useCallback(
    async (hoursFromNow: number, label: string) => {
      if (!notice || !reminderKey) return
      const triggerDate = new Date(Date.now() + hoursFromNow * 60 * 60 * 1000)
      if (hoursFromNow >= 24) {
        triggerDate.setHours(9, 0, 0, 0)
      }
      const result = await scheduleLocalReminder({
        key: reminderKey,
        title: '다시 볼 공지가 있어요',
        body: notice.title,
        triggerDate,
        type: 'notice',
        link: notice.link,
      })
      setShowReminderSheet(false)
      if (result.ok) {
        Haptics.notificationAsync(
          Haptics.NotificationFeedbackType.Success
        ).catch(() => {})
        showSuccessToast(`${label}에 다시 알려드릴게요`)
      } else if (result.reason === 'permission') {
        Alert.alert(
          '알림 권한 필요',
          '기기 설정에서 알림 권한을 허용하면 리마인더를 받을 수 있어요.',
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
      } else {
        showInfoToast(
          '리마인더를 등록하지 못했어요',
          '잠시 후 다시 시도해 주세요.'
        )
      }
    },
    [notice, reminderKey]
  )

  const handleCancelReminder = useCallback(async () => {
    if (!reminderKey) return
    await cancelLocalReminder(reminderKey)
    setShowReminderSheet(false)
    showSuccessToast('리마인더를 취소했어요')
  }, [reminderKey])

  const openDeadlineSheet = useCallback(() => {
    const defaultTitle = sanitizeUserText(
      notice?.title || pageTitle || initialTitle || '',
      60
    )
    const detected =
      extractDeadlineFromText(defaultTitle) ||
      extractDeadlineFromText(pageBodySnippetRef.current)
    setDeadlineTitle(defaultTitle)
    if (detected) {
      setDeadlineStart(detected.startDate)
      setDeadlineEnd(detected.endDate)
      setAutoDetectedDeadline(true)
    } else {
      setDeadlineStart(offsetDateKey(0))
      setDeadlineEnd(offsetDateKey(7))
      setAutoDetectedDeadline(false)
    }
    setShowActionSheet(false)
    setShowDeadlineSheet(true)
  }, [notice?.title, pageTitle, initialTitle])

  const handleSaveDeadline = useCallback(() => {
    const cleaned = sanitizeUserText(deadlineTitle, 60)
    const s = parseDateKey(deadlineStart)
    const e = parseDateKey(deadlineEnd)
    if (!cleaned || !s || !e || e.getTime() < s.getTime()) {
      showInfoToast('날짜를 확인해 주세요', '마감일은 시작일 이후여야 해요.')
      return
    }
    addPersonalSchedule({
      title: cleaned,
      startDate: deadlineStart,
      endDate: deadlineEnd,
      noticeLink: activeUrl ?? notice?.link,
    })
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(
      () => {}
    )
    setShowDeadlineSheet(false)
    showSuccessToast(
      '내 마감 일정에 추가했어요',
      '일정 탭 캘린더에서 바로 확인할 수 있어요.'
    )
  }, [
    deadlineTitle,
    deadlineStart,
    deadlineEnd,
    addPersonalSchedule,
    activeUrl,
    notice?.link,
  ])

  const handleFileDownload = useCallback(
    ({ nativeEvent }: { nativeEvent: { downloadUrl: string } }) => {
      const safeDownload = sanitizeHttpUrl(nativeEvent.downloadUrl)
      if (safeDownload) {
        WebBrowser.openBrowserAsync(safeDownload).catch(() => {})
      }
    },
    []
  )

  const handleError = useCallback(
    (syntheticEvent: { nativeEvent: { url?: string; code?: number } }) => {
      const { url: errorUrl, code } = syntheticEvent.nativeEvent
      if (errorUrl && isLibraryDomain(errorUrl) && code === -1200) {
        return
      }
      setHasError(true)
    },
    []
  )

  const handleHttpError = useCallback(
    (syntheticEvent: {
      nativeEvent: { url?: string; statusCode?: number }
    }) => {
      const { url: errorUrl, statusCode } = syntheticEvent.nativeEvent
      if (!statusCode || statusCode < 400) return
      if (errorUrl && isLibraryDomain(errorUrl)) return
      // 서브 리소스/iframe 404가 정상 로드된 메인 페이지를 가리지 않도록 메인 URL 오류만 처리
      if (!errorUrl || errorUrl === activeUrl || errorUrl === url) {
        setHasError(true)
      }
    },
    [activeUrl, url]
  )

  const handleShouldStartLoad = useCallback(
    (request: ShouldStartLoadRequest): boolean => {
      const { url: requestUrl } = request
      if (!requestUrl) return false
      if (requestUrl === 'about:blank') return true

      // 도서관 도메인은 외부 브라우저로 전환
      if (isLibraryDomain(requestUrl)) {
        if (requestUrl === url) return true
        const safe = sanitizeHttpUrl(requestUrl)
        if (safe) {
          WebBrowser.openBrowserAsync(safe).catch(() => {})
        }
        return false
      }

      // HTTPS만 WebView 내부 허용 (평문 HTTP는 HTTPS 승격 후 외부/재로딩 또는 차단)
      if (requestUrl.startsWith('https://')) {
        return true
      }

      if (requestUrl.startsWith('http://')) {
        const upgraded = sanitizeHttpUrl(requestUrl)
        if (upgraded && upgraded.startsWith('https://')) {
          WebBrowser.openBrowserAsync(upgraded).catch(() => {})
        }
        return false
      }

      // tel:, mailto: 등 허용된 비-HTTP 외부 스킴만 핸드오프 (javascript:, file:, data: 차단)
      if (isAllowedExternalScheme(requestUrl)) {
        Linking.canOpenURL(requestUrl)
          .then((supported) => {
            if (supported) Linking.openURL(requestUrl)
          })
          .catch(() => {})
      }
      return false
    },
    [url]
  )

  const handleMessage = useCallback(
    (event: { nativeEvent: { data: string } }) => {
      try {
        const raw = event.nativeEvent.data
        if (!raw || raw.length > 4096) return
        const data = JSON.parse(raw) as {
          type?: unknown
          scrollY?: unknown
          text?: unknown
        }
        if (data.type === 'pageText' && typeof data.text === 'string') {
          pageBodySnippetRef.current = data.text.slice(0, 1500)
          return
        }
        if (
          data.type === 'scroll' &&
          typeof data.scrollY === 'number' &&
          Number.isFinite(data.scrollY)
        ) {
          const currentScrollY = data.scrollY
          const scrollDiff = currentScrollY - lastScrollY.current
          if (Math.abs(scrollDiff) > 12) {
            if (scrollDiff > 0 && currentScrollY > 140) {
              Animated.timing(footerTranslateY, {
                toValue: 100,
                duration: 200,
                useNativeDriver: true,
              }).start()
            } else if (scrollDiff < 0) {
              Animated.timing(footerTranslateY, {
                toValue: 0,
                duration: 200,
                useNativeDriver: true,
              }).start()
            }
            lastScrollY.current = currentScrollY
          }
        }
      } catch {
        // ignore malformed messages
      }
    },
    [footerTranslateY]
  )

  const handleModalRequestClose = useCallback(() => {
    if (showActionSheet) {
      setShowActionSheet(false)
      return
    }
    if (showReminderSheet) {
      setShowReminderSheet(false)
      return
    }
    if (showDeadlineSheet) {
      setShowDeadlineSheet(false)
      return
    }
    if (canGoBack) {
      webViewRef.current?.goBack()
      return
    }
    onClose()
  }, [
    showActionSheet,
    showReminderSheet,
    showDeadlineSheet,
    canGoBack,
    onClose,
  ])

  if (!url) return null

  return (
    <Modal
      visible={visible}
      animationType="slide"
      onRequestClose={handleModalRequestClose}
      presentationStyle="fullScreen"
      statusBarTranslucent={false}
    >
      <View
        className="flex-1"
        style={{
          backgroundColor: theme.background.layer1,
          paddingTop: insets.top,
        }}
      >
        {/* 헤더 */}
        <View
          className="flex-row items-center justify-between px-4 py-2.5"
          style={{
            backgroundColor: theme.background.layer1,
            borderBottomWidth: 1,
            borderBottomColor: theme.line.normal,
          }}
        >
          <TouchableOpacity
            className="flex-1 pr-3"
            activeOpacity={pressOpacity.row}
            onPress={() => setShowActionSheet(true)}
          >
            <AppText
              variant="body15Bold"
              color={theme.text.strong}
              numberOfLines={1}
            >
              {pageTitle || hostname}
            </AppText>
            <View className="mt-0.5 flex-row items-center gap-1">
              <Ionicons
                name={isHttps ? 'lock-closed' : 'globe-outline'}
                size={11}
                color={theme.text.alternative}
              />
              <AppText
                variant="caption12"
                color={theme.text.alternative}
                numberOfLines={1}
              >
                {hostname}
              </AppText>
            </View>
          </TouchableOpacity>

          <View className="flex-row items-center gap-1">
            {notice && (
              <>
                <TouchableOpacity
                  onPress={openDeadlineSheet}
                  activeOpacity={pressOpacity.icon}
                  className="h-9 w-9 items-center justify-center rounded-full"
                  accessibilityLabel="내 마감 일정에 추가"
                >
                  <Ionicons
                    name="calendar-outline"
                    size={19}
                    color={theme.text.neutral}
                  />
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() => setShowReminderSheet(true)}
                  activeOpacity={pressOpacity.icon}
                  className="h-9 w-9 items-center justify-center rounded-full"
                  style={{
                    backgroundColor: activeReminder
                      ? theme.brand.weak
                      : 'transparent',
                  }}
                  accessibilityLabel="공지 리마인더 설정"
                >
                  <Ionicons
                    name={activeReminder ? 'alarm' : 'alarm-outline'}
                    size={20}
                    color={
                      activeReminder ? theme.brand.normal : theme.text.neutral
                    }
                  />
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={handleToggleScrap}
                  activeOpacity={pressOpacity.icon}
                  className="h-9 w-9 items-center justify-center rounded-full"
                  style={{
                    backgroundColor: isScraped
                      ? theme.brand.weak
                      : 'transparent',
                  }}
                  accessibilityLabel="공지 스크랩"
                >
                  <Ionicons
                    name={isScraped ? 'bookmark' : 'bookmark-outline'}
                    size={20}
                    color={isScraped ? theme.brand.normal : theme.text.neutral}
                  />
                </TouchableOpacity>
              </>
            )}
            <TouchableOpacity
              onPress={onClose}
              activeOpacity={pressOpacity.icon}
              className="h-9 w-9 items-center justify-center rounded-full"
              accessibilityLabel="닫기"
            >
              <Ionicons name="close" size={24} color={theme.text.strong} />
            </TouchableOpacity>
          </View>
        </View>

        {/* 웹뷰 */}
        <View className="flex-1">
          {hasError ? (
            <View
              className="flex-1 items-center justify-center px-8"
              style={{ backgroundColor: theme.background.canvas }}
            >
              <View
                className="mb-4 h-16 w-16 items-center justify-center rounded-full"
                style={{ backgroundColor: theme.status.urgent.bg }}
              >
                <Ionicons
                  name="alert-circle-outline"
                  size={34}
                  color={theme.status.urgent.text}
                />
              </View>
              <AppText
                variant="head18"
                color={theme.text.strong}
                className="text-center"
              >
                페이지를 불러올 수 없어요
              </AppText>
              <AppText
                variant="body14"
                color={theme.text.alternative}
                className="mt-2 text-center"
              >
                학교 페이지 연결이 불안정하거나 보안 인증서 오류예요.{'\n'}
                외부 브라우저로 열어 확인해 보세요.
              </AppText>
              <View className="mt-7 w-full gap-2.5">
                <Button
                  title="외부 브라우저에서 열기"
                  onPress={handleOpenInBrowser}
                  leftIcon="open-outline"
                />
                <Button
                  title="다시 시도"
                  variant="ghost"
                  onPress={handleReload}
                  leftIcon="reload"
                />
              </View>
            </View>
          ) : (
            <SafeWebView
              ref={webViewRef}
              source={{ uri: url }}
              style={{ flex: 1, backgroundColor: theme.background.layer1 }}
              contentInset={{ bottom: 64 }}
              javaScriptEnabled
              domStorageEnabled
              allowFileAccess={false}
              allowUniversalAccessFromFileURLs={false}
              mixedContentMode="never"
              originWhitelist={ORIGIN_WHITELIST}
              onShouldStartLoadWithRequest={handleShouldStartLoad}
              onFileDownload={handleFileDownload}
              onNavigationStateChange={(navState: WebViewNavigation) => {
                setCanGoBack(navState.canGoBack)
                setCanGoForward(navState.canGoForward)
                if (navState.title) setPageTitle(navState.title)
                if (
                  navState.url &&
                  (navState.url.startsWith('https://') ||
                    navState.url.startsWith('http://'))
                ) {
                  setCurrentUrl(navState.url)
                }
              }}
              onError={handleError}
              onHttpError={handleHttpError}
              onMessage={handleMessage}
              injectedJavaScript={INJECTED_SCROLL_JS}
              startInLoadingState
              renderLoading={() => (
                <View
                  className="absolute inset-0 items-center justify-center"
                  style={{ backgroundColor: theme.background.canvas }}
                >
                  <ActivityIndicator size="large" color={theme.brand.normal} />
                </View>
              )}
            />
          )}

          {/* 플로팅 하단 툴바 */}
          <Animated.View
            style={{
              position: 'absolute',
              bottom: 0,
              left: 0,
              right: 0,
              paddingBottom: insets.bottom || 8,
              transform: [{ translateY: footerTranslateY }],
              backgroundColor: theme.background.layer1,
              borderTopWidth: 1,
              borderTopColor: theme.line.normal,
            }}
            className="px-4 pt-2"
          >
            <View className="flex-row items-center justify-between">
              <View className="flex-row items-center gap-1">
                <TouchableOpacity
                  onPress={handleGoBack}
                  disabled={!canGoBack}
                  activeOpacity={pressOpacity.icon}
                  className="h-11 w-11 items-center justify-center rounded-lg"
                >
                  <Ionicons
                    name="chevron-back"
                    size={22}
                    color={canGoBack ? theme.text.strong : theme.text.disable}
                  />
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={handleGoForward}
                  disabled={!canGoForward}
                  activeOpacity={pressOpacity.icon}
                  className="h-11 w-11 items-center justify-center rounded-lg"
                >
                  <Ionicons
                    name="chevron-forward"
                    size={22}
                    color={
                      canGoForward ? theme.text.strong : theme.text.disable
                    }
                  />
                </TouchableOpacity>
              </View>

              <View className="flex-row items-center gap-1">
                <TouchableOpacity
                  onPress={handleShare}
                  activeOpacity={pressOpacity.icon}
                  className="h-11 w-11 items-center justify-center rounded-lg"
                >
                  <Ionicons
                    name="share-outline"
                    size={21}
                    color={theme.text.strong}
                  />
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={handleReload}
                  activeOpacity={pressOpacity.icon}
                  className="h-11 w-11 items-center justify-center rounded-lg"
                >
                  <Ionicons name="reload" size={20} color={theme.text.strong} />
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() => setShowActionSheet(true)}
                  activeOpacity={pressOpacity.icon}
                  className="h-11 w-11 items-center justify-center rounded-lg"
                >
                  <Ionicons
                    name="ellipsis-horizontal"
                    size={20}
                    color={theme.text.strong}
                  />
                </TouchableOpacity>
              </View>
            </View>
          </Animated.View>
        </View>

        {/* 더보기 액션 시트 */}
        {showActionSheet && (
          <View className="absolute inset-0 z-50">
            <TouchableOpacity
              className="flex-1 justify-end"
              activeOpacity={1}
              style={{ backgroundColor: theme.background.overlay }}
              onPress={() => setShowActionSheet(false)}
            >
              <TouchableOpacity
                activeOpacity={1}
                onPress={(e) => e.stopPropagation()}
              >
                <View
                  style={{
                    backgroundColor: theme.background.layer1,
                    borderTopLeftRadius: radius.lg,
                    borderTopRightRadius: radius.lg,
                    paddingBottom: insets.bottom + 24,
                  }}
                  className="px-5 pt-3"
                >
                  <View className="mb-4 items-center">
                    <View
                      className="h-1 w-10 rounded-full"
                      style={{ backgroundColor: theme.line.strong }}
                    />
                  </View>

                  {[
                    {
                      icon: 'calendar-outline' as const,
                      label: '내 마감 일정에 추가',
                      onPress: openDeadlineSheet,
                    },
                    {
                      icon: 'share-outline' as const,
                      label: '공유하기',
                      onPress: handleShare,
                    },
                    {
                      icon: 'copy-outline' as const,
                      label: '링크 복사',
                      onPress: handleCopyLink,
                    },
                    {
                      icon: 'open-outline' as const,
                      label: '외부 브라우저에서 열기',
                      onPress: handleOpenInBrowser,
                    },
                  ].map((item) => (
                    <TouchableOpacity
                      key={item.label}
                      activeOpacity={pressOpacity.row}
                      className="flex-row items-center py-3.5"
                      onPress={item.onPress}
                    >
                      <View
                        className="mr-3.5 h-10 w-10 items-center justify-center rounded-full"
                        style={{ backgroundColor: theme.brand.weak }}
                      >
                        <Ionicons
                          name={item.icon}
                          size={20}
                          color={theme.brand.strong}
                        />
                      </View>
                      <AppText variant="body15Medium" color={theme.text.strong}>
                        {item.label}
                      </AppText>
                    </TouchableOpacity>
                  ))}
                </View>
              </TouchableOpacity>
            </TouchableOpacity>
          </View>
        )}

        {/* 공지 리마인더 시트 */}
        {showReminderSheet && notice && (
          <View className="absolute inset-0 z-50">
            <TouchableOpacity
              className="flex-1 justify-end"
              activeOpacity={1}
              style={{ backgroundColor: theme.background.overlay }}
              onPress={() => setShowReminderSheet(false)}
            >
              <TouchableOpacity
                activeOpacity={1}
                onPress={(e) => e.stopPropagation()}
              >
                <View
                  style={{
                    backgroundColor: theme.background.layer1,
                    borderTopLeftRadius: radius.lg,
                    borderTopRightRadius: radius.lg,
                    paddingBottom: insets.bottom + 24,
                  }}
                  className="px-5 pt-3"
                >
                  <View className="mb-4 items-center">
                    <View
                      className="h-1 w-10 rounded-full"
                      style={{ backgroundColor: theme.line.strong }}
                    />
                  </View>
                  <AppText variant="head18" color={theme.text.strong}>
                    다시 알림 받기
                  </AppText>
                  <AppText
                    variant="body13"
                    color={theme.text.alternative}
                    className="mb-4 mt-1"
                    numberOfLines={2}
                  >
                    {notice.title}
                  </AppText>

                  <View className="gap-2">
                    {[
                      { hours: 3, label: '3시간 뒤' },
                      { hours: 24, label: '내일 오전 9시' },
                      { hours: 72, label: '3일 뒤 오전 9시' },
                    ].map((preset) => (
                      <TouchableOpacity
                        key={preset.label}
                        activeOpacity={pressOpacity.row}
                        onPress={() =>
                          handleScheduleNoticeReminder(
                            preset.hours,
                            preset.label
                          )
                        }
                        className="flex-row items-center justify-between rounded-xl px-4 py-3.5"
                        style={{
                          backgroundColor: theme.background.layer2,
                          borderWidth: 1,
                          borderColor: theme.line.normal,
                        }}
                      >
                        <View className="flex-row items-center gap-2.5">
                          <Ionicons
                            name="alarm-outline"
                            size={18}
                            color={theme.brand.normal}
                          />
                          <AppText
                            variant="body15Medium"
                            color={theme.text.strong}
                          >
                            {preset.label}
                          </AppText>
                        </View>
                        <Ionicons
                          name="chevron-forward"
                          size={18}
                          color={theme.text.alternative}
                        />
                      </TouchableOpacity>
                    ))}
                  </View>

                  {activeReminder && (
                    <View className="mt-3">
                      <Button
                        title="설정된 리마인더 취소"
                        variant="danger"
                        onPress={handleCancelReminder}
                      />
                    </View>
                  )}
                </View>
              </TouchableOpacity>
            </TouchableOpacity>
          </View>
        )}
        {/* 공지 → 내 마감 일정 등록 시트 */}
        {showDeadlineSheet && (
          <View className="absolute inset-0 z-50">
            <TouchableOpacity
              className="flex-1 justify-end"
              activeOpacity={1}
              style={{ backgroundColor: theme.background.overlay }}
              onPress={() => setShowDeadlineSheet(false)}
            >
              <TouchableOpacity
                activeOpacity={1}
                onPress={(e) => e.stopPropagation()}
              >
                <View
                  style={{
                    backgroundColor: theme.background.layer1,
                    borderTopLeftRadius: radius.lg,
                    borderTopRightRadius: radius.lg,
                    paddingBottom: insets.bottom + 20,
                  }}
                  className="gap-4 px-5 pt-3"
                >
                  <View className="items-center">
                    <View
                      className="h-1 w-10 rounded-full"
                      style={{ backgroundColor: theme.line.strong }}
                    />
                  </View>

                  <View>
                    <AppText variant="head18" color={theme.text.strong}>
                      내 마감 일정에 추가
                    </AppText>
                    <AppText
                      variant="caption12"
                      color={theme.text.alternative}
                      className="mt-0.5"
                    >
                      일정 캘린더에서 원문 링크와 함께 관리할 수 있어요
                    </AppText>
                    {autoDetectedDeadline && (
                      <View
                        className="mt-2 flex-row items-center gap-1 self-start rounded-full px-2.5 py-1"
                        style={{ backgroundColor: theme.brand.weak }}
                      >
                        <Ionicons
                          name="sparkles"
                          size={12}
                          color={theme.brand.normal}
                        />
                        <AppText
                          variant="caption12Bold"
                          color={theme.brand.strong}
                        >
                          공지에서 마감일을 자동 감지했어요
                        </AppText>
                      </View>
                    )}
                  </View>

                  <TextInput
                    value={deadlineTitle}
                    onChangeText={setDeadlineTitle}
                    maxLength={60}
                    placeholder="일정 제목"
                    placeholderTextColor={theme.text.alternative}
                    style={{
                      backgroundColor: theme.background.layer2,
                      borderWidth: 1,
                      borderColor: theme.line.strong,
                      borderRadius: radius.sm,
                      paddingHorizontal: 14,
                      height: 44,
                      color: theme.text.strong,
                      fontFamily: fontFamily.medium,
                      fontSize: 14,
                    }}
                  />

                  <View className="gap-2.5">
                    <View className="flex-row items-center justify-between">
                      <AppText variant="body13Bold" color={theme.text.strong}>
                        시작일
                      </AppText>
                      <View className="flex-row items-center gap-1.5">
                        <TouchableOpacity
                          onPress={() =>
                            setDeadlineStart(offsetDateKey(-1, deadlineStart))
                          }
                          className="h-8 w-8 items-center justify-center rounded-lg"
                          style={{ backgroundColor: theme.background.layer2 }}
                        >
                          <Ionicons
                            name="remove"
                            size={16}
                            color={theme.text.strong}
                          />
                        </TouchableOpacity>
                        <AppText
                          variant="body14SemiBold"
                          color={theme.text.strong}
                          tabular
                          className="mx-1"
                        >
                          {deadlineStart}
                        </AppText>
                        <TouchableOpacity
                          onPress={() => {
                            const next = offsetDateKey(1, deadlineStart)
                            setDeadlineStart(next)
                            if (deadlineEnd < next) setDeadlineEnd(next)
                          }}
                          className="h-8 w-8 items-center justify-center rounded-lg"
                          style={{ backgroundColor: theme.background.layer2 }}
                        >
                          <Ionicons
                            name="add"
                            size={16}
                            color={theme.text.strong}
                          />
                        </TouchableOpacity>
                      </View>
                    </View>

                    <View className="flex-row items-center justify-between">
                      <AppText variant="body13Bold" color={theme.text.strong}>
                        마감일
                      </AppText>
                      <View className="flex-row items-center gap-1.5">
                        <TouchableOpacity
                          onPress={() => {
                            const prev = offsetDateKey(-1, deadlineEnd)
                            if (prev >= deadlineStart) setDeadlineEnd(prev)
                          }}
                          className="h-8 w-8 items-center justify-center rounded-lg"
                          style={{ backgroundColor: theme.background.layer2 }}
                        >
                          <Ionicons
                            name="remove"
                            size={16}
                            color={theme.text.strong}
                          />
                        </TouchableOpacity>
                        <AppText
                          variant="body14SemiBold"
                          color={theme.status.urgent.text}
                          tabular
                          className="mx-1"
                        >
                          {deadlineEnd}
                        </AppText>
                        <TouchableOpacity
                          onPress={() =>
                            setDeadlineEnd(offsetDateKey(1, deadlineEnd))
                          }
                          className="h-8 w-8 items-center justify-center rounded-lg"
                          style={{ backgroundColor: theme.background.layer2 }}
                        >
                          <Ionicons
                            name="add"
                            size={16}
                            color={theme.text.strong}
                          />
                        </TouchableOpacity>
                      </View>
                    </View>

                    <View className="flex-row flex-wrap gap-1.5">
                      <Chip
                        label="오늘 마감"
                        tier="badge"
                        onPress={() => setDeadlineEnd(deadlineStart)}
                      />
                      <Chip
                        label="+3일"
                        tier="badge"
                        onPress={() =>
                          setDeadlineEnd(offsetDateKey(3, deadlineStart))
                        }
                      />
                      <Chip
                        label="+7일"
                        tier="badge"
                        onPress={() =>
                          setDeadlineEnd(offsetDateKey(7, deadlineStart))
                        }
                      />
                      <Chip
                        label="+14일"
                        tier="badge"
                        onPress={() =>
                          setDeadlineEnd(offsetDateKey(14, deadlineStart))
                        }
                      />
                    </View>
                  </View>

                  <Button
                    title="내 마감에 저장하기"
                    disabled={!deadlineTitle.trim()}
                    onPress={handleSaveDeadline}
                  />
                </View>
              </TouchableOpacity>
            </TouchableOpacity>
          </View>
        )}

        {/* 모달 최상위 Toast 컨테이너 (루트 Toast는 Modal 뒤에 가려지므로 내부에 별도 배치) */}
        <Toast
          config={toastConfig}
          bottomOffset={Math.max(insets.bottom, 12) + 70}
        />
      </View>
    </Modal>
  )
}
