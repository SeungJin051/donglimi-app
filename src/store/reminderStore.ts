import AsyncStorage from '@react-native-async-storage/async-storage'
import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'

export interface LocalReminder {
  key: string
  notificationId: string
  title: string
  triggerAt: number
  type: 'academic' | 'notice'
  link?: string
}

interface ReminderState {
  reminders: Record<string, LocalReminder>
  setReminder: (reminder: LocalReminder) => void
  removeReminder: (key: string) => void
  pruneExpired: () => void
  clearReminders: () => void
}

export const useReminderStore = create<ReminderState>()(
  persist(
    (set) => ({
      reminders: {},
      setReminder: (reminder) =>
        set((state) => ({
          reminders: { ...state.reminders, [reminder.key]: reminder },
        })),
      removeReminder: (key) =>
        set((state) => {
          const next = { ...state.reminders }
          delete next[key]
          return { reminders: next }
        }),
      pruneExpired: () =>
        set((state) => {
          const now = Date.now()
          const next: Record<string, LocalReminder> = {}
          for (const [k, v] of Object.entries(state.reminders)) {
            if (v.triggerAt > now) {
              next[k] = v
            }
          }
          return { reminders: next }
        }),
      clearReminders: () => set({ reminders: {} }),
    }),
    {
      name: 'local-reminders-v1',
      version: 1,
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({ reminders: state.reminders }),
    }
  )
)
