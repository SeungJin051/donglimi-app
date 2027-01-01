import { TextStyle } from 'react-native'

export type ThemeMode = 'system' | 'light' | 'dark'
export type ResolvedColorScheme = 'light' | 'dark'

export interface SemanticStatusPair {
  text: string
  bg: string
}

export interface DepartmentBadgeTone {
  bg: string
  text: string
  border: string
}

export interface AppTheme {
  scheme: ResolvedColorScheme
  isDark: boolean
  brand: {
    bg: string
    weak: string
    normal: string
    cta: string
    strong: string
    heavy: string
    onBrand: string
  }
  background: {
    canvas: string
    layer1: string
    layer2: string
    layer3: string
    overlay: string
    elevated: string
  }
  text: {
    strong: string
    normal: string
    neutral: string
    alternative: string
    disable: string
    onBrand: string
  }
  line: {
    normal: string
    strong: string
    neutral: string
  }
  status: {
    eligible: SemanticStatusPair
    info: SemanticStatusPair
    caution: SemanticStatusPair
    urgent: SemanticStatusPair
    star: string
  }
  departmentTones: Record<string, DepartmentBadgeTone>
}

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
} as const

export const radius = {
  xs: 8,
  sm: 12,
  md: 16,
  lg: 20,
  xl: 24,
  full: 9999,
} as const

export const pressOpacity = {
  icon: 0.6,
  row: 0.72,
  button: 0.85,
  card: 0.88,
} as const

export const tabHeaderLayout = {
  paddingHorizontal: 20,
  rowHeight: 42,
} as const

export const bottomBarLayout = {
  ctaHeight: 54,
} as const

export const chipSizes = {
  badge: { height: 24, borderRadius: radius.full, paddingHorizontal: 8 },
  filter: { height: 30, borderRadius: radius.full, paddingHorizontal: 12 },
  control: { height: 36, borderRadius: radius.full, paddingHorizontal: 14 },
  segment: { height: 42, borderRadius: radius.sm, paddingHorizontal: 12 },
} as const

export const fontFamily = {
  regular: 'Pretendard-Regular',
  medium: 'Pretendard-Medium',
  semibold: 'Pretendard-SemiBold',
  bold: 'Pretendard-Bold',
  extrabold: 'Pretendard-ExtraBold',
} as const

