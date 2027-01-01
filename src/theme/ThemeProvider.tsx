import React, { createContext, useContext, useEffect, useMemo } from 'react'

import * as SystemUI from 'expo-system-ui'
import { useColorScheme } from 'react-native'

import { useThemeStore } from '@/store/themeStore'
import {
  darkTheme,
  lightTheme,
  type AppTheme,
  type ThemeMode,
} from '@/theme/tokens'

interface ThemeContextValue {
  theme: AppTheme
  isDark: boolean
  themeMode: ThemeMode
  setThemeMode: (mode: ThemeMode) => void
}

const ThemeContext = createContext<ThemeContextValue>({
  theme: lightTheme,
  isDark: false,
  themeMode: 'system',
  setThemeMode: () => {},
})

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const systemScheme = useColorScheme()
  const themeMode = useThemeStore((s) => s.themeMode)
  const setThemeMode = useThemeStore((s) => s.setThemeMode)

  const resolvedScheme =
    themeMode === 'system'
      ? systemScheme === 'dark'
        ? 'dark'
        : 'light'
      : themeMode

  const theme = resolvedScheme === 'dark' ? darkTheme : lightTheme

  useEffect(() => {
    SystemUI.setBackgroundColorAsync(theme.background.canvas).catch(() => {})
  }, [theme.background.canvas])

  const value = useMemo<ThemeContextValue>(
    () => ({
      theme,
      isDark: theme.isDark,
      themeMode,
      setThemeMode,
    }),
    [theme, themeMode, setThemeMode]
  )

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
}

export function useTheme() {
  return useContext(ThemeContext)
}
