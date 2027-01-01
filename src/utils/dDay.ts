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

export interface ParsedDateRange {
  startDate: Date | null
  endDate: Date | null
}

function parseSinglePart(
  raw: string,
  academicYear?: string,
  referenceStart?: Date | null
): Date | null {
  const today = new Date()
  today.setHours(0, 0, 0, 0)

  const normalized = raw.trim().replace(/\./g, '/').replace(/-/g, '/')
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
    if (referenceStart) {
      year = referenceStart.getFullYear()
      if (month < referenceStart.getMonth() + 1) {
        year += 1
      }
    } else {
      const parsedAcademicYear = academicYear ? Number(academicYear) : NaN
      if (Number.isFinite(parsedAcademicYear) && parsedAcademicYear >= 2000) {
        year = month <= 2 ? parsedAcademicYear + 1 : parsedAcademicYear
      } else if (today.getMonth() >= 9 && month <= 2) {
        year = today.getFullYear() + 1
      } else if (today.getMonth() <= 1 && month >= 10) {
        year = today.getFullYear() - 1
      }
    }
  } else {
    return null
  }

  if (
    Number.isNaN(month) ||
    Number.isNaN(day) ||
    month < 1 ||
    month > 12 ||
    day < 1 ||
    day > 31
  ) {
    return null
  }

  const d = new Date(year, month - 1, day)
  d.setHours(0, 0, 0, 0)
  return Number.isNaN(d.getTime()) ? null : d
}

/**
 * "MM/DD ~ MM/DD", "MM/DD", "YYYY.MM.DD ~ YYYY.MM.DD" 문자열에서 시작일과 마감일을 파싱합니다.
 */
export function parseDateRange(
  dateString: string,
  academicYear?: string
): ParsedDateRange {
  const segments = dateString.split('~').map((s) => s.trim())
  const startDate = parseSinglePart(segments[0] ?? '', academicYear)
  if (!startDate) return { startDate: null, endDate: null }

  if (segments.length >= 2 && segments[1]) {
    const endDate = parseSinglePart(segments[1], academicYear, startDate)
    if (endDate && endDate.getTime() >= startDate.getTime()) {
      return { startDate, endDate }
    }
  }

  return { startDate, endDate: new Date(startDate.getTime()) }
}

