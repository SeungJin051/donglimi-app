import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'

import AsyncStorage from '@react-native-async-storage/async-storage'
import { useRouter } from 'expo-router'
import {
  ActivityIndicator,
  FlatList,
  RefreshControl,
  ScrollView,
  View,
} from 'react-native'

import { CenterAdCard } from '@/components/notice/CenterAdCard/CenterAdCard'
import { NoticeContent } from '@/components/notice/NoticeContent/NoticeContent'
import { PopularNoticesSection } from '@/components/notice/PopularNoticesSection/PopularNoticesSection'
import {
  AppText,
  Chip,
  SkeletonCard,
  StateView,
} from '@/components/ui/primitives'
import { SwipeGuideHeader } from '@/components/ui/SwipeGuideHeader/SwipeGuideHeader'
import { useFetchNotices } from '@/hooks/useFetchNotices'
import { useInternetStatus } from '@/hooks/useInternetStatus'
import { useAds } from '@/providers/AdProvider'
import { useCategoryFilterStore } from '@/store/categoryFilterStore'
import { useCategoryStore } from '@/store/categoryStore'
import { useTheme } from '@/theme'
import { Notice } from '@/types/notice.type'
import { setHomeScrollRef } from '@/utils/scrollRefs'
import { showInfoToast, showSuccessToast } from '@/utils/toastUtils'

type FeedItem =
  | { type: 'notice'; data: Notice; key: string }
  | { type: 'ad'; key: string }

const AD_INTERVAL = 6

