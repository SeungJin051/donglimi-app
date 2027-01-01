import React, { useCallback, useMemo, useRef } from 'react'

import { Ionicons } from '@expo/vector-icons'
import { TouchableOpacity, View } from 'react-native'

import { AppText } from '@/components/ui/primitives'
import { useInternetStatus } from '@/hooks/useInternetStatus'
import { useInAppBrowser } from '@/providers/InAppBrowserProvider'
import { matchInterestKeywords, useKeywordStore } from '@/store/keywordStore'
import { useReadNoticeStore } from '@/store/readNoticeStore'
import { useScrapStore } from '@/store/scrapStore'
import { pressOpacity, useTheme } from '@/theme'
import { Notice } from '@/types/notice.type'
import { getRelativeOrFormattedDate } from '@/utils/dateUtils'
import { getDepartmentTone } from '@/utils/departmentStyles'
import { hapticMedium } from '@/utils/haptics'
import { applyNoticeScrapDelta, enqueueScrapDelta } from '@/utils/scrapSync'
import { devWarn } from '@/utils/security'
import { showInfoToast, showSuccessToast } from '@/utils/toastUtils'

interface NoticeContentProps {
  item: Notice
}

export const NoticeContent = React.memo(function NoticeContent({
  item,
}: NoticeContentProps) {
  const { theme } = useTheme()
  const { isOnline } = useInternetStatus()
  const { openNotice } = useInAppBrowser()
  const isMutatingScrapRef = useRef(false)

  // 원자적 셀렉터: 해당 아이템의 스크랩·읽음 상태가 바뀔 때만 리렌더
  const isScraped = useScrapStore((s) =>
    s.scraps.some((x) => x.notice.content_hash === item.content_hash)
  )
  const isRead = useReadNoticeStore((s) =>
    s.readHashes.includes(item.content_hash)
  )
  const keywords = useKeywordStore((s) => s.keywords)
  const matchedKeywords = useMemo(
    () => matchInterestKeywords(item.title, keywords),
    [item.title, keywords]
  )

  const departmentTone = useMemo(
    () => getDepartmentTone(item.department, theme),
    [item.department, theme]
  )
  const formattedDate = useMemo(
    () => getRelativeOrFormattedDate(item.saved_at),
    [item.saved_at]
  )
  const hasFooterMeta =
    (item.tags && item.tags.length > 0) || item.scrap_count > 0

  const handleToggleScrap = useCallback(
    async (action: 'add' | 'remove') => {
      if (isMutatingScrapRef.current) return
      isMutatingScrapRef.current = true
      hapticMedium()

      const { addScrap, removeScrap } = useScrapStore.getState()
      const delta: 1 | -1 = action === 'add' ? 1 : -1

      // 낙관적 UI 업데이트
      if (action === 'add') {
        addScrap({ notice: item })
      } else {
        removeScrap({ notice: item })
      }

      try {
        if (!isOnline) {
          await enqueueScrapDelta(item.content_hash, delta, item.target_id)
        } else {
          await applyNoticeScrapDelta({
            contentHash: item.content_hash,
            targetId: item.target_id,
            delta,
          })
        }
        showSuccessToast(
          action === 'add'
            ? '내 스크랩에 추가했어요'
            : '내 스크랩에서 삭제했어요'
        )
      } catch (error) {
        devWarn('[NoticeContent] scrap update failed:', error)
        if (action === 'add') {
          removeScrap({ notice: item })
        } else {
          addScrap({ notice: item })
        }
        showInfoToast(
          action === 'add'
            ? '스크랩을 추가하지 못했어요'
            : '스크랩을 삭제하지 못했어요',
          '일시적인 오류예요. 잠시 후 다시 시도해 주세요.'
        )
      } finally {
        isMutatingScrapRef.current = false
      }
    },
    [item, isOnline]
  )

  const handleAddScrap = useCallback(
    () => void handleToggleScrap('add'),
    [handleToggleScrap]
  )
  const handleRemoveScrap = useCallback(
    () => void handleToggleScrap('remove'),
    [handleToggleScrap]
  )

  const handleOpen = useCallback(() => {
    openNotice(item, { trackAdOnClose: true })
  }, [openNotice, item])

  return (
    <TouchableOpacity
      activeOpacity={pressOpacity.row}
      onPress={handleOpen}
      className="px-5 py-4"
      style={{
        backgroundColor: theme.background.canvas,
        borderBottomWidth: 1,
        borderBottomColor: theme.line.neutral,
      }}
    >
      {/* 상단 메타: 학과 컬러 배지 + 날짜 + 읽음 + 원탭 스크랩 */}
      <View className="mb-2 flex-row items-center justify-between">
        <View className="flex-1 flex-row items-center gap-2 pr-3">
          <View
            className="rounded-full px-2.5 py-0.5"
            style={{ backgroundColor: departmentTone.bg }}
          >
            <AppText
              variant="caption12"
              color={departmentTone.text}
              numberOfLines={1}
            >
              {item.department || '일반공지'}
            </AppText>
          </View>
          {matchedKeywords.length > 0 && (
            <View
              className="rounded-full px-2 py-0.5"
              style={{ backgroundColor: theme.brand.weak }}
            >
              <AppText
                variant="caption12Bold"
                color={theme.brand.strong}
                numberOfLines={1}
              >
                #{matchedKeywords[0]}
              </AppText>
            </View>
          )}
          {formattedDate ? (
            <AppText variant="caption12" color={theme.text.alternative} tabular>
              {formattedDate}
            </AppText>
          ) : null}
          {isRead && (
            <AppText variant="caption12" color={theme.text.disable}>
              · 읽음
            </AppText>
          )}
        </View>

        <TouchableOpacity
          onPress={isScraped ? handleRemoveScrap : handleAddScrap}
          activeOpacity={pressOpacity.icon}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          accessibilityLabel={isScraped ? '스크랩 해제' : '스크랩 추가'}
        >
          <Ionicons
            name={isScraped ? 'bookmark' : 'bookmark-outline'}
            size={18}
            color={isScraped ? theme.brand.normal : theme.text.disable}
          />
        </TouchableOpacity>
      </View>

      {/* 제목 */}
      <AppText
        variant={isRead ? 'body15' : 'body15Bold'}
        color={isRead ? theme.text.alternative : theme.text.strong}
        numberOfLines={2}
      >
        {item.title}
      </AppText>

      {/* 하단 메타 (태그 / 스크랩 수가 있을 때만 최소 노출) */}
      {hasFooterMeta && (
        <View className="mt-2 flex-row items-center justify-between">
          <View className="flex-1 pr-2">
            {item.tags && item.tags.length > 0 ? (
              <AppText
                variant="caption12"
                color={theme.text.disable}
                numberOfLines={1}
              >
                {item.tags
                  .slice(0, 2)
                  .map((t) => `#${t}`)
                  .join(' ')}
              </AppText>
            ) : null}
          </View>

          {item.scrap_count > 0 && (
            <View className="flex-row items-center gap-1">
              <Ionicons name="bookmark" size={11} color={theme.text.disable} />
              <AppText
                variant="caption12"
                color={theme.text.alternative}
                tabular
              >
                {item.scrap_count}
              </AppText>
            </View>
          )}
        </View>
      )}
    </TouchableOpacity>
  )
})
