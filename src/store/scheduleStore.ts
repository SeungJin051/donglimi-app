import AsyncStorage from '@react-native-async-storage/async-storage'
import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'

export interface PersonalSchedule {
  id: string
  title: string
  startDate: string // YYYY-MM-DD
  endDate: string // YYYY-MM-DD
  memo?: string
  noticeLink?: string
  createdAt: number
}

interface ScheduleState {
  personalSchedules: PersonalSchedule[]
  addSchedule: (
    input: Omit<PersonalSchedule, 'id' | 'createdAt'>
  ) => PersonalSchedule
  updateSchedule: (
    id: string,
    patch: Partial<Omit<PersonalSchedule, 'id' | 'createdAt'>>
  ) => void
  removeSchedule: (id: string) => void
  clearSchedules: () => void
}

export const useScheduleStore = create<ScheduleState>()(
  persist(
    (set) => ({
      personalSchedules: [],
      addSchedule: (input) => {
        const created: PersonalSchedule = {
          ...input,
          id: `my-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          createdAt: Date.now(),
        }
        set((state) => ({
          personalSchedules: [created, ...state.personalSchedules],
        }))
        return created
      },
      updateSchedule: (id, patch) =>
        set((state) => ({
          personalSchedules: state.personalSchedules.map((s) =>
            s.id === id ? { ...s, ...patch } : s
          ),
        })),
      removeSchedule: (id) =>
        set((state) => ({
          personalSchedules: state.personalSchedules.filter((s) => s.id !== id),
        })),
      clearSchedules: () => set({ personalSchedules: [] }),
    }),
    {
      name: 'personal-schedules-v1',
      version: 1,
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({
        personalSchedules: state.personalSchedules,
      }),
    }
  )
)
