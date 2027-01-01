import React, { useCallback } from 'react'

import { Ionicons } from '@expo/vector-icons'
import { ScrollView, TouchableOpacity, View } from 'react-native'

import { AppText } from '@/components/ui/primitives'
import { useFetchPopularNotices } from '@/hooks/useFetchPopularNotices'
import { useInAppBrowser } from '@/providers/InAppBrowserProvider'
import { pressOpacity, radius, useTheme } from '@/theme'
import type { Notice } from '@/types/notice.type'
import { getDepartmentTone } from '@/utils/departmentStyles'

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
          {popularNotices.map((notice, index) => {
            const deptTone = getDepartmentTone(notice.department, theme)
            return (
              <TouchableOpacity
                key={`popular-${notice.content_hash}`}
                activeOpacity={pressOpacity.card}
                onPress={() => handlePress(notice)}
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
                      color={
                        index === 0
                          ? theme.brand.normal
                          : theme.text.alternative
                      }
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
                      name="bookmark"
                      size={11}
                      color={
                        index === 0 ? theme.brand.normal : theme.text.disable
                      }
                    />
                    <AppText
                      variant="caption12Bold"
                      color={
                        index === 0
                          ? theme.brand.strong
                          : theme.text.alternative
                      }
                      tabular
                    >
                      {notice.scrap_count}
                    </AppText>
                  </View>
                </View>

                <AppText
                  variant="body14Bold"
                  color={theme.text.strong}
                  numberOfLines={2}
                >
                  {notice.title}
                </AppText>
              </TouchableOpacity>
            )
          })}
        </ScrollView>
      </View>
    )
  }
)
