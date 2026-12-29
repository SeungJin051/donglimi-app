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
      <View className="mb-3 pt-1">
        <View className="mb-2.5 flex-row items-center justify-between px-5">
          <View className="flex-row items-center gap-1.5">
            <Ionicons name="flame" size={16} color={theme.status.urgent.text} />
            <AppText variant="body15Bold" color={theme.text.strong}>
              많이 스크랩된 인기 공지
            </AppText>
          </View>
          <AppText variant="caption12" color={theme.text.alternative}>
            TOP {popularNotices.length}
          </AppText>
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ paddingHorizontal: 16, gap: 10 }}
        >
          {popularNotices.map((notice, index) => {
            const deptTone = getDepartmentTone(notice.department, theme)
            return (
              <TouchableOpacity
                key={`popular-${notice.content_hash}`}
                activeOpacity={pressOpacity.card}
                onPress={() => handlePress(notice)}
                style={{
                  width: 224,
                  backgroundColor: theme.background.layer1,
                  borderRadius: radius.md,
                  borderWidth: 1,
                  borderColor: theme.line.normal,
                  padding: 14,
                }}
              >
                <View className="mb-2 flex-row items-center justify-between">
                  <View className="flex-1 flex-row items-center gap-1.5 pr-1">
                    <View
                      className="h-5 w-5 items-center justify-center rounded-md"
                      style={{
                        backgroundColor:
                          index === 0
                            ? theme.brand.normal
                            : theme.background.layer3,
                      }}
                    >
                      <AppText
                        variant="caption10Bold"
                        color={
                          index === 0 ? theme.brand.onBrand : theme.text.neutral
                        }
                        tabular
                      >
                        {index + 1}
                      </AppText>
                    </View>
                    <View
                      className="max-w-[125px] rounded-full px-2 py-0.5"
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
                      color={theme.brand.normal}
                    />
                    <AppText
                      variant="caption12SemiBold"
                      color={theme.brand.strong}
                      tabular
                    >
                      {notice.scrap_count}
                    </AppText>
                  </View>
                </View>

                <AppText
                  variant="body14SemiBold"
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
