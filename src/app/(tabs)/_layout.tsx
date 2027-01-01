import React from 'react'

import { Ionicons } from '@expo/vector-icons'
import { Tabs } from 'expo-router'

import { HomeHeader } from '@/components/layout/HomeHeader'
import {
  LiquidTabBar,
  type LiquidTabBarProps,
} from '@/components/layout/LiquidTabBar/LiquidTabBar'
import { ScheduleHeader } from '@/components/layout/ScheduleHeader/ScheduleHeader'
import { ScrapHeader } from '@/components/layout/ScrapHeader/ScrapHeader'
import { SettingHeader } from '@/components/layout/SettingHeader/SettingHeader'
import { UtilHeader } from '@/components/layout/UtilHeader/UtilHeader'
import { OfflineToastBridge } from '@/components/network/OfflineToastBridge'
import { useTheme } from '@/theme'

export default function TabLayout() {
  const { theme } = useTheme()

  return (
    <>
      <OfflineToastBridge />
      <Tabs
        tabBar={(props) => (
          <LiquidTabBar {...(props as unknown as LiquidTabBarProps)} />
        )}
        screenOptions={{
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
                size={21}
              />
            ),
            header: () => <UtilHeader />,
          }}
        />
        <Tabs.Screen
          name="notices"
          options={{
            headerShown: true,
            title: '공지',
            tabBarIcon: ({ color, focused }) => (
              <Ionicons
                name={focused ? 'megaphone' : 'megaphone-outline'}
                color={
                  typeof color === 'string' ? color : theme.text.alternative
                }
                size={21}
              />
            ),
            header: () => <HomeHeader />,
          }}
        />
        <Tabs.Screen
          name="schedule"
          options={{
            headerShown: true,
            title: '일정',
            tabBarIcon: ({ color, focused }) => (
              <Ionicons
                name={focused ? 'calendar' : 'calendar-outline'}
                color={
                  typeof color === 'string' ? color : theme.text.alternative
                }
                size={21}
              />
            ),
            header: () => <ScheduleHeader />,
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
                size={21}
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
                size={21}
              />
            ),
            header: () => <SettingHeader />,
          }}
        />
      </Tabs>
    </>
  )
}
