import { useQuery } from '@tanstack/react-query'
import { doc, getDoc, Timestamp } from 'firebase/firestore'

import { requireDb } from '@/config/firebaseConfig'

export interface AcademicScheduleItem {
  id: number
  title: string
  date: string
}

export interface AcademicScheduleDoc {
  schedules: AcademicScheduleItem[]
  academic_year: string
  semester: string
  url: string
  updated_at?: Timestamp
}

const DEFAULT_SCHEDULE_URL = 'https://www.deu.ac.kr/www/scheduleList.do'

async function fetchAcademicScheduleDoc(): Promise<AcademicScheduleDoc> {
  const firestoreDb = requireDb()
  const docRef = doc(firestoreDb, 'academic_schedules', 'current')
  const docSnap = await getDoc(docRef)

  if (!docSnap.exists()) {
    return {
      schedules: [],
      academic_year: String(new Date().getFullYear()),
      semester: '',
      url: DEFAULT_SCHEDULE_URL,
    }
  }

  const data = docSnap.data() as Partial<AcademicScheduleDoc>
  return {
    schedules: Array.isArray(data.schedules) ? data.schedules : [],
    academic_year:
      typeof data.academic_year === 'string'
        ? data.academic_year
        : String(new Date().getFullYear()),
    semester: typeof data.semester === 'string' ? data.semester : '',
    url: data.url || DEFAULT_SCHEDULE_URL,
    updated_at: data.updated_at,
  }
}

/**
 * Firestore에서 학사일정을 React Query 캐시(6시간 staleTime)로 가져옵니다.
 * 탭 전환마다 중복 Firestore 읽기가 발생하지 않도록 비용을 최적화했습니다.
 */
export function useAcademicSchedule() {
  const query = useQuery({
    queryKey: ['academic-schedule', 'current'],
    queryFn: fetchAcademicScheduleDoc,
    staleTime: 1000 * 60 * 60 * 6,
    gcTime: 1000 * 60 * 60 * 24,
  })

  return {
    schedules: query.data?.schedules ?? [],
    academicYear: query.data?.academic_year ?? String(new Date().getFullYear()),
    semester: query.data?.semester ?? '',
    url: query.data?.url ?? DEFAULT_SCHEDULE_URL,
    isLoading: query.isLoading,
    isRefetching: query.isRefetching,
    error: query.error ? '학사일정을 불러오지 못했어요.' : null,
    refetch: query.refetch,
  }
}