export const typography = {
  head32: {
    fontFamily: fontFamily.bold,
    fontSize: 34,
    lineHeight: 42,
    letterSpacing: -0.6,
  },
  head24: {
    fontFamily: fontFamily.bold,
    fontSize: 24,
    lineHeight: 32,
    letterSpacing: -0.4,
  },
  head20: {
    fontFamily: fontFamily.bold,
    fontSize: 20,
    lineHeight: 28,
    letterSpacing: -0.3,
  },
  head18: {
    fontFamily: fontFamily.bold,
    fontSize: 18,
    lineHeight: 25,
    letterSpacing: -0.2,
  },
  body16Bold: {
    fontFamily: fontFamily.bold,
    fontSize: 16,
    lineHeight: 24,
    letterSpacing: -0.15,
  },
  body16SemiBold: {
    fontFamily: fontFamily.bold,
    fontSize: 16,
    lineHeight: 24,
    letterSpacing: -0.15,
  },
  body16: {
    fontFamily: fontFamily.regular,
    fontSize: 16,
    lineHeight: 24,
    letterSpacing: -0.1,
  },
  body15Bold: {
    fontFamily: fontFamily.bold,
    fontSize: 15,
    lineHeight: 22,
    letterSpacing: -0.12,
  },
  body15SemiBold: {
    fontFamily: fontFamily.bold,
    fontSize: 15,
    lineHeight: 22,
    letterSpacing: -0.12,
  },
  body15Medium: {
    fontFamily: fontFamily.regular,
    fontSize: 15,
    lineHeight: 22,
    letterSpacing: -0.08,
  },
  body15: {
    fontFamily: fontFamily.regular,
    fontSize: 15,
    lineHeight: 22,
    letterSpacing: -0.08,
  },
  body14Bold: {
    fontFamily: fontFamily.bold,
    fontSize: 14,
    lineHeight: 20,
    letterSpacing: -0.1,
  },
  body14SemiBold: {
    fontFamily: fontFamily.bold,
    fontSize: 14,
    lineHeight: 20,
    letterSpacing: -0.1,
  },
  body14Medium: {
    fontFamily: fontFamily.regular,
    fontSize: 14,
    lineHeight: 20,
    letterSpacing: -0.06,
  },
  body14: {
    fontFamily: fontFamily.regular,
    fontSize: 14,
    lineHeight: 20,
    letterSpacing: -0.06,
  },
  body13Bold: {
    fontFamily: fontFamily.bold,
    fontSize: 13,
    lineHeight: 19,
    letterSpacing: -0.08,
  },
  body13SemiBold: {
    fontFamily: fontFamily.bold,
    fontSize: 13,
    lineHeight: 19,
    letterSpacing: -0.08,
  },
  body13Medium: {
    fontFamily: fontFamily.regular,
    fontSize: 13,
    lineHeight: 19,
    letterSpacing: -0.05,
  },
  body13: {
    fontFamily: fontFamily.regular,
    fontSize: 13,
    lineHeight: 19,
    letterSpacing: -0.05,
  },
  caption12Bold: {
    fontFamily: fontFamily.bold,
    fontSize: 12,
    lineHeight: 16,
    letterSpacing: -0.04,
  },
  caption12SemiBold: {
    fontFamily: fontFamily.bold,
    fontSize: 12,
    lineHeight: 16,
    letterSpacing: -0.04,
  },
  caption12Medium: {
    fontFamily: fontFamily.regular,
    fontSize: 12,
    lineHeight: 16,
    letterSpacing: -0.03,
  },
  caption12: {
    fontFamily: fontFamily.regular,
    fontSize: 12,
    lineHeight: 16,
    letterSpacing: -0.03,
  },
  caption10Bold: {
    fontFamily: fontFamily.bold,
    fontSize: 10,
    lineHeight: 14,
    letterSpacing: 0,
  },
  caption10SemiBold: {
    fontFamily: fontFamily.regular,
    fontSize: 10,
    lineHeight: 14,
    letterSpacing: 0,
  },
} as const satisfies Record<string, TextStyle>

export type TypographyVariant = keyof typeof typography

export const tabularNumsStyle: TextStyle = {
  fontVariant: ['tabular-nums'],
}

