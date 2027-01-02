import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'

import { BottomSheetModal } from '@gorhom/bottom-sheet'
import { useQueryClient } from '@tanstack/react-query'
import { useRouter } from 'expo-router'
import {
  ActivityIndicator,
  FlatList,
  Platform,
  RefreshControl,
  ScrollView,
  View,
} from 'react-native'

import { LIQUID_TAB_BAR_CLEARANCE } from '@/components/layout/LiquidTabBar/LiquidTabBar'
import { CenterAdCard } from '@/components/notice/CenterAdCard/CenterAdCard'
import { KeywordManageSheet } from '@/components/notice/KeywordManageSheet/KeywordManageSheet'
import { NoticeContent } from '@/components/notice/NoticeContent/NoticeContent'
import { PopularNoticesSection } from '@/components/notice/PopularNoticesSection/PopularNoticesSection'
import { BottomSheetBackdropComponent } from '@/components/ui/BottomSheetBackdropComponent/BottomSheetBackdropComponent'
import {
  AppText,
  Chip,
  SkeletonCard,
  StateView,
} from '@/components/ui/primitives'
import { useFetchNotices } from '@/hooks/useFetchNotices'
import { useInternetStatus } from '@/hooks/useInternetStatus'
import { useResponsiveLayout } from '@/hooks/useResponsiveLayout'
import { useAds } from '@/providers/AdProvider'
import { useCategoryFilterStore } from '@/store/categoryFilterStore'
import { useCategoryStore } from '@/store/categoryStore'
import { matchInterestKeywords, useKeywordStore } from '@/store/keywordStore'
import { useTheme } from '@/theme'
import { Notice } from '@/types/notice.type'
import { getDepartmentTone } from '@/utils/departmentStyles'
import { hapticSelection } from '@/utils/haptics'
import { setHomeScrollRef } from '@/utils/scrollRefs'
import { showInfoToast, showSuccessToast } from '@/utils/toastUtils'

type FeedItem =
  | { type: 'notice'; data: Notice; key: string }
  | { type: 'ad'; key: string }

const AD_INTERVAL = 6