/** 로컬 타임존 기준 "YYYY-MM-DD" 키 생성 */
export function toDateKey(date: Date): string {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

/** "YYYY-MM-DD" 키를 로컬 자정 Date로 파싱 */
export function parseDateKey(key: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(key.trim())
  if (!match) return null
  const y = Number(match[1])
  const m = Number(match[2])
  const d = Number(match[3])
  if (m < 1 || m > 12 || d < 1 || d > 31) return null
  const date = new Date(y, m - 1, d)
  date.setHours(0, 0, 0, 0)
  if (
    date.getFullYear() !== y ||
    date.getMonth() !== m - 1 ||
    date.getDate() !== d
  ) {
    return null
  }
  return date
}

export function formatDotDate(date: Date): string {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}.${m}.${d}`
}

export interface ScheduleStatus {
  badgeText: string
  tone: DDayTone
  isOngoing: boolean
  isPast: boolean
  daysUntilStart: number
  daysUntilEnd: number
}

export function getScheduleStatus(
  startDate: Date,
  endDate: Date,
  options?: { isDeadline?: boolean }
): ScheduleStatus {
  const today = new Date()
  today.setHours(0, 0, 0, 0)

  const msPerDay = 1000 * 60 * 60 * 24
  const daysUntilStart = Math.round(
    (startDate.getTime() - today.getTime()) / msPerDay
  )
  const daysUntilEnd = Math.round(
    (endDate.getTime() - today.getTime()) / msPerDay
  )
  const isSingleDayEvent =
    startDate.getTime() === endDate.getTime() && !options?.isDeadline

  if (daysUntilEnd < 0) {
    return {
      badgeText: isSingleDayEvent ? '종료' : '마감됨',
      tone: 'neutral',
      isOngoing: false,
      isPast: true,
      daysUntilStart,
      daysUntilEnd,
    }
  }

  if (daysUntilEnd === 0) {
    return {
      badgeText: isSingleDayEvent ? '오늘' : '오늘 마감',
      tone: 'urgent',
      isOngoing: true,
      isPast: false,
      daysUntilStart,
      daysUntilEnd,
    }
  }

  if (daysUntilStart <= 0) {
    return {
      badgeText: `진행중 · D-${daysUntilEnd}`,
      tone: daysUntilEnd <= 3 ? 'urgent' : 'eligible',
      isOngoing: true,
      isPast: false,
      daysUntilStart,
      daysUntilEnd,
    }
  }

  return {
    badgeText: isSingleDayEvent
      ? `D-${daysUntilEnd}`
      : `마감 D-${daysUntilEnd}`,
    tone: daysUntilStart <= 3 ? 'caution' : 'info',
    isOngoing: false,
    isPast: false,
    daysUntilStart,
    daysUntilEnd,
  }
}

function makeValidDate(year: number, month: number, day: number): Date | null {
  if (month < 1 || month > 12 || day < 1 || day > 31) return null
  const d = new Date(year, month - 1, day)
  d.setHours(0, 0, 0, 0)
  if (
    d.getFullYear() !== year ||
    d.getMonth() !== month - 1 ||
    d.getDate() !== day
  ) {
    return null
  }
  return d
}

function resolveImplicitYear(month: number, day: number, today: Date): number {
  const curYear = today.getFullYear()
  const candidate = makeValidDate(curYear, month, day)
  if (!candidate) return curYear
  // 이미 60일 이상 지난 월/일이면 다음 해 일정으로 추정
  const diffDays =
    (candidate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24)
  return diffDays < -60 ? curYear + 1 : curYear
}

/**
 * 공지 제목이나 본문 텍스트에서 신청 기간/마감일 날짜 패턴을 자동 추출합니다.
 * 예: "2027.03.15 ~ 2027.03.22", "3월 15일 ~ 3월 22일", "~ 4.20까지", "4/20 마감"
 */
export function extractDeadlineFromText(
  text: string
): { startDate: string; endDate: string } | null {
  if (!text) return null
  const normalized = text.replace(/\s+/g, ' ').trim()
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const todayKey = toDateKey(today)

  // 1) YYYY.MM.DD ~ YYYY.MM.DD 또는 YYYY.MM.DD ~ MM.DD
  const fullRangeRe =
    /(20\d{2})[./-]\s*(\d{1,2})[./-]\s*(\d{1,2})(?:\([^)]*\))?\s*[~～-]\s*(?:(20\d{2})[./-])?\s*(\d{1,2})[./-]\s*(\d{1,2})/
  const fullRange = fullRangeRe.exec(normalized)
  if (fullRange) {
    const sy = Number(fullRange[1])
    const sm = Number(fullRange[2])
    const sd = Number(fullRange[3])
    const em = Number(fullRange[5])
    const ed = Number(fullRange[6])
    const ey = fullRange[4] ? Number(fullRange[4]) : em < sm ? sy + 1 : sy
    const start = makeValidDate(sy, sm, sd)
    const end = makeValidDate(ey, em, ed)
    if (start && end && end.getTime() >= start.getTime()) {
      return { startDate: toDateKey(start), endDate: toDateKey(end) }
    }
  }

  // 2) M월 D일 ~ (M월) D일
  const korRangeRe =
    /(?:(20\d{2})년\s*)?(\d{1,2})월\s*(\d{1,2})일?(?:\([^)]*\))?\s*[~～-]\s*(?:(20\d{2})년\s*)?(?:(\d{1,2})월\s*)?(\d{1,2})일/
  const korRange = korRangeRe.exec(normalized)
  if (korRange) {
    const sm = Number(korRange[2])
    const sd = Number(korRange[3])
    const sy = korRange[1]
      ? Number(korRange[1])
      : resolveImplicitYear(sm, sd, today)
    const em = korRange[5] ? Number(korRange[5]) : sm
    const ed = Number(korRange[6])
    const ey = korRange[4] ? Number(korRange[4]) : em < sm ? sy + 1 : sy
    const start = makeValidDate(sy, sm, sd)
    const end = makeValidDate(ey, em, ed)
    if (start && end && end.getTime() >= start.getTime()) {
      return { startDate: toDateKey(start), endDate: toDateKey(end) }
    }
  }

  // 3) M.D ~ M.D 또는 M/D ~ M/D
  const shortRangeRe =
    /(?:^|[^\d])(\d{1,2})[./](\d{1,2})(?:\([^)]*\))?\s*[~～]\s*(\d{1,2})[./](\d{1,2})(?:[^\d]|$)/
  const shortRange = shortRangeRe.exec(normalized)
  if (shortRange) {
    const sm = Number(shortRange[1])
    const sd = Number(shortRange[2])
    const em = Number(shortRange[3])
    const ed = Number(shortRange[4])
    const sy = resolveImplicitYear(sm, sd, today)
    const ey = em < sm ? sy + 1 : sy
    const start = makeValidDate(sy, sm, sd)
    const end = makeValidDate(ey, em, ed)
    if (start && end && end.getTime() >= start.getTime()) {
      return { startDate: toDateKey(start), endDate: toDateKey(end) }
    }
  }

  // 4) 단일 마감일 패턴 ("~ 2027.04.20", "2027.04.20까지", "4월 20일까지", "4/20 마감")
  const singleFullRe =
    /(?:[~～]\s*)?(20\d{2})[./-]\s*(\d{1,2})[./-]\s*(\d{1,2})(?:\([^)]*\))?\s*(?:까지|마감)?/
  const singleFull = singleFullRe.exec(normalized)
  if (singleFull) {
    const y = Number(singleFull[1])
    const m = Number(singleFull[2])
    const d = Number(singleFull[3])
    const end = makeValidDate(y, m, d)
    if (end) {
      const endKey = toDateKey(end)
      return {
        startDate: endKey >= todayKey ? todayKey : endKey,
        endDate: endKey,
      }
    }
  }

  const singleKorRe =
    /(?:[~～]\s*)?(?:(20\d{2})년\s*)?(\d{1,2})월\s*(\d{1,2})일(?:\([^)]*\))?\s*(?:까지|마감)/
  const singleKor = singleKorRe.exec(normalized)
  if (singleKor) {
    const m = Number(singleKor[2])
    const d = Number(singleKor[3])
    const y = singleKor[1]
      ? Number(singleKor[1])
      : resolveImplicitYear(m, d, today)
    const end = makeValidDate(y, m, d)
    if (end) {
      const endKey = toDateKey(end)
      return {
        startDate: endKey >= todayKey ? todayKey : endKey,
        endDate: endKey,
      }
    }
  }

  return null
}
