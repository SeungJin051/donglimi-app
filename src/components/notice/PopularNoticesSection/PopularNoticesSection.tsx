import React, { useCallback } from 'react'

import { Ionicons } from '@expo/vector-icons'
import { ScrollView, TouchableOpacity, View } from 'react-native'

import { AppText } from '@/components/ui/primitives'
import { useFetchPopularNotices } from '@/hooks/useFetchPopularNotices'
import { useInAppBrowser } from '@/providers/InAppBrowserProvider'
import { useReadNoticeStore } from '@/store/readNoticeStore'
import { useScrapStore } from '@/store/scrapStore'
import { pressOpacity, radius, useTheme } from '@/theme'
import type { Notice } from '@/types/notice.type'
import { getDepartmentTone } from '@/utils/departmentStyles'

const PopularNoticeCard = React.memo(function PopularNoticeCard({
  notice,
  index,
  onPress,
}: {
  notice: Notice
  index: number
  onPress: (notice: Notice) => void
}) {
  const { theme } = useTheme()
  const isScraped = useScrapStore((s) =>
    s.scraps.some((x) => x.notice.content_hash === notice.content_hash)
  )
  const isRead = useReadNoticeStore((s) =>
    s.readHashes.includes(notice.content_hash)
  )
  const deptTone = getDepartmentTone(notice.department, theme)
  const highlightBookmark = isScraped || index === 0

  return (
    <TouchableOpacity
      activeOpacity={pressOpacity.card}
      onPress={() => onPress(notice)}
      style={{
        width: 220,
        backgroundColor: theme.background.layer2,
        borderRadius: radius.md,
        padding: 14,
      }}
    >
      <View className="mb-2 flex-row items-center justify-between">
        <View className="flex-1 flex-row items-center gap-1.5 pr-2">
          <AppText
            variant="caption12Bold"
            color={index === 0 ? theme.brand.normal : theme.text.alternative}
            tabular
          >
            {index + 1}
          </AppText>
          <View
            className="max-w-[130px] rounded-full px-2 py-0.5"
            style={{ backgroundColor: deptTone.bg }}
          >
            <AppText
              variant="caption10SemiBold"
              color={deptTone.text}
              numberOfLines={1}
            >
              {notice.department || '일반공지'}
            </AppText>
          </View>
        </View>

        <View className="flex-row items-center gap-0.5">
          <Ionicons
            name={isScraped ? 'bookmark' : 'bookmark-outline'}
            size={11}
            color={highlightBookmark ? theme.brand.normal : theme.text.disable}
          />
          <AppText
            variant="caption12Bold"
            color={
              highlightBookmark ? theme.brand.strong : theme.text.alternative
            }
            tabular
          >
            {notice.scrap_count}
          </AppText>
        </View>
      </View>

      <AppText
        variant={isRead ? 'body14' : 'body14Bold'}
        color={isRead ? theme.text.alternative : theme.text.strong}
        numberOfLines={2}
      >
        {notice.title}
      </AppText>
    </TouchableOpacity>
  )
})

export const PopularNoticesSection = React.memo(
  function PopularNoticesSection() {
    const { theme } = useTheme()
    const { data: popularNotices, isLoading } = useFetchPopularNotices(5)
    const { openNotice } = useInAppBrowser()

    const handlePress = useCallback(
      (notice: Notice) => {
        openNotice(notice, { trackAdOnClose: true })
      },
      [openNotice]
    )

    if (isLoading || !popularNotices || popularNotices.length === 0) {
      return null
    }

    return (
      <View
        className="mb-3 pb-4 pt-1"
        style={{
          borderBottomWidth: 1,
          borderBottomColor: theme.line.neutral,
        }}
      >
        <View className="mb-3 flex-row items-baseline justify-between px-5">
          <AppText variant="body15Bold" color={theme.text.strong}>
            인기 공지
          </AppText>
          <AppText variant="caption12" color={theme.text.alternative} tabular>
            TOP {popularNotices.length}
          </AppText>
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ paddingHorizontal: 20, gap: 10 }}
        >
          {popularNotices.map((notice, index) => (
            <PopularNoticeCard
              key={`popular-${notice.content_hash}`}
              notice={notice}
              index={index}
              onPress={handlePress}
            />
          ))}
        </ScrollView>
      </View>
    )
  }
)
