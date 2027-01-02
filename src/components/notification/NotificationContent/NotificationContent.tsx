import React, { useCallback, useEffect, useMemo, useState } from 'react'

import * as Notifications from 'expo-notifications'
import { useRouter } from 'expo-router'
import {
  ActivityIndicator,
  Alert,
  FlatList,
  RefreshControl,
  TouchableOpacity,
  View,
} from 'react-native'

import { CenterAdCard } from '@/components/notice/CenterAdCard/CenterAdCard'
import { NotificationItem } from '@/components/notification/NotificationItem/NotificationItem'
import {
  AppText,
  SegmentedControl,
  SkeletonCard,
  StateView,
} from '@/components/ui/primitives'
import { useFetchNotification } from '@/hooks/useFetchNotification'
import { useNetworkGuard } from '@/hooks/useNetworkGuard'
import { useResponsiveLayout } from '@/hooks/useResponsiveLayout'
import { pressOpacity, useTheme } from '@/theme'
import type { PushNotificationItem } from '@/types/notification.type'
import { showInfoToast, showSuccessToast } from '@/utils/toastUtils'

type NotificationTab = 'all' | 'unread'

export function NotificationContent() {
  const { theme } = useTheme()
  const router = useRouter()
  const { ensureOnline } = useNetworkGuard()
  const { readingMaxWidth, isTabletOrFoldable } = useResponsiveLayout()
  const [selectedTab, setSelectedTab] = useState<NotificationTab>('all')
  const [refreshing, setRefreshing] = useState(false)

  useEffect(() => {
    Notifications.setBadgeCountAsync(0).catch(() => {})
  }, [])

  const {
    items,
    loading,
    error,
    unreadCount,
    reload,
    markAsRead,
    markAllAsRead,
    deleteNotification,
    deleteAllNotifications,
    loadMore,
    hasMore,
    loadingMore,
  } = useFetchNotification({
    pageSize: 15,
    realtime: false,
    filterUnread: selectedTab === 'unread',
  })

  const segmentOptions = useMemo(
    () => [
      { value: 'all' as const, label: '전체' },
      { value: 'unread' as const, label: '안 읽음', badge: unreadCount },
    ],
    [unreadCount]
  )

  const handleRefresh = useCallback(async () => {
    if (!ensureOnline()) return
    setRefreshing(true)
    try {
      await reload()
      showSuccessToast('최신 알림을 불러왔어요')
    } finally {
      setRefreshing(false)
    }
  }, [ensureOnline, reload])

  const handleDeleteOne = useCallback(
    async (id: string) => {
      if (!ensureOnline()) return
      showSuccessToast('알림을 삭제했어요')
      try {
        await deleteNotification(id)
      } catch {
        showInfoToast('알림 삭제에 실패했어요', '잠시 후 다시 시도해 주세요.')
      }
    },
    [ensureOnline, deleteNotification]
  )

  const handleMarkAllRead = useCallback(async () => {
    if (unreadCount === 0) return
    if (!ensureOnline()) return
    showSuccessToast('모든 알림을 읽음 처리했어요')
    Notifications.setBadgeCountAsync(0).catch(() => {})
    try {
      await markAllAsRead()
    } catch {
      showInfoToast('읽음 처리에 실패했어요', '잠시 후 다시 시도해 주세요.')
    }
  }, [unreadCount, ensureOnline, markAllAsRead])

  const handleDeleteAll = useCallback(() => {
    if (items.length === 0) return
    if (!ensureOnline()) return
    Alert.alert(
      selectedTab === 'unread' ? '안 읽은 알림 전체 삭제' : '알림 전체 삭제',
      '삭제한 알림은 복구할 수 없어요. 정말 모두 삭제할까요?',
      [
        { text: '취소', style: 'cancel' },
        {
          text: '삭제',
          style: 'destructive',
          onPress: async () => {
            showSuccessToast('알림을 모두 삭제했어요')
            try {
              await deleteAllNotifications()
            } catch {
              showInfoToast(
                '삭제 중 문제가 발생했어요',
                '잠시 후 다시 시도해 주세요.'
              )
            }
          },
        },
      ]
    )
  }, [items.length, ensureOnline, selectedTab, deleteAllNotifications])

  const handleMarkOneRead = useCallback(
    (id: string) => {
      void markAsRead(id).catch(() => {
        showInfoToast('읽음 처리에 실패했어요', '잠시 후 다시 시도해 주세요.')
      })
    },
    [markAsRead]
  )

  const renderItem = useCallback(
    ({ item }: { item: PushNotificationItem }) => (
      <NotificationItem
        item={item}
        onMarkRead={handleMarkOneRead}
        onDelete={(id) => void handleDeleteOne(id)}
      />
    ),
    [handleMarkOneRead, handleDeleteOne]
  )

  const keyExtractor = useCallback((item: PushNotificationItem) => item.id, [])

  return (
    <View
      className="flex-1"
      style={{ backgroundColor: theme.background.canvas }}
    >
      <View
        className="flex-1"
        style={
          isTabletOrFoldable
            ? { width: '100%', maxWidth: readingMaxWidth, alignSelf: 'center' }
            : undefined
        }
      >
        {/* 상단 배너 (알림이 있을 때만 표시) */}
        {items.length > 0 && <CenterAdCard variant="compact" />}

        {/* 세그먼트 + 일괄 액션 바 */}
        <View className="px-4 pb-2.5 pt-3">
          <SegmentedControl
            options={segmentOptions}
            value={selectedTab}
            onChange={setSelectedTab}
          />

          {items.length > 0 && (
            <View className="mt-2.5 flex-row items-center justify-between px-1">
              <AppText
                variant="caption12"
                color={theme.text.alternative}
                tabular
              >
                총 {items.length}개의 알림
              </AppText>
              <View className="flex-row items-center gap-3">
                {unreadCount > 0 && (
                  <TouchableOpacity
                    onPress={() => void handleMarkAllRead()}
                    activeOpacity={pressOpacity.icon}
                  >
                    <AppText
                      variant="caption12SemiBold"
                      color={theme.brand.strong}
                    >
                      모두 읽음
                    </AppText>
                  </TouchableOpacity>
                )}
                <TouchableOpacity
                  onPress={handleDeleteAll}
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
            </View>
          )}
        </View>

        {/* 리스트 */}
        {loading && items.length === 0 ? (
          <View className="pt-2">
            <SkeletonCard />
            <SkeletonCard />
            <SkeletonCard />
          </View>
        ) : error && items.length === 0 ? (
          <StateView
            icon="alert-circle-outline"
            tone="urgent"
            title="알림을 불러오지 못했어요"
            description={error}
            actionLabel="다시 시도"
            onAction={() => void reload()}
          />
        ) : (
          <FlatList
            data={items}
            renderItem={renderItem}
            keyExtractor={keyExtractor}
            contentContainerStyle={{
              flexGrow: 1,
              paddingTop: 4,
              paddingBottom: 24,
            }}
            ListEmptyComponent={
              <StateView
                icon="notifications-off-outline"
                tone="brand"
                title={
                  selectedTab === 'unread'
                    ? '안 읽은 알림이 없어요'
                    : '아직 도착한 알림이 없어요'
                }
                description={
                  '학과 소식이나 실시간 푸시 키워드 공지가\n올라오면 바로 알려드릴게요.'
                }
                actionLabel="푸시 알림 설정하기"
                onAction={() => router.push('/notification-setting')}
              />
            }
            ListFooterComponent={
              loadingMore ? (
                <View className="items-center py-5">
                  <ActivityIndicator size="small" color={theme.brand.normal} />
                </View>
              ) : undefined
            }
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={handleRefresh}
                tintColor={theme.brand.normal}
                colors={[theme.brand.normal]}
              />
            }
            onEndReached={() => {
              if (hasMore && !loadingMore) void loadMore()
            }}
            onEndReachedThreshold={0.4}
            removeClippedSubviews
            initialNumToRender={10}
            maxToRenderPerBatch={10}
            windowSize={7}
            showsVerticalScrollIndicator
            indicatorStyle={theme.isDark ? 'white' : 'black'}
          />
        )}
      </View>
    </View>
  )
}