export const lightTheme: AppTheme = {
  scheme: 'light',
  isDark: false,
  brand: {
    bg: '#F2F7FF',
    weak: '#E8F1FF',
    normal: '#1B64DA',
    cta: '#1B64DA',
    strong: '#0F4BB5',
    heavy: '#09327A',
    onBrand: '#FFFFFF',
  },
  background: {
    canvas: '#FFFFFF',
    layer1: '#FFFFFF',
    layer2: '#F6F7F9',
    layer3: '#EFF1F5',
    overlay: 'rgba(13, 14, 15, 0.45)',
    elevated: '#FFFFFF',
  },
  text: {
    strong: '#111827',
    normal: '#1F2937',
    neutral: '#4B5563',
    alternative: '#6B7280',
    disable: '#9CA3AF',
    onBrand: '#FFFFFF',
  },
  line: {
    normal: '#ECEEF2',
    strong: '#D5DAE2',
    neutral: '#F1F3F6',
  },
  status: {
    eligible: { text: '#1B64DA', bg: '#EFF5FF' },
    info: { text: '#4B5563', bg: '#F3F4F6' },
    caution: { text: '#111827', bg: '#F3F4F6' },
    urgent: { text: '#DC2626', bg: '#FEF2F2' },
    star: '#1B64DA',
  },
  departmentTones: {
    정보광장: { bg: '#EFF5FF', text: '#1B64DA', border: '#C7DFFF' },
    인문사회과학대학: { bg: '#EEF2FF', text: '#4338CA', border: '#C7D2FE' },
    상경대학: { bg: '#ECFDF5', text: '#047857', border: '#A7F3D0' },
    미래융합대학: { bg: '#F5F3FF', text: '#6D28D9', border: '#DDD6FE' },
    의료보건생활대학: { bg: '#FFF1F2', text: '#BE123C', border: '#FECDD3' },
    한의과대학: { bg: '#FFFBEB', text: '#B45309', border: '#FDE68A' },
    공과대학: { bg: '#ECFEFF', text: '#0E7490', border: '#A5F3FC' },
    소프트웨어융합대학: { bg: '#F0F9FF', text: '#0369A1', border: '#BAE6FD' },
    바이오응용공학대학: { bg: '#F0FDF4', text: '#15803D', border: '#BBF7D0' },
    예술디자인체육대학: { bg: '#FDF2F8', text: '#BE185D', border: '#FBCFE8' },
    자유전공학부: { bg: '#FFF7ED', text: '#C2410C', border: '#FED7AA' },
    default: { bg: '#F3F4F6', text: '#4B5563', border: '#E5E7EB' },
  },
}

export const darkTheme: AppTheme = {
  scheme: 'dark',
  isDark: true,
  brand: {
    bg: '#121E33',
    weak: '#182A4A',
    normal: '#4C94FF',
    cta: '#1B64DA',
    strong: '#85B6FF',
    heavy: '#C7DFFF',
    onBrand: '#FFFFFF',
  },
  background: {
    canvas: '#0D0E0F',
    layer1: '#14161A',
    layer2: '#1C1F25',
    layer3: '#252931',
    overlay: 'rgba(0, 0, 0, 0.72)',
    elevated: '#1E2229',
  },
  text: {
    strong: '#F9FAFB',
    normal: '#E5E7EB',
    neutral: '#B0B7C3',
    alternative: '#8B93A1',
    disable: '#5C6370',
    onBrand: '#FFFFFF',
  },
  line: {
    normal: '#232730',
    strong: '#343A46',
    neutral: '#1B1E24',
  },
  status: {
    eligible: { text: '#7AB3FF', bg: '#152540' },
    info: { text: '#B0B7C3', bg: '#22262E' },
    caution: { text: '#E5E7EB', bg: '#22262E' },
    urgent: { text: '#F87171', bg: '#2B1215' },
    star: '#4C94FF',
  },
  departmentTones: {
    정보광장: { bg: '#152540', text: '#7AB3FF', border: '#1E3A66' },
    인문사회과학대학: { bg: '#1E1F3B', text: '#A5B4FC', border: '#312E81' },
    상경대학: { bg: '#122922', text: '#6EE7B7', border: '#065F46' },
    미래융합대학: { bg: '#231A38', text: '#C4B5FD', border: '#4C1D95' },
    의료보건생활대학: { bg: '#2E161E', text: '#FDA4AF', border: '#881337' },
    한의과대학: { bg: '#2C2111', text: '#FCD34D', border: '#78350F' },
    공과대학: { bg: '#122730', text: '#67E8F9', border: '#155E75' },
    소프트웨어융합대학: { bg: '#122536', text: '#7DD3FC', border: '#075985' },
    바이오응용공학대학: { bg: '#14291B', text: '#86EFAC', border: '#166534' },
    예술디자인체육대학: { bg: '#2E1727', text: '#F9A8D4', border: '#831843' },
    자유전공학부: { bg: '#2D1B12', text: '#FDBA74', border: '#7C2D12' },
    default: { bg: '#20242C', text: '#A7AFBC', border: '#2E3440' },
  },
}
