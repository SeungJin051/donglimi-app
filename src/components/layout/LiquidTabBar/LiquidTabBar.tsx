import React from 'react'

import { GlassView, isLiquidGlassAvailable } from 'expo-glass-effect'
import * as Haptics from 'expo-haptics'
import { Platform, StyleSheet, TouchableOpacity, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { AppText } from '@/components/ui/primitives'
import { useResponsiveLayout } from '@/hooks/useResponsiveLayout'
import { pressOpacity, useTheme } from '@/theme'
import { scrollTabToTop } from '@/utils/scrollRefs'

export const LIQUID_TAB_BAR_CLEARANCE = 104

interface TabBarRoute {
  key: string
  name: string
  params?: object
}

interface TabBarDescriptor {
  options: {
    title?: string
    tabBarLabel?:
      | string
      | ((props: { focused: boolean; color: string }) => React.ReactNode)
    tabBarAccessibilityLabel?: string
    tabBarIcon?: (props: {
      focused: boolean
      color: string
      size: number
    }) => React.ReactNode
  }
}

export interface LiquidTabBarProps {
  state: {
    index: number
    routes: TabBarRoute[]
  }
  descriptors: Record<string, TabBarDescriptor>
  emitter?: {
    emit: (event: {
      type: 'tabPress' | 'tabLongPress'
      target?: string
      canPreventDefault?: boolean
    }) => { defaultPrevented?: boolean }
  }
  navigateToTab?: (routeKey: string) => void
  navigation?: {
    emit: (event: {
      type: string
      target?: string
      canPreventDefault?: boolean
    }) => { defaultPrevented?: boolean }
    navigate: (name: string, params?: object) => void
  }
}

export function LiquidTabBar({
  state,
  descriptors,
  emitter,
  navigateToTab,
  navigation,
}: LiquidTabBarProps) {
  const { theme, isDark } = useTheme()
  const insets = useSafeAreaInsets()
  const { isTabletOrFoldable } = useResponsiveLayout()

  const useNativeGlass = Platform.OS === 'ios' && isLiquidGlassAvailable()
  const bottomOffset = Math.max(insets.bottom, 12)

  const content = (
    <View style={styles.row}>
      {state.routes.map((route, index) => {
        const descriptor = descriptors[route.key]
        const options = descriptor?.options ?? {}
        const isFocused = state.index === index

        const label =
          typeof options.tabBarLabel === 'string'
            ? options.tabBarLabel
            : (options.title ?? route.name)

        const tintColor = isFocused
          ? theme.brand.normal
          : isDark
            ? '#D1D7E2'
            : '#374151'

        const handlePress = () => {
          const event = emitter
            ? emitter.emit({
                type: 'tabPress',
                target: route.key,
                canPreventDefault: true,
              })
            : navigation?.emit({
                type: 'tabPress',
                target: route.key,
                canPreventDefault: true,
              })

          if (isFocused) {
            Haptics.selectionAsync().catch(() => {})
            scrollTabToTop(route.name)
            return
          }

          if (!event?.defaultPrevented) {
            Haptics.selectionAsync().catch(() => {})
            if (navigateToTab) {
              navigateToTab(route.key)
            } else {
              navigation?.navigate(route.name, route.params)
            }
          }
        }

        const handleLongPress = () => {
          if (emitter) {
            emitter.emit({
              type: 'tabLongPress',
              target: route.key,
            })
          } else {
            navigation?.emit({
              type: 'tabLongPress',
              target: route.key,
            })
          }
        }

        return (
          <TouchableOpacity
            key={route.key}
            accessibilityRole="button"
            accessibilityState={isFocused ? { selected: true } : {}}
            accessibilityLabel={options.tabBarAccessibilityLabel ?? label}
            onPress={handlePress}
            onLongPress={handleLongPress}
            activeOpacity={pressOpacity.button}
            style={[
              styles.tabItem,
              isFocused && {
                backgroundColor: isDark
                  ? 'rgba(76, 148, 255, 0.22)'
                  : 'rgba(27, 100, 218, 0.12)',
              },
            ]}
          >
            {options.tabBarIcon?.({
              focused: isFocused,
              color: tintColor,
              size: 21,
            })}
            <AppText
              variant={isFocused ? 'caption10Bold' : 'caption10SemiBold'}
              color={tintColor}
              numberOfLines={1}
              style={styles.label}
            >
              {label}
            </AppText>
          </TouchableOpacity>
        )
      })}
    </View>
  )

  return (
    <View
      pointerEvents="box-none"
      style={[
        styles.wrapper,
        {
          bottom: bottomOffset,
        },
      ]}
    >
      <View
        style={[
          styles.shadowShell,
          {
            maxWidth: isTabletOrFoldable ? 480 : 440,
            boxShadow: isDark
              ? '0 8px 20px rgba(0, 0, 0, 0.36)'
              : '0 6px 16px rgba(15, 23, 42, 0.12)',
          },
        ]}
      >
        {useNativeGlass ? (
          <GlassView
            glassEffectStyle="regular"
            isInteractive
            colorScheme={isDark ? 'dark' : 'light'}
            style={[
              styles.glassPill,
              {
                backgroundColor: isDark
                  ? 'rgba(16, 18, 24, 0.42)'
                  : 'rgba(244, 246, 250, 0.62)',
                borderColor: isDark
                  ? 'rgba(255, 255, 255, 0.16)'
                  : 'rgba(15, 23, 42, 0.10)',
              },
            ]}
          >
            {content}
          </GlassView>
        ) : (
          <View
            style={[
              styles.glassPill,
              {
                backgroundColor: isDark
                  ? 'rgba(24, 27, 33, 0.94)'
                  : 'rgba(248, 249, 252, 0.96)',
                borderColor: isDark
                  ? 'rgba(255, 255, 255, 0.14)'
                  : 'rgba(15, 23, 42, 0.10)',
              },
            ]}
          >
            {content}
          </View>
        )}
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  wrapper: {
    position: 'absolute',
    left: 16,
    right: 16,
    alignItems: 'center',
  },
  shadowShell: {
    width: '100%',
    maxWidth: 440,
    borderRadius: 32,
  },
  glassPill: {
    width: '100%',
    borderRadius: 32,
    borderWidth: 1,
    overflow: 'hidden',
    paddingHorizontal: 6,
    paddingVertical: 6,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 2,
  },
  tabItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 7,
    borderRadius: 24,
    gap: 2,
  },
  label: {
    marginTop: 1,
  },
})