export default function NoticesScreen() {
  const { theme } = useTheme()
  const router = useRouter()
  const queryClient = useQueryClient()
  const { isOnline } = useInternetStatus()
  const { readingMaxWidth, isTabletOrFoldable } = useResponsiveLayout()
  const { trackFeedLoadMoreAndMaybeShowAd } = useAds()

  const selectedCategory = useCategoryFilterStore((s) => s.selectedCategory)
  const setSelectedCategory = useCategoryFilterStore(
    (s) => s.setSelectedCategory
  )
  const clearCategory = useCategoryFilterStore((s) => s.clearCategory)
  const subscribedCategories = useCategoryStore((s) => s.subscribedCategories)
  const keywords = useKeywordStore((s) => s.keywords)

  const [keywordOnly, setKeywordOnly] = useState(false)
  const keywordSheetRef = useRef<BottomSheetModal>(null)
  const keywordSnapPoints = useMemo(() => ['72%'], [])

  useEffect(() => {
    if (keywords.length === 0 && keywordOnly) {
      setKeywordOnly(false)
    }
  }, [keywords.length, keywordOnly])

  const {
    data,
    isLoading,
    isError,
    isRefetching,
    refetch,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = useFetchNotices(12)

  const listRef = useRef<FlatList<FeedItem>>(null)
  const [refreshing, setRefreshing] = useState(false)
  const prevPageCountRef = useRef(0)
  const prevCategoryRef = useRef(selectedCategory)

  useEffect(() => {
    setHomeScrollRef(listRef)
    return () => setHomeScrollRef(null)
  }, [])

  // 다음 페이지 추가 로드 완료 시 쿨다운 기반 전면 광고 규칙 검사 (카테고리 전환 시 오작동 방지)
  const pageCount = data?.pages?.length ?? 0
  useEffect(() => {
    if (prevCategoryRef.current !== selectedCategory) {
      prevCategoryRef.current = selectedCategory
      prevPageCountRef.current = pageCount
      return
    }
    if (pageCount > prevPageCountRef.current && prevPageCountRef.current > 0) {
      trackFeedLoadMoreAndMaybeShowAd(400)
    }
    prevPageCountRef.current = pageCount
  }, [pageCount, selectedCategory, trackFeedLoadMoreAndMaybeShowAd])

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
        if (
          keywordOnly &&
          matchInterestKeywords(notice.title, keywords).length === 0
        ) {
          continue
        }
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
  }, [data, keywordOnly, keywords])

  const handleRefresh = useCallback(async () => {
    if (!isOnline) {
      showInfoToast('오프라인 상태예요', '인터넷 연결을 확인해 주세요.')
      return
    }
    setRefreshing(true)
    try {
      await Promise.all([
        refetch(),
        queryClient.refetchQueries({ queryKey: ['notices', 'popular'] }),
      ])
      showSuccessToast('최신 공지를 불러왔어요')
    } finally {
      setRefreshing(false)
    }
  }, [isOnline, refetch, queryClient])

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
            active={!selectedCategory && !keywordOnly}
            onPress={() => {
              hapticSelection()
              clearCategory()
              setKeywordOnly(false)
            }}
          />
          {keywords.length > 0 ? (
            <Chip
              label={`내 키워드 ${keywords.length}`}
              tier="filter"
              leftIcon="sparkles-outline"
              active={keywordOnly}
              onPress={() => {
                hapticSelection()
                setKeywordOnly((prev) => !prev)
              }}
            />
          ) : null}
          {subscribedCategories.map((cat) => {
            const deptTone = getDepartmentTone(cat.name, theme)
            const isActive = selectedCategory === cat.name
            return (
              <Chip
                key={cat.id}
                label={cat.name}
                tier="filter"
                active={isActive}
                dotColor={deptTone.text}
                bgColor={isActive ? deptTone.bg : theme.background.layer2}
                textColor={isActive ? deptTone.text : theme.text.normal}
                borderColor={isActive ? deptTone.text : theme.line.normal}
                onPress={() => {
                  hapticSelection()
                  if (isActive) {
                    clearCategory()
                  } else {
                    setSelectedCategory(cat.name)
                  }
                }}
              />
            )
          })}
          <Chip
            label={keywords.length > 0 ? '키워드 관리' : '키워드 설정'}
            tier="filter"
            leftIcon="pricetag-outline"
            onPress={() => keywordSheetRef.current?.present()}
          />
          <Chip
            label="게시판 관리"
            tier="filter"
            leftIcon="options-outline"
            onPress={() => router.push('/managing-notification-subscriptions')}
          />
        </ScrollView>

        {/* 전체 피드일 때 인기 스크랩 공지 캐러셀 */}
        {!selectedCategory && !keywordOnly && <PopularNoticesSection />}

        {/* 최신 공지 섹션 타이틀 */}
        <View
          className="flex-row items-center justify-between px-5 pb-3 pt-1"
          style={{
            borderBottomWidth: 1,
            borderBottomColor: theme.line.neutral,
          }}
        >
          <AppText variant="body15Bold" color={theme.text.strong}>
            {keywordOnly
              ? '내 관심 키워드 공지'
              : selectedCategory
                ? `${selectedCategory} 공지`
                : '최신 공지'}
          </AppText>
          {(selectedCategory || keywordOnly) && (
            <Chip
              label="전체 보기"
              tier="badge"
              onPress={() => {
                clearCategory()
                setKeywordOnly(false)
              }}
            />
          )}
        </View>
      </View>
    )
  }, [
    selectedCategory,
    keywordOnly,
    keywords.length,
    subscribedCategories,
    clearCategory,
    setSelectedCategory,
    router,
    theme,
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
        className="flex-1"
        style={{ backgroundColor: theme.background.canvas }}
      >
        <View
          style={
            isTabletOrFoldable
              ? {
                  width: '100%',
                  maxWidth: readingMaxWidth,
                  alignSelf: 'center',
                }
              : undefined
          }
        >
          {listHeader}
          <SkeletonCard />
          <SkeletonCard />
          <SkeletonCard />
          <SkeletonCard />
        </View>
      </View>
    )
  }

  if (isError && feedItems.length === 0) {
    return (
      <View
        className="flex-1"
        style={{ backgroundColor: theme.background.canvas }}
      >
        <View
          className="flex-1"
          style={
            isTabletOrFoldable
              ? {
                  width: '100%',
                  maxWidth: readingMaxWidth,
                  alignSelf: 'center',
                }
              : undefined
          }
        >
          {listHeader}
          <StateView
            icon="cloud-offline-outline"
            tone="urgent"
            title="공지사항을 불러오지 못했어요"
            description="네트워크 연결을 확인한 뒤 다시 시도해 주세요."
            actionLabel="다시 불러오기"
            actionLoading={isRefetching}
            onAction={() => void refetch()}
          />
        </View>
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
        style={
          isTabletOrFoldable
            ? { width: '100%', maxWidth: readingMaxWidth, alignSelf: 'center' }
            : undefined
        }
        contentContainerStyle={{ paddingBottom: LIQUID_TAB_BAR_CLEARANCE + 16 }}
        ListEmptyComponent={
          <StateView
            icon="document-text-outline"
            title="표시할 공지사항이 없어요"
            description={
              keywordOnly
                ? '등록한 관심 키워드와 일치하는 최신 공지가 아직 없어요.'
                : selectedCategory
                  ? `'${selectedCategory}'에 등록된 최신 공지가 아직 없어요.`
                  : '잠시 후 다시 확인해 주세요.'
            }
            actionLabel={
              keywordOnly || selectedCategory ? '전체 공지 보기' : '새로고침'
            }
            onAction={() => {
              if (keywordOnly || selectedCategory) {
                clearCategory()
                setKeywordOnly(false)
              } else {
                void refetch()
              }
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
        removeClippedSubviews={Platform.OS === 'ios'}
        initialNumToRender={8}
        maxToRenderPerBatch={8}
        windowSize={7}
        showsVerticalScrollIndicator
        indicatorStyle={theme.isDark ? 'white' : 'black'}
        scrollIndicatorInsets={{ bottom: LIQUID_TAB_BAR_CLEARANCE }}
      />

      {/* 관심 키워드 관리 바텀시트 */}
      <BottomSheetModal
        ref={keywordSheetRef}
        index={0}
        snapPoints={keywordSnapPoints}
        enableDynamicSizing={false}
        backdropComponent={BottomSheetBackdropComponent}
        enablePanDownToClose
        keyboardBehavior="interactive"
        keyboardBlurBehavior="restore"
        backgroundStyle={{ backgroundColor: theme.background.layer1 }}
        handleIndicatorStyle={{ backgroundColor: theme.line.strong }}
      >
        <KeywordManageSheet
          onClose={() => keywordSheetRef.current?.dismiss()}
        />
      </BottomSheetModal>
    </View>
  )
}
