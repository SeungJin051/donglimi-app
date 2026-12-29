import React, { useCallback, useRef } from 'react'

import { Ionicons } from '@expo/vector-icons'
import * as Haptics from 'expo-haptics'
import { TouchableOpacity, View } from 'react-native'
import Swipeable, {
  SwipeableMethods,
} from 'react-native-gesture-handler/ReanimatedSwipeable'

import { AppText } from '@/components/ui/primitives'
import RightSwipeActions from '@/components/ui/RightSwipeActions/RightSwipeActions'
import { useInternetStatus } from '@/hooks/useInternetStatus'
import { useInAppBrowser } from '@/providers/InAppBrowserProvider'
import { useReadNoticeStore } from '@/store/readNoticeStore'
import { useScrapStore } from '@/store/scrapStore'
import { pressOpacity, radius, useTheme } from '@/theme'
import { Notice } from '@/types/notice.type'
import { getRelativeOrFormattedDate } from '@/utils/dateUtils'
import { getDepartmentTone } from '@/utils/departmentStyles'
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
  const swipeableRef = useRef<SwipeableMethods>(null)

  // 원자적 셀렉터: 해당 아이템의 스크랩·읽음 상태가 바뀔 때만 리렌더
  const isScraped = useScrapStore((s) =>
    s.scraps.some((x) => x.notice.content_hash === item.content_hash)
  )
  const isRead = useReadNoticeStore((s) =>
    s.readHashes.includes(item.content_hash)
  )

  const departmentTone = getDepartmentTone(item.department, theme)
  const formattedDate = getRelativeOrFormattedDate(item.saved_at)

  const handleToggleScrap = useCallback(
    async (action: 'add' | 'remove') => {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {})
      swipeableRef.current?.close()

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
          '일시적인 오류예요. 잠시 후 다시 시도해주세요.'
        )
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

  const handleSwipeableWillOpen = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {})
  }, [])

  return (
    <View className="mx-4">
      <Swipeable
        ref={swipeableRef}
        renderRightActions={() => (
          <RightSwipeActions
            isScraped={isScraped}
            onAddScrap={handleAddScrap}
            onRemoveScrap={handleRemoveScrap}
          />
        )}
        onSwipeableWillOpen={handleSwipeableWillOpen}
        overshootRight={false}
        rightThreshold={48}
      >
        <TouchableOpacity
          activeOpacity={pressOpacity.card}
          onPress={handleOpen}
          className="mb-3 px-4 py-3.5"
          style={{
            backgroundColor: theme.background.layer1,
            borderRadius: radius.md,
            borderWidth: 1,
            borderColor: theme.line.normal,
          }}
        >
          {/* 상단 메타: 학과 배지 + 읽음 표시 + 원탭 스크랩 버튼 */}
          <View className="mb-2 flex-row items-center justify-between">
            <View className="flex-1 flex-row items-center gap-1.5 pr-2">
              <View
                className="rounded-full px-2.5 py-0.5"
                style={{
                  backgroundColor: departmentTone.bg,
                  borderWidth: 1,
                  borderColor: departmentTone.border,
                }}
              >
                <AppText
                  variant="caption12SemiBold"
                  color={departmentTone.text}
                  numberOfLines={1}
                >
                  {item.department || '일반공지'}
                </AppText>
              </View>
              {isRead && (
                <View
                  className="rounded-full px-2 py-0.5"
                  style={{ backgroundColor: theme.background.layer3 }}
                >
                  <AppText
                    variant="caption10SemiBold"
                    color={theme.text.disable}
                  >
                    읽음
                  </AppText>
                </View>
              )}
            </View>

            <TouchableOpacity
              onPress={isScraped ? handleRemoveScrap : handleAddScrap}
              activeOpacity={pressOpacity.icon}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              accessibilityLabel={isScraped ? '스크랩 해제' : '스크랩 추가'}
              className="h-7 w-7 items-center justify-center rounded-full"
              style={{
                backgroundColor: isScraped
                  ? theme.brand.weak
                  : theme.background.layer2,
              }}
            >
              <Ionicons
                name={isScraped ? 'bookmark' : 'bookmark-outline'}
                size={15}
                color={isScraped ? theme.brand.normal : theme.text.alternative}
              />
            </TouchableOpacity>
          </View>

          {/* 제목 */}
          <AppText
            variant="body15SemiBold"
            color={isRead ? theme.text.alternative : theme.text.strong}
            numberOfLines={2}
            className="mb-2.5"
          >
            {item.title}
          </AppText>

          {/* 하단 메타: 날짜 + 태그 + 스크랩 수 */}
          <View className="flex-row items-center justify-between">
            <View className="flex-1 flex-row items-center gap-2 pr-2">
              {formattedDate ? (
                <AppText
                  variant="caption12"
                  color={theme.text.alternative}
                  tabular
                >
                  {formattedDate}
                </AppText>
              ) : null}
              {item.tags && item.tags.length > 0 && (
                <AppText
                  variant="caption12Medium"
                  color={theme.brand.strong}
                  numberOfLines={1}
                  className="flex-1"
                >
                  {item.tags
                    .slice(0, 2)
                    .map((t) => `#${t}`)
                    .join(' ')}
                </AppText>
              )}
            </View>

            {item.scrap_count > 0 && (
              <View className="flex-row items-center gap-1">
                <Ionicons
                  name="bookmark"
                  size={11}
                  color={theme.text.disable}
                />
                <AppText
                  variant="caption12Medium"
                  color={theme.text.alternative}
                  tabular
                >
                  {item.scrap_count}
                </AppText>
              </View>
            )}
          </View>
        </TouchableOpacity>
      </Swipeable>
    </View>
  )
})
