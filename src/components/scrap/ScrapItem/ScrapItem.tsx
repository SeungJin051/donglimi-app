import React, { useCallback, useRef } from 'react'

import { Ionicons } from '@expo/vector-icons'
import * as Haptics from 'expo-haptics'
import { TouchableOpacity, View } from 'react-native'

import { AppText } from '@/components/ui/primitives'
import { useInternetStatus } from '@/hooks/useInternetStatus'
import { useInAppBrowser } from '@/providers/InAppBrowserProvider'
import { useScrapStore, type Scrap } from '@/store/scrapStore'
import { pressOpacity, useTheme } from '@/theme'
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
  const isDeletingRef = useRef(false)

  const notice = item.notice
  const departmentTone = getDepartmentTone(notice.department, theme)
  const formattedDate = getFormattedDate(notice.saved_at)

  const handleDelete = useCallback(async () => {
    if (isDeletingRef.current) return
    isDeletingRef.current = true
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {})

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
      showInfoToast('스크랩을 삭제하지 못했어요', '잠시 후 다시 시도해 주세요.')
    } finally {
      isDeletingRef.current = false
    }
  }, [item, isOnline, notice.content_hash, notice.target_id])

  const handleOpen = useCallback(() => {
    openNotice(notice, { trackAdOnClose: true })
  }, [openNotice, notice])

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
              {notice.department || '일반공지'}
            </AppText>
          </View>
          {formattedDate ? (
            <AppText variant="caption12" color={theme.text.alternative} tabular>
              {formattedDate}
            </AppText>
          ) : null}
        </View>

        <TouchableOpacity
          onPress={() => void handleDelete()}
          activeOpacity={pressOpacity.icon}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          accessibilityLabel="스크랩 해제"
        >
          <Ionicons name="bookmark" size={18} color={theme.brand.normal} />
        </TouchableOpacity>
      </View>

      <AppText variant="body15Bold" color={theme.text.strong} numberOfLines={2}>
        {notice.title}
      </AppText>

      {notice.tags && notice.tags.length > 0 && (
        <AppText
          variant="caption12"
          color={theme.text.disable}
          numberOfLines={1}
          className="mt-1.5"
        >
          {notice.tags
            .slice(0, 2)
            .map((t) => `#${t}`)
            .join(' ')}
        </AppText>
      )}
    </TouchableOpacity>
  )
})
