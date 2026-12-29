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
  TouchableOpacity,
  View,
} from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { WebView as RNWebView, type WebViewProps } from 'react-native-webview'
import type {
  ShouldStartLoadRequest,
  WebViewNavigation,
} from 'react-native-webview/lib/WebViewTypes'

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

import { AppText, Button } from '@/components/ui/primitives'
import { useInternetStatus } from '@/hooks/useInternetStatus'
import { useReminderStore } from '@/store/reminderStore'
import { useScrapStore } from '@/store/scrapStore'
import { pressOpacity, radius, useTheme } from '@/theme'
import type { Notice } from '@/types/notice.type'
import {
  cancelLocalReminder,
  scheduleLocalReminder,
} from '@/utils/localReminders'
import { applyNoticeScrapDelta, enqueueScrapDelta } from '@/utils/scrapSync'
import {
  devWarn,
  getSafeHostname,
  isLibraryDomain,
  isSafeExternalUrl,
  sanitizeHttpUrl,
} from '@/utils/security'
import { showInfoToast, showSuccessToast } from '@/utils/toastUtils'

interface InAppBrowserProps {
  visible: boolean
  url: string | null
  initialTitle?: string
  notice?: Notice
  onClose: () => void
}

const ORIGIN_WHITELIST = [
  'https://*',
  'http://*.deu.ac.kr/*',
  'http://deu.ac.kr/*',
]

const INJECTED_SCROLL_JS = `
(function() {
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
  const [canGoBack, setCanGoBack] = useState(false)
  const [canGoForward, setCanGoForward] = useState(false)
  const [pageTitle, setPageTitle] = useState(initialTitle ?? '')
  const [showActionSheet, setShowActionSheet] = useState(false)
  const [showReminderSheet, setShowReminderSheet] = useState(false)
  const [hasError, setHasError] = useState(false)

  const footerTranslateY = useRef(new Animated.Value(0)).current
  const lastScrollY = useRef(0)

  const isScraped = useScrapStore((s) =>
    notice
      ? s.scraps.some((x) => x.notice.content_hash === notice.content_hash)
      : false
  )
  const addScrap = useScrapStore((s) => s.addScrap)
  const removeScrap = useScrapStore((s) => s.removeScrap)

  const reminderKey = notice ? `notice:${notice.content_hash}` : null
  const activeReminder = useReminderStore((s) =>
    reminderKey ? s.reminders[reminderKey] : undefined
  )

  useEffect(() => {
    setPageTitle(initialTitle ?? '')
    setHasError(false)
    setShowActionSheet(false)
    setShowReminderSheet(false)
    lastScrollY.current = 0
    footerTranslateY.setValue(0)
  }, [url, initialTitle, visible, footerTranslateY])

  const hostname = useMemo(() => getSafeHostname(url), [url])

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
    if (!url) return
    try {
      await Clipboard.setStringAsync(url)
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)
      showSuccessToast('링크를 복사했어요')
      setShowActionSheet(false)
    } catch {
      showInfoToast('링크 복사에 실패했어요')
    }
  }, [url])

  const handleOpenInBrowser = useCallback(async () => {
    const safeUrl = sanitizeHttpUrl(url)
    if (!safeUrl) return
    try {
      await WebBrowser.openBrowserAsync(safeUrl)
      setShowActionSheet(false)
    } catch {
      showInfoToast('외부 브라우저를 열 수 없어요')
    }
  }, [url])

  const handleShare = useCallback(async () => {
    if (!url) return
    const displayTitle = pageTitle || initialTitle || '동의대 공지사항'
    try {
      await Share.share(
        Platform.OS === 'android'
          ? { message: `${displayTitle}\n${url}`, title: displayTitle }
          : { title: displayTitle, message: displayTitle, url }
      )
      setShowActionSheet(false)
    } catch {
      // user dismissed
    }
  }, [url, pageTitle, initialTitle])

  const handleToggleScrap = useCallback(async () => {
    if (!notice) return
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium)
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
      showInfoToast('스크랩을 변경하지 못했어요', '잠시 후 다시 시도해주세요.')
    }
  }, [notice, isScraped, addScrap, removeScrap, isOnline])

  const handleScheduleNoticeReminder = useCallback(
    async (hoursFromNow: number, label: string) => {
      if (!notice || !reminderKey) return
      const triggerDate = new Date(Date.now() + hoursFromNow * 60 * 60 * 1000)
      if (hoursFromNow >= 24) {
        triggerDate.setHours(9, 0, 0, 0)
      }
      const created = await scheduleLocalReminder({
        key: reminderKey,
        title: '동리미 공지 리마인더',
        body: notice.title,
        triggerDate,
        type: 'notice',
        link: notice.link,
      })
      setShowReminderSheet(false)
      if (created) {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)
        showSuccessToast(`${label}에 다시 알려드릴게요`)
      } else {
        Alert.alert(
          '알림 권한 필요',
          '기기 설정에서 알림 권한을 허용하면 리마인더를 받을 수 있어요.'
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

  const handleShouldStartLoad = useCallback(
    (request: ShouldStartLoadRequest): boolean => {
      const { url: requestUrl } = request
      if (!requestUrl) return false

      // 도서관 도메인은 외부 브라우저로 전환
      if (isLibraryDomain(requestUrl)) {
        if (requestUrl === url) return true
        const safe = sanitizeHttpUrl(requestUrl)
        if (safe) {
          WebBrowser.openBrowserAsync(safe).catch(() => {})
        }
        return false
      }

      // 안전한 HTTP/HTTPS만 WebView 내 허용
      if (
        requestUrl.startsWith('https://') ||
        (requestUrl.startsWith('http://') &&
          sanitizeHttpUrl(requestUrl) === requestUrl)
      ) {
        return true
      }

      // tel:, mailto: 등 허용된 외부 스킴만 핸드오프 (javascript:, file:, data: 차단)
      if (isSafeExternalUrl(requestUrl)) {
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
        if (!raw || raw.length > 512) return
        const data = JSON.parse(raw) as { type?: unknown; scrollY?: unknown }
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

  if (!url) return null

  return (
    <Modal
      visible={visible}
      animationType="slide"
      onRequestClose={onClose}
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
                name="lock-closed"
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
              }}
              onError={handleError}
              onHttpError={handleError}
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
      </View>
    </Modal>
  )
}
