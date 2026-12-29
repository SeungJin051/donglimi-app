import React, { useCallback } from 'react'

import { FlatList } from 'react-native'

import { ScrapItem } from '@/components/scrap/ScrapItem/ScrapItem'
import { StateView } from '@/components/ui/primitives'
import type { Scrap } from '@/store/scrapStore'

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
  const renderItem = useCallback(
    ({ item }: { item: Scrap }) => <ScrapItem item={item} />,
    []
  )

  const keyExtractor = useCallback(
    (item: Scrap) => `scrap-${item.notice.content_hash}`,
    []
  )

  return (
    <FlatList
      data={scraps}
      renderItem={renderItem}
      keyExtractor={keyExtractor}
      contentContainerStyle={{ flexGrow: 1, paddingTop: 4, paddingBottom: 28 }}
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
      showsVerticalScrollIndicator={false}
    />
  )
}
