import AsyncStorage from '@react-native-async-storage/async-storage'
import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'

import { NotificationSettings } from '@/types/notification.type'

interface NotificationStore extends NotificationSettings {
  setNotificationSettings: (settings: NotificationSettings) => void
  setSelectedCollege: (college: string | null) => void
  setSelectedDepartment: (department: string | null) => void
  toggleKeyword: (keyword: string) => void
  setSelectedKeywords: (keywords: string[]) => void
  setNotificationEnabled: (enabled: boolean) => void
  resetSettings: () => void
}

const initialState: NotificationSettings = {
  selectedCollege: null,
  selectedDepartment: null,
  selectedKeywords: [],
  notificationEnabled: false,
}

export const useNotificationStore = create<NotificationStore>()(
  persist(
    (set) => ({
      ...initialState,
      setNotificationSettings: (settings) => set(settings),
      setSelectedCollege: (college) =>
        set((state) =>
          state.selectedCollege === college
            ? state
            : { selectedCollege: college, selectedDepartment: null }
        ),
      setSelectedDepartment: (department) =>
        set({ selectedDepartment: department }),
      toggleKeyword: (keyword) =>
        set((state) => {
          const currentKeywords = Array.isArray(state.selectedKeywords)
            ? state.selectedKeywords
            : []
          return {
            selectedKeywords: currentKeywords.includes(keyword)
              ? currentKeywords.filter((k) => k !== keyword)
              : [...currentKeywords, keyword],
          }
        }),
      setSelectedKeywords: (keywords) =>
        set({ selectedKeywords: Array.isArray(keywords) ? keywords : [] }),
      setNotificationEnabled: (enabled) =>
        set({ notificationEnabled: enabled }),
      resetSettings: () => set(initialState),
    }),
    {
      name: 'notification-storage',
      version: 1,
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({
        selectedCollege: state.selectedCollege,
        selectedDepartment: state.selectedDepartment,
        selectedKeywords: state.selectedKeywords,
        notificationEnabled: state.notificationEnabled,
      }),
      migrate: (persistedState: unknown) => {
        if (!persistedState || typeof persistedState !== 'object') {
          return initialState
        }
        const raw = persistedState as Partial<NotificationSettings>
        return {
          selectedCollege:
            typeof raw.selectedCollege === 'string'
              ? raw.selectedCollege
              : null,
          selectedDepartment:
            typeof raw.selectedDepartment === 'string'
              ? raw.selectedDepartment
              : null,
          selectedKeywords: Array.isArray(raw.selectedKeywords)
            ? raw.selectedKeywords.filter(
                (k): k is string => typeof k === 'string'
              )
            : [],
          notificationEnabled:
            typeof raw.notificationEnabled === 'boolean'
              ? raw.notificationEnabled
              : false,
        }
      },
    }
  )
)
