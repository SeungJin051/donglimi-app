import type { AppTheme, DepartmentBadgeTone } from '@/theme'

// 같은 단과대 소속 학과끼리도 서로 색이 겹치지 않도록 학과명 기준 해시 팔레트 사용
const DEPARTMENT_PALETTE_KEYS = [
  '인문사회과학대학',
  '상경대학',
  '미래융합대학',
  '의료보건생활대학',
  '한의과대학',
  '공과대학',
  '소프트웨어융합대학',
  '바이오응용공학대학',
  '예술디자인체육대학',
  '자유전공학부',
] as const

const FIXED_DEPARTMENT_TONES: Record<string, string> = {
  정보광장: '정보광장',
  동의소식: '정보광장',
  일반공지: '정보광장',
  장학공지: '한의과대학',
  학사공지: '소프트웨어융합대학',
}

function hashDepartmentName(name: string): number {
  let hash = 2166136261
  for (let i = 0; i < name.length; i += 1) {
    hash ^= name.charCodeAt(i)
    hash = Math.imul(hash, 16777619)
  }
  return Math.abs(hash)
}

/**
 * 테마에 맞춘 학과별 고유 배지 컬러 토큰을 반환합니다.
 * 같은 학과는 공지 리스트·인기 공지·스크랩·필터 칩에서 항상 동일한 색상을 유지합니다.
 */
export function getDepartmentTone(
  departmentName: string,
  theme: AppTheme
): DepartmentBadgeTone {
  const normalized = departmentName?.trim()
  if (!normalized) {
    return theme.departmentTones.default
  }

  const fixedKey = FIXED_DEPARTMENT_TONES[normalized]
  if (fixedKey && theme.departmentTones[fixedKey]) {
    return theme.departmentTones[fixedKey]
  }

  const paletteIndex =
    hashDepartmentName(normalized) % DEPARTMENT_PALETTE_KEYS.length
  const toneKey = DEPARTMENT_PALETTE_KEYS[paletteIndex]
  return theme.departmentTones[toneKey] ?? theme.departmentTones.default
}
