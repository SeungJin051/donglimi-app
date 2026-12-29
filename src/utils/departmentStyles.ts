import { DEPARTMENT_LIST } from '@/constants/departments'
import type { AppTheme, DepartmentBadgeTone } from '@/theme'

// 카테고리별 정규화 키 (부속기관/대학원/동의소식/의료·보건·생활대학 포함)
const CATEGORY_TONE_KEY_MAP: Record<string, string> = {
  정보광장: '정보광장',
  동의소식: '정보광장',
  대학원: '공과대학',
  부속기관: '상경대학',
  인문사회과학대학: '인문사회과학대학',
  상경대학: '상경대학',
  미래융합대학: '미래융합대학',
  '의료·보건·생활대학': '의료보건생활대학',
  의료보건생활대학: '의료보건생활대학',
  한의과대학: '한의과대학',
  공과대학: '공과대학',
  소프트웨어융합대학: '소프트웨어융합대학',
  바이오응용공학대학: '바이오응용공학대학',
  예술디자인체육대학: '예술디자인체육대학',
  자유전공학부: '자유전공학부',
}

// 앱 시작 시 1회 생성: 먼저 등록된 구체적 카테고리(대학원/부속기관)를 우선 유지
const departmentToCategoryMap = new Map<string, string>()
DEPARTMENT_LIST.forEach((item) => {
  if (!departmentToCategoryMap.has(item.name)) {
    departmentToCategoryMap.set(item.name, item.category)
  }
})

/**
 * 테마에 맞춘 학과/카테고리 배지 컬러 토큰을 반환합니다.
 */
export function getDepartmentTone(
  departmentName: string,
  theme: AppTheme
): DepartmentBadgeTone {
  const category = departmentToCategoryMap.get(departmentName)
  const toneKey = category ? CATEGORY_TONE_KEY_MAP[category] : undefined

  if (toneKey && theme.departmentTones[toneKey]) {
    return theme.departmentTones[toneKey]
  }
  return theme.departmentTones.default
}
