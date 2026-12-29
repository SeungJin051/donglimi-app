import React from 'react'

import { Ionicons } from '@expo/vector-icons'
import { Tabs } from 'expo-router'
import { Platform, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { HomeHeader } from '@/components/layout/HomeHeader'
import { NotificationHeader } from '@/components/layout/NotificationHeader'
import { ScrapHeader } from '@/components/layout/ScrapHeader/ScrapHeader'
import { SettingHeader } from '@/components/layout/SettingHeader/SettingHeader'
import { UtilHeader } from '@/components/layout/UtilHeader/UtilHeader'
import { OfflineToastBridge } from '@/components/network/OfflineToastBridge'
import { AppText } from '@/components/ui/primitives'
import { useNotificationCacheStore } from '@/store/notificationCacheStore'
import { fontFamily, useTheme } from '@/theme'

export default function TabLayout() {
  const { theme } = useTheme()
  const insets = useSafeAreaInsets()

  // 알림함 캐시 기준 안읽음 배지 카운트
  const unreadCount = useNotificationCacheStore((s) => {
    const unreadItems = s.scopes.unread.items
    if (unreadItems.length > 0) return unreadItems.length
    return s.scopes.all.items.filter((x) => !x.read).length
  })

  const bottomInset = Math.max(insets.bottom, Platform.OS === 'ios' ? 12 : 8)

  return (
    <>
      <OfflineToastBridge />
      <Tabs
        screenOptions={{
          tabBarActiveTintColor: theme.brand.normal,
          tabBarInactiveTintColor: theme.text.alternative,
          tabBarShowLabel: true,
          tabBarLabelStyle: {
            fontFamily: fontFamily.semibold,
            fontSize: 10,
            lineHeight: 14,
            marginTop: 2,
          },
          tabBarStyle: {
            backgroundColor: theme.background.layer1,
            borderTopWidth: 1,
            borderTopColor: theme.line.normal,
            elevation: 0,
            height: 54 + bottomInset,
            paddingTop: 6,
            paddingBottom: bottomInset,
          },
          sceneStyle: {
            backgroundColor: theme.background.canvas,
          },
        }}
      >
        <Tabs.Screen
          name="index"
          options={{
            headerShown: true,
            title: '홈',
            tabBarIcon: ({ color, focused }) => (
              <Ionicons
                name={focused ? 'home' : 'home-outline'}
                color={
                  typeof color === 'string' ? color : theme.text.alternative
                }
                size={23}
              />
            ),
            header: () => <HomeHeader />,
          }}
          listeners={({ navigation }) => ({
            focus: () => {
              navigation.getParent()?.setOptions({ swipeEnabled: true })
            },
            blur: () => {
              navigation.getParent()?.setOptions({ swipeEnabled: false })
            },
          })}
        />
        <Tabs.Screen
          name="notification"
          options={{
            title: '알림',
            tabBarIcon: ({ color, focused }) => (
              <View>
                <Ionicons
                  name={focused ? 'notifications' : 'notifications-outline'}
                  color={
                    typeof color === 'string' ? color : theme.text.alternative
                  }
                  size={23}
                />
                {unreadCount > 0 && (
                  <View
                    className="absolute -right-2 -top-1 min-w-[16px] items-center justify-center rounded-full px-1"
                    style={{
                      height: 16,
                      backgroundColor: theme.status.urgent.text,
                    }}
                  >
                    <AppText
                      variant="caption10Bold"
                      color={theme.brand.onBrand}
                      tabular
                    >
                      {unreadCount > 9 ? '9+' : unreadCount}
                    </AppText>
                  </View>
                )}
              </View>
            ),
            header: () => <NotificationHeader />,
          }}
        />
        <Tabs.Screen
          name="util"
          options={{
            title: '캠퍼스',
            tabBarIcon: ({ color, focused }) => (
              <Ionicons
                name={focused ? 'calendar' : 'calendar-outline'}
                color={
                  typeof color === 'string' ? color : theme.text.alternative
                }
                size={23}
              />
            ),
            header: () => <UtilHeader />,
          }}
        />
        <Tabs.Screen
          name="scrap"
          options={{
            title: '스크랩',
            tabBarIcon: ({ color, focused }) => (
              <Ionicons
                name={focused ? 'bookmark' : 'bookmark-outline'}
                color={
                  typeof color === 'string' ? color : theme.text.alternative
                }
                size={23}
              />
            ),
            header: () => <ScrapHeader />,
          }}
        />
        <Tabs.Screen
          name="setting"
          options={{
            title: '설정',
            tabBarIcon: ({ color, focused }) => (
              <Ionicons
                name={focused ? 'settings' : 'settings-outline'}
                color={
                  typeof color === 'string' ? color : theme.text.alternative
                }
                size={23}
              />
            ),
            header: () => <SettingHeader />,
          }}
        />
      </Tabs>
    </>
  )
}
