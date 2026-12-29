export type DDayTone = 'urgent' | 'caution' | 'info' | 'eligible' | 'neutral'

export interface DDayResult {
  text: string
  diffDays: number | null
  tone: DDayTone
  targetDate: Date | null
  month: number | null
  isUpcoming: boolean
}

/**
 * 학사일정 날짜 문자열("MM/DD", "MM.DD", "MM/DD~MM/DD", "YYYY.MM.DD" 등)로부터
 * 연도 경계(12월 → 1월/2월)를 안전하게 반영해 D-Day와 시맨틱 톤을 계산합니다.
 */
export function calculateDDay(
  dateString: string,
  academicYear?: string
): DDayResult {
  const today = new Date()
  today.setHours(0, 0, 0, 0)

  const [startRaw] = dateString.split('~')
  const normalized = startRaw.trim().replace(/\./g, '/').replace(/-/g, '/')
  const parts = normalized.split('/').filter(Boolean).map(Number)

  let year = today.getFullYear()
  let month: number
  let day: number

  if (parts.length >= 3 && parts[0] >= 2000) {
    year = parts[0]
    month = parts[1]
    day = parts[2]
  } else if (parts.length >= 2) {
    month = parts[0]
    day = parts[1]
    const parsedAcademicYear = academicYear ? Number(academicYear) : NaN
    if (Number.isFinite(parsedAcademicYear) && parsedAcademicYear >= 2000) {
      // 한국 대학 학사일정: 1~2월은 학년도 다음 해에 속하는 경우가 많음
      year = month <= 2 ? parsedAcademicYear + 1 : parsedAcademicYear
    } else {
      // 연말(10~12월)에 1~2월 일정을 볼 때 내년으로 보정
      if (today.getMonth() >= 9 && month <= 2) {
        year = today.getFullYear() + 1
      } else if (today.getMonth() <= 1 && month >= 10) {
        year = today.getFullYear() - 1
      }
    }
  } else {
    return {
      text: '-',
      diffDays: null,
      tone: 'neutral',
      targetDate: null,
      month: null,
      isUpcoming: false,
    }
  }

  if (
    Number.isNaN(month) ||
    Number.isNaN(day) ||
    month < 1 ||
    month > 12 ||
    day < 1 ||
    day > 31
  ) {
    return {
      text: '-',
      diffDays: null,
      tone: 'neutral',
      targetDate: null,
      month: null,
      isUpcoming: false,
    }
  }

  const targetDate = new Date(year, month - 1, day)
  targetDate.setHours(0, 0, 0, 0)

  const diffTime = targetDate.getTime() - today.getTime()
  const diffDays = Math.round(diffTime / (1000 * 60 * 60 * 24))

  const text =
    diffDays === 0
      ? 'D-Day'
      : diffDays > 0
        ? `D-${diffDays}`
        : `D+${Math.abs(diffDays)}`

  let tone: DDayTone = 'neutral'
  if (diffDays < 0) {
    tone = 'neutral'
  } else if (diffDays <= 3) {
    tone = 'urgent'
  } else if (diffDays <= 7) {
    tone = 'caution'
  } else {
    tone = 'info'
  }

  return {
    text,
    diffDays,
    tone,
    targetDate,
    month,
    isUpcoming: diffDays >= 0,
  }
}
