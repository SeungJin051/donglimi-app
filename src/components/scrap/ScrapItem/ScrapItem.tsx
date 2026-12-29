import React, { useCallback, useRef } from 'react'

import { Ionicons } from '@expo/vector-icons'
import * as Haptics from 'expo-haptics'
import { TouchableOpacity, View } from 'react-native'
import Swipeable, {
  SwipeableMethods,
} from 'react-native-gesture-handler/ReanimatedSwipeable'

import { AppText } from '@/components/ui/primitives'
import { useInternetStatus } from '@/hooks/useInternetStatus'
import { useInAppBrowser } from '@/providers/InAppBrowserProvider'
import { useScrapStore, type Scrap } from '@/store/scrapStore'
import { pressOpacity, radius, useTheme } from '@/theme'
import { getFormattedDate } from '@/utils/dateUtils'
import { getDepartmentTone } from '@/utils/departmentStyles'
import { applyNoticeScrapDelta, enqueueScrapDelta } from '@/utils/scrapSync'
import { devWarn } from '@/utils/security'
import { showInfoToast, showSuccessToast } from '@/utils/toastUtils'

interface ScrapItemProps {
  item: Scrap
}

export const ScrapItem = React.memo(function ScrapItem({
  item,
}: ScrapItemProps) {
  const { theme } = useTheme()
  const { isOnline } = useInternetStatus()
  const { openNotice } = useInAppBrowser()
  const swipeableRef = useRef<SwipeableMethods>(null)

  const notice = item.notice
  const departmentTone = getDepartmentTone(notice.department, theme)
  const formattedDate = getFormattedDate(notice.saved_at)

  const handleDelete = useCallback(async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {})
    swipeableRef.current?.close()

    const { removeScrap, addScrap } = useScrapStore.getState()
    removeScrap(item)

    try {
      if (!isOnline) {
        await enqueueScrapDelta(notice.content_hash, -1, notice.target_id)
      } else {
        await applyNoticeScrapDelta({
          contentHash: notice.content_hash,
          targetId: notice.target_id,
          delta: -1,
        })
      }
      showSuccessToast('스크랩에서 삭제했어요')
    } catch (error) {
      devWarn('[ScrapItem] remove failed:', error)
      addScrap(item)
      showInfoToast('스크랩을 삭제하지 못했어요', '잠시 후 다시 시도해주세요.')
    }
  }, [item, isOnline, notice.content_hash, notice.target_id])

  const handleOpen = useCallback(() => {
    openNotice(notice, { trackAdOnClose: true })
  }, [openNotice, notice])

  const renderRightActions = useCallback(
    () => (
      <View className="mb-3 ml-2 justify-center">
        <TouchableOpacity
          activeOpacity={pressOpacity.button}
          onPress={() => void handleDelete()}
          className="w-20 flex-1 items-center justify-center gap-1"
          style={{
            backgroundColor: theme.status.urgent.text,
            borderRadius: radius.md,
          }}
        >
          <Ionicons
            name="trash-outline"
            size={20}
            color={theme.brand.onBrand}
          />
          <AppText variant="caption12SemiBold" color={theme.brand.onBrand}>
            삭제
          </AppText>
        </TouchableOpacity>
      </View>
    ),
    [handleDelete, theme.status.urgent.text, theme.brand.onBrand]
  )

  return (
    <View className="mx-4">
      <Swipeable
        ref={swipeableRef}
        renderRightActions={renderRightActions}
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
          <View className="mb-2 flex-row items-center justify-between">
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
                {notice.department || '일반공지'}
              </AppText>
            </View>

            <TouchableOpacity
              onPress={() => void handleDelete()}
              activeOpacity={pressOpacity.icon}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              className="h-7 w-7 items-center justify-center rounded-full"
              style={{ backgroundColor: theme.brand.weak }}
              accessibilityLabel="스크랩 해제"
            >
              <Ionicons name="bookmark" size={15} color={theme.brand.normal} />
            </TouchableOpacity>
          </View>

          <AppText
            variant="body15SemiBold"
            color={theme.text.strong}
            numberOfLines={2}
            className="mb-2"
          >
            {notice.title}
          </AppText>

          <View className="flex-row items-center justify-between">
            {formattedDate ? (
              <AppText
                variant="caption12"
                color={theme.text.alternative}
                tabular
              >
                {formattedDate}
              </AppText>
            ) : (
              <View />
            )}
            {notice.tags && notice.tags.length > 0 && (
              <AppText
                variant="caption12Medium"
                color={theme.brand.strong}
                numberOfLines={1}
              >
                {notice.tags
                  .slice(0, 2)
                  .map((t) => `#${t}`)
                  .join(' ')}
              </AppText>
            )}
          </View>
        </TouchableOpacity>
      </Swipeable>
    </View>
  )
})
