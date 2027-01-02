import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react'

import * as WebBrowser from 'expo-web-browser'

import InAppBrowser from '@/components/ui/InAppBrowser/InAppBrowser'
import { useAds } from '@/providers/AdProvider'
import { useReadNoticeStore } from '@/store/readNoticeStore'
import type { Notice } from '@/types/notice.type'
import { isLibraryDomain, sanitizeHttpUrl } from '@/utils/security'
import { showInfoToast } from '@/utils/toastUtils'

export interface OpenBrowserOptions {
  title?: string
  notice?: Notice
  trackAdOnClose?: boolean
  onClose?: () => void
}

interface InAppBrowserContextValue {
  openUrl: (rawUrl: string, options?: OpenBrowserOptions) => void
  openNotice: (notice: Notice, options?: { trackAdOnClose?: boolean }) => void
  close: () => void
}

const InAppBrowserContext = createContext<InAppBrowserContextValue>({
  openUrl: () => {},
  openNotice: () => {},
  close: () => {},
})

export function InAppBrowserProvider({
  children,
}: {
  children: React.ReactNode
}) {
  const {
    preloadInterstitialIfNeeded,
    trackLinkOpenAndMaybeShowAd,
    setSuppressAppOpen,
  } = useAds()
  const markRead = useReadNoticeStore((s) => s.markRead)

  const [visible, setVisible] = useState(false)
  const [url, setUrl] = useState<string | null>(null)
  const [title, setTitle] = useState<string | undefined>(undefined)
  const [activeNotice, setActiveNotice] = useState<Notice | undefined>(
    undefined
  )
  const trackAdOnCloseRef = useRef(false)
  const onCloseCallbackRef = useRef<(() => void) | undefined>(undefined)
  const suppressResetTimerRef = useRef<ReturnType<typeof setTimeout> | null>(
    null
  )

  useEffect(() => {
    return () => {
      if (suppressResetTimerRef.current) {
        clearTimeout(suppressResetTimerRef.current)
      }
    }
  }, [])

  const openUrl = useCallback(
    (rawUrl: string, options?: OpenBrowserOptions) => {
      const safeUrl = sanitizeHttpUrl(rawUrl)
      if (!safeUrl) {
        showInfoToast('열 수 없는 링크예요', '올바른 웹 주소가 아닙니다.')
        return
      }

      if (options?.notice?.content_hash) {
        markRead(options.notice.content_hash)
      }

      // 원문 닫기 시 전면 광고가 뜰 차례(짝수 회차)라면 열람 시작 시점에 지연 프리로드 (Show Rate 최적화)
      if (options?.trackAdOnClose) {
        preloadInterstitialIfNeeded('link-open')
      }

      // 도서관 사이트(lib.deu.ac.kr)는 레거시 SSL 이슈로 외부 브라우저로 바로 열기
      if (isLibraryDomain(safeUrl)) {
        setSuppressAppOpen(true)
        WebBrowser.openBrowserAsync(safeUrl)
          .catch(() => {
            showInfoToast('브라우저를 열지 못했어요')
          })
          .finally(() => {
            if (suppressResetTimerRef.current) {
              clearTimeout(suppressResetTimerRef.current)
            }
            suppressResetTimerRef.current = setTimeout(() => {
              suppressResetTimerRef.current = null
              setSuppressAppOpen(false)
            }, 1500)
            options?.onClose?.()
            if (options?.trackAdOnClose) {
              trackLinkOpenAndMaybeShowAd(450)
            }
          })
        return
      }

      setUrl(safeUrl)
      setTitle(options?.title ?? options?.notice?.title)
      setActiveNotice(options?.notice)
      trackAdOnCloseRef.current = Boolean(options?.trackAdOnClose)
      onCloseCallbackRef.current = options?.onClose
      setSuppressAppOpen(true)
      setVisible(true)
    },
    [
      markRead,
      preloadInterstitialIfNeeded,
      setSuppressAppOpen,
      trackLinkOpenAndMaybeShowAd,
    ]
  )

  const openNotice = useCallback(
    (notice: Notice, options?: { trackAdOnClose?: boolean }) => {
      openUrl(notice.link, {
        title: notice.title,
        notice,
        trackAdOnClose: options?.trackAdOnClose ?? true,
      })
    },
    [openUrl]
  )

  const close = useCallback(() => {
    setVisible(false)
    setSuppressAppOpen(false)
    const shouldTrackAd = trackAdOnCloseRef.current
    const cb = onCloseCallbackRef.current
    trackAdOnCloseRef.current = false
    onCloseCallbackRef.current = undefined

    if (cb) cb()
    if (shouldTrackAd) {
      trackLinkOpenAndMaybeShowAd(450)
    }
  }, [setSuppressAppOpen, trackLinkOpenAndMaybeShowAd])

  const value = useMemo<InAppBrowserContextValue>(
    () => ({ openUrl, openNotice, close }),
    [openUrl, openNotice, close]
  )

  return (
    <InAppBrowserContext.Provider value={value}>
      {children}
      <InAppBrowser
        visible={visible}
        url={url}
        initialTitle={title}
        notice={activeNotice}
        onClose={close}
      />
    </InAppBrowserContext.Provider>
  )
}

export function useInAppBrowser() {
  return useContext(InAppBrowserContext)
}
