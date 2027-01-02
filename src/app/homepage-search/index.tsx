import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'

import { Ionicons } from '@expo/vector-icons'
import { useLocalSearchParams, useRouter } from 'expo-router'
import {
  ActivityIndicator,
  FlatList,
  Keyboard,
  ScrollView,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { NoticeContent } from '@/components/notice/NoticeContent/NoticeContent'
import { AppText, Chip, StateView } from '@/components/ui/primitives'
import { useAlgoliaSearch } from '@/hooks/useAlgoliaSearch'
import { useResponsiveLayout } from '@/hooks/useResponsiveLayout'
import { useSearchStore } from '@/store/searchStore'
import { fontFamily, pressOpacity, radius, useTheme } from '@/theme'
import type { Notice } from '@/types/notice.type'
import { sanitizeUserText } from '@/utils/security'

const RECOMMENDED_KEYWORDS = [
  '장학금',
  '수강신청',
  '기숙사',
  '근로장학생',
  '졸업',
  '계절학기',
  '현장실습',
  '교환학생',
] as const

export default function HomepageSearchScreen() {
  const { theme } = useTheme()
  const insets = useSafeAreaInsets()
  const router = useRouter()
  const { readingMaxWidth, isTabletOrFoldable } = useResponsiveLayout()
  const { q: initialQueryParam } = useLocalSearchParams<{ q?: string }>()
  const normalizedInitialQuery = useMemo(() => {
    if (!initialQueryParam) return ''
    const raw = Array.isArray(initialQueryParam)
      ? initialQueryParam[0]
      : initialQueryParam
    return sanitizeUserText(raw ?? '', 80)
  }, [initialQueryParam])

  const searchHistory = useSearchStore((s) => s.searchHistory)
  const addHistory = useSearchStore((s) => s.addHistory)
  const removeHistory = useSearchStore((s) => s.removeHistory)
  const clearHistory = useSearchStore((s) => s.clearHistory)

  const { results, isLoading, error, search, clearResults } = useAlgoliaSearch()

  const [query, setQuery] = useState('')
  const [hasSearched, setHasSearched] = useState(false)
  const inputRef = useRef<React.ComponentRef<typeof TextInput>>(null)
  const debounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const skipNextDebounceRef = useRef(false)

  useEffect(() => {
    if (normalizedInitialQuery) {
      skipNextDebounceRef.current = true
      setQuery(normalizedInitialQuery)
      setHasSearched(true)
      void search(normalizedInitialQuery)
      return
    }
    const timer = setTimeout(() => {
      inputRef.current?.focus()
    }, 180)
    return () => clearTimeout(timer)
  }, [normalizedInitialQuery, search])

  // 2글자 이상 라이브 디바운스 검색
  useEffect(() => {
    if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current)

    if (skipNextDebounceRef.current) {
      skipNextDebounceRef.current = false
      return
    }

    const cleaned = sanitizeUserText(query, 80)
    if (cleaned.length < 2) {
      if (cleaned.length === 0) {
        clearResults()
        setHasSearched(false)
      }
      return
    }

    debounceTimerRef.current = setTimeout(() => {
      setHasSearched(true)
      void search(cleaned)
    }, 320)

    return () => {
      if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current)
    }
  }, [query, search, clearResults])

  const executeSearch = useCallback(
    (term: string) => {
      const cleaned = sanitizeUserText(term, 80)
      if (!cleaned) return
      if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current)
      skipNextDebounceRef.current = true
      setQuery(cleaned)
      setHasSearched(true)
      addHistory(cleaned)
      Keyboard.dismiss()
      void search(cleaned)
    },
    [addHistory, search]
  )

  const uniqueResults = useMemo(() => {
    const seen = new Set<string>()
    return results.filter((item) => {
      if (!item.content_hash || seen.has(item.content_hash)) return false
      seen.add(item.content_hash)
      return true
    })
  }, [results])

  const handleClear = useCallback(() => {
    setQuery('')
    setHasSearched(false)
    clearResults()
    inputRef.current?.focus()
  }, [clearResults])

  const renderItem = useCallback(
    ({ item }: { item: Notice }) => <NoticeContent item={item} />,
    []
  )

  const keyExtractor = useCallback(
    (item: Notice) => `search-${item.content_hash}`,
    []
  )

  return (
    <View
      className="flex-1"
      style={{
        backgroundColor: theme.background.canvas,
        paddingTop: insets.top,
      }}
    >
      {/* 상단 검색바 헤더 */}
      <View
        className="flex-row items-center gap-2 px-4 py-2.5"
        style={{
          backgroundColor: theme.background.layer1,
          borderBottomWidth: 1,
          borderBottomColor: theme.line.normal,
        }}
      >
        <TouchableOpacity
          onPress={() => {
            if (router.canGoBack()) router.back()
            else router.replace('/(tabs)')
          }}
          activeOpacity={pressOpacity.icon}
          className="h-9 w-9 items-center justify-center rounded-xl"
          accessibilityLabel="뒤로 가기"
        >
          <Ionicons name="chevron-back" size={24} color={theme.text.strong} />
        </TouchableOpacity>

        <View
          className="flex-1 flex-row items-center px-3.5"
          style={{
            height: 42,
            borderRadius: radius.sm,
            backgroundColor: theme.background.layer3,
            borderWidth: 1,
            borderColor: theme.line.normal,
          }}
        >
          <Ionicons name="search" size={18} color={theme.text.alternative} />
          <TextInput
            ref={inputRef}
            value={query}
            onChangeText={setQuery}
            onSubmitEditing={() => executeSearch(query)}
            returnKeyType="search"
            placeholder="장학금, 수강신청, 학과명 검색"
            placeholderTextColor={theme.text.alternative}
            maxLength={80}
            style={{
              flex: 1,
              marginLeft: 8,
              color: theme.text.strong,
              fontFamily: fontFamily.regular,
              fontSize: 15,
            }}
          />
          {query.length > 0 && (
            <TouchableOpacity
              onPress={handleClear}
              activeOpacity={pressOpacity.icon}
            >
              <Ionicons
                name="close-circle"
                size={18}
                color={theme.text.alternative}
              />
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* 검색 전: 최근 검색어 + 추천 검색 키워드 */}
      {!hasSearched ? (
        <ScrollView
          contentContainerStyle={{
            padding: 20,
            gap: 24,
            width: '100%',
            maxWidth: isTabletOrFoldable ? readingMaxWidth : undefined,
            alignSelf: 'center',
          }}
          keyboardShouldPersistTaps="handled"
        >
          {searchHistory.length > 0 && (
            <View>
              <View className="mb-3 flex-row items-center justify-between">
                <AppText variant="body15Bold" color={theme.text.strong}>
                  최근 검색어
                </AppText>
                <TouchableOpacity
                  onPress={clearHistory}
                  activeOpacity={pressOpacity.icon}
                >
                  <AppText
                    variant="caption12SemiBold"
                    color={theme.text.alternative}
                  >
                    전체 삭제
                  </AppText>
                </TouchableOpacity>
              </View>
              <View className="flex-row flex-wrap gap-2">
                {searchHistory.map((term) => (
                  <Chip
                    key={term}
                    label={term}
                    tier="control"
                    onPress={() => executeSearch(term)}
                    onRemove={() => removeHistory(term)}
                  />
                ))}
              </View>
            </View>
          )}

          <View>
            <AppText
              variant="body15Bold"
              color={theme.text.strong}
              className="mb-3"
            >
              자주 찾는 키워드
            </AppText>
            <View className="flex-row flex-wrap gap-2">
              {RECOMMENDED_KEYWORDS.map((keyword) => (
                <Chip
                  key={keyword}
                  label={keyword}
                  tier="control"
                  active
                  leftIcon="trending-up"
                  onPress={() => executeSearch(keyword)}
                />
              ))}
            </View>
          </View>
        </ScrollView>
      ) : isLoading ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator size="large" color={theme.brand.normal} />
          <AppText
            variant="body14"
            color={theme.text.alternative}
            className="mt-3"
          >
            공지사항을 검색하는 중이에요...
          </AppText>
        </View>
      ) : error ? (
        <StateView
          icon="alert-circle-outline"
          tone="urgent"
          title="검색에 실패했어요"
          description={error}
          actionLabel="다시 검색"
          onAction={() => executeSearch(query)}
        />
      ) : (
        <FlatList
          data={uniqueResults}
          renderItem={renderItem}
          keyExtractor={keyExtractor}
          keyboardShouldPersistTaps="handled"
          style={
            isTabletOrFoldable
              ? {
                  width: '100%',
                  maxWidth: readingMaxWidth,
                  alignSelf: 'center',
                }
              : undefined
          }
          contentContainerStyle={{ flexGrow: 1, paddingBottom: 28 }}
          ListHeaderComponent={
            uniqueResults.length > 0 ? (
              <View className="flex-row items-center justify-between px-5 pb-2.5 pt-3">
                <AppText
                  variant="body13Medium"
                  color={theme.text.alternative}
                  tabular
                >
                  검색 결과 {uniqueResults.length}건
                </AppText>
                <AppText variant="caption12" color={theme.text.disable}>
                  2026년 이후 · 최신순
                </AppText>
              </View>
            ) : undefined
          }
          ListEmptyComponent={
            <StateView
              icon="search-outline"
              title="검색 결과가 없어요"
              description={`'${query}'와 일치하는 공지사항을 찾지 못했어요.\n다른 키워드로 다시 검색해 보세요.`}
              actionLabel="검색어 지우기"
              onAction={handleClear}
            />
          }
          removeClippedSubviews
          initialNumToRender={10}
          maxToRenderPerBatch={10}
          windowSize={7}
          showsVerticalScrollIndicator
          indicatorStyle={theme.isDark ? 'white' : 'black'}
        />
      )}
    </View>
  )
}
