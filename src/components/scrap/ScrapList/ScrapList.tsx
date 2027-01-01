import React, { useCallback, useEffect, useMemo, useRef } from 'react'

import { FlatList } from 'react-native'

import { LIQUID_TAB_BAR_CLEARANCE } from '@/components/layout/LiquidTabBar/LiquidTabBar'
import { CenterAdCard } from '@/components/notice/CenterAdCard/CenterAdCard'
import { ScrapItem } from '@/components/scrap/ScrapItem/ScrapItem'
import { StateView } from '@/components/ui/primitives'
import type { Scrap } from '@/store/scrapStore'
import { useTheme } from '@/theme'
import { registerTabScrollRef } from '@/utils/scrollRefs'

type ScrapFeedItem =
  | { type: 'scrap'; data: Scrap; key: string }
  | { type: 'ad'; key: string }

const AD_INTERVAL = 6

interface ScrapListProps {
  scraps: Scrap[]
  hasActiveFilter: boolean
  onResetFilter: () => void
}

export function ScrapList({
  scraps,
  hasActiveFilter,
  onResetFilter,
}: ScrapListProps) {
  const { isDark } = useTheme()
  const listRef = useRef<FlatList<ScrapFeedItem>>(null)

  useEffect(() => {
    registerTabScrollRef('scrap', listRef)
    return () => registerTabScrollRef('scrap', null)
  }, [])

  // 공지 탭과 동일하게 6개마다 인라인 카드형 광고 삽입
  const feedItems = useMemo<ScrapFeedItem[]>(() => {
    const result: ScrapFeedItem[] = []
    scraps.forEach((scrap, index) => {
      result.push({
        type: 'scrap',
        data: scrap,
        key: `scrap-${scrap.notice.content_hash}`,
      })
      const count = index + 1
      if (count % AD_INTERVAL === 0) {
        result.push({
          type: 'ad',
          key: `scrap-ad-inline-${count}`,
        })
      }
    })
    return result
  }, [scraps])

  const renderItem = useCallback(({ item }: { item: ScrapFeedItem }) => {
    if (item.type === 'ad') {
      return <CenterAdCard variant="inline-card" />
    }
    return <ScrapItem item={item.data} />
  }, [])

  const keyExtractor = useCallback((item: ScrapFeedItem) => item.key, [])

  return (
    <FlatList
      ref={listRef}
      data={feedItems}
      renderItem={renderItem}
      keyExtractor={keyExtractor}
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={{
        flexGrow: 1,
        paddingTop: 4,
        paddingBottom: LIQUID_TAB_BAR_CLEARANCE + 20,
      }}
      ListEmptyComponent={
        <StateView
          icon={hasActiveFilter ? 'search-outline' : 'bookmark-outline'}
          tone="brand"
          title={
            hasActiveFilter
              ? '조건에 맞는 스크랩이 없어요'
              : '저장한 공지가 아직 없어요'
          }
          description={
            hasActiveFilter
              ? '검색어나 게시판 필터를 초기화해 보세요.'
              : '중요한 공지사항의 북마크 버튼을 눌러 모아둘 수 있어요.'
          }
          actionLabel={hasActiveFilter ? '필터 초기화' : undefined}
          onAction={hasActiveFilter ? onResetFilter : undefined}
        />
      }
      removeClippedSubviews
      initialNumToRender={10}
      maxToRenderPerBatch={10}
      windowSize={7}
      showsVerticalScrollIndicator
      indicatorStyle={isDark ? 'white' : 'black'}
      scrollIndicatorInsets={{ bottom: LIQUID_TAB_BAR_CLEARANCE }}
    />
  )
}