export default function HomeScreen() {
  const { theme } = useTheme()
  const router = useRouter()
  const { isOnline } = useInternetStatus()
  const { trackFeedLoadMoreAndMaybeShowAd } = useAds()

  const selectedCategory = useCategoryFilterStore((s) => s.selectedCategory)
  const setSelectedCategory = useCategoryFilterStore(
    (s) => s.setSelectedCategory
  )
  const clearCategory = useCategoryFilterStore((s) => s.clearCategory)
  const subscribedCategories = useCategoryStore((s) => s.subscribedCategories)

  const {
    data,
    isLoading,
    isError,
    refetch,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = useFetchNotices(12)

  const listRef = useRef<FlatList<FeedItem>>(null)
  const [refreshing, setRefreshing] = useState(false)
  const [showSwipeGuide, setShowSwipeGuide] = useState(false)
  const prevPageCountRef = useRef(0)

  useEffect(() => {
    setHomeScrollRef(listRef)
    return () => setHomeScrollRef(null)
  }, [])

  // 스와이프/북마크 가이드 최초 1회 노출
  useEffect(() => {
    AsyncStorage.getItem('hasSeenSwipeGuide')
      .then((val) => {
        if (val !== 'true') setShowSwipeGuide(true)
      })
      .catch(() => {})
  }, [])

  const handleDismissGuide = useCallback(() => {
    setShowSwipeGuide(false)
    AsyncStorage.setItem('hasSeenSwipeGuide', 'true').catch(() => {})
  }, [])

  // 다음 페이지 추가 로드 완료 시 쿨다운 기반 전면 광고 규칙 검사
  const pageCount = data?.pages?.length ?? 0
  useEffect(() => {
    if (pageCount > prevPageCountRef.current && prevPageCountRef.current > 0) {
      trackFeedLoadMoreAndMaybeShowAd(400)
    }
    prevPageCountRef.current = pageCount
  }, [pageCount, trackFeedLoadMoreAndMaybeShowAd])

  useEffect(() => {
    prevPageCountRef.current = 0
  }, [selectedCategory])

  // 중복 제거 + 6개마다 고단가 인라인 카드형 MREC 광고 삽입
  const feedItems = useMemo<FeedItem[]>(() => {
    if (!data?.pages) return []
    const seen = new Set<string>()
    const result: FeedItem[] = []
    let noticeCount = 0

    for (const page of data.pages) {
      for (const notice of page.notices) {
        if (!notice.content_hash || seen.has(notice.content_hash)) continue
        seen.add(notice.content_hash)
        result.push({
          type: 'notice',
          data: notice,
          key: `notice-${notice.content_hash}`,
        })
        noticeCount += 1
        if (noticeCount % AD_INTERVAL === 0) {
          result.push({
            type: 'ad',
            key: `ad-inline-${noticeCount}`,
          })
        }
      }
    }
    return result
  }, [data])

  const handleRefresh = useCallback(async () => {
    if (!isOnline) {
      showInfoToast('오프라인 상태예요', '인터넷 연결을 확인해 주세요.')
      return
    }
    setRefreshing(true)
    try {
      await refetch()
      showSuccessToast('최신 공지를 불러왔어요')
    } finally {
      setRefreshing(false)
    }
  }, [isOnline, refetch])

  const handleEndReached = useCallback(() => {
    if (!isOnline || !hasNextPage || isFetchingNextPage) return
    void fetchNextPage()
  }, [isOnline, hasNextPage, isFetchingNextPage, fetchNextPage])

  const renderItem = useCallback(({ item }: { item: FeedItem }) => {
    if (item.type === 'ad') {
      return <CenterAdCard variant="inline-card" />
    }
    return <NoticeContent item={item.data} />
  }, [])

  const keyExtractor = useCallback((item: FeedItem) => item.key, [])

  const listHeader = useMemo(() => {
    return (
      <View className="pt-2">
        {/* 구독 게시판 빠른 필터 칩 바 */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{
            paddingHorizontal: 16,
            paddingBottom: 12,
            gap: 8,
          }}
        >
          <Chip
            label="전체"
            tier="filter"
            active={!selectedCategory}
            onPress={() => clearCategory()}
          />
          {subscribedCategories.map((cat) => (
            <Chip
              key={cat.id}
              label={cat.name}
              tier="filter"
              active={selectedCategory === cat.name}
              onPress={() => setSelectedCategory(cat.name)}
            />
          ))}
          <Chip
            label="게시판 추가"
            tier="filter"
            leftIcon="add"
            onPress={() => router.push('/managing-notification-subscriptions')}
          />
        </ScrollView>

        {/* 전체 피드일 때 인기 스크랩 공지 캐러셀 */}
        {!selectedCategory && <PopularNoticesSection />}

        {/* 최신 공지 섹션 타이틀 */}
        <View className="mb-2.5 flex-row items-center justify-between px-5">
          <AppText variant="body15Bold" color={theme.text.strong}>
            {selectedCategory ? `${selectedCategory} 공지` : '최신 공지사항'}
          </AppText>
          {selectedCategory && (
            <Chip
              label="전체 보기"
              tier="badge"
              onPress={() => clearCategory()}
            />
          )}
        </View>

        {showSwipeGuide && <SwipeGuideHeader onDismiss={handleDismissGuide} />}
      </View>
    )
  }, [
    selectedCategory,
    subscribedCategories,
    clearCategory,
    setSelectedCategory,
    router,
    theme.text.strong,
    showSwipeGuide,
    handleDismissGuide,
  ])

  const listFooter = useMemo(() => {
    if (isFetchingNextPage) {
      return (
        <View className="items-center py-6">
          <ActivityIndicator size="small" color={theme.brand.normal} />
        </View>
      )
    }
    if (!hasNextPage && feedItems.length > 0) {
      return (
        <View className="items-center py-6">
          <AppText variant="caption12" color={theme.text.disable}>
            모든 공지를 확인했어요
          </AppText>
        </View>
      )
    }
    return <View className="h-6" />
  }, [
    isFetchingNextPage,
    hasNextPage,
    feedItems.length,
    theme.brand.normal,
    theme.text.disable,
  ])

  if (isLoading) {
    return (
      <View
        className="flex-1 pt-3"
        style={{ backgroundColor: theme.background.canvas }}
      >
        <SkeletonCard />
        <SkeletonCard />
        <SkeletonCard />
        <SkeletonCard />
      </View>
    )
  }

  if (isError && feedItems.length === 0) {
    return (
      <View
        className="flex-1"
        style={{ backgroundColor: theme.background.canvas }}
      >
        <StateView
          icon="cloud-offline-outline"
          tone="urgent"
          title="공지사항을 불러오지 못했어요"
          description="네트워크 연결을 확인한 뒤 다시 시도해 주세요."
          actionLabel="다시 불러오기"
          onAction={() => void refetch()}
        />
      </View>
    )
  }

  return (
    <View
      className="flex-1"
      style={{ backgroundColor: theme.background.canvas }}
    >
      <FlatList
        ref={listRef}
        data={feedItems}
        renderItem={renderItem}
        keyExtractor={keyExtractor}
        ListHeaderComponent={listHeader}
        ListFooterComponent={listFooter}
        ListEmptyComponent={
          <StateView
            icon="document-text-outline"
            title="표시할 공지사항이 없어요"
            description={
              selectedCategory
                ? `'${selectedCategory}'에 등록된 최신 공지가 아직 없어요.`
                : '잠시 후 다시 확인해 주세요.'
            }
            actionLabel={selectedCategory ? '전체 공지 보기' : '새로고침'}
            onAction={() => {
              if (selectedCategory) clearCategory()
              else void refetch()
            }}
          />
        }
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            tintColor={theme.brand.normal}
            colors={[theme.brand.normal]}
          />
        }
        onEndReached={handleEndReached}
        onEndReachedThreshold={0.4}
        removeClippedSubviews
        initialNumToRender={8}
        maxToRenderPerBatch={8}
        windowSize={7}
        showsVerticalScrollIndicator={false}
      />
    </View>
  )
}
