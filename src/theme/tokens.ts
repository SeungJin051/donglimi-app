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
    fontFamily: fontFamily.extrabold,
    fontSize: 32,
    lineHeight: 42,
    letterSpacing: -0.4,
  },
  head24: {
    fontFamily: fontFamily.extrabold,
    fontSize: 24,
    lineHeight: 32,
    letterSpacing: -0.3,
  },
  head20: {
    fontFamily: fontFamily.bold,
    fontSize: 20,
    lineHeight: 28,
    letterSpacing: -0.2,
  },
  head18: {
    fontFamily: fontFamily.bold,
    fontSize: 18,
    lineHeight: 25,
    letterSpacing: -0.15,
  },
  body16Bold: {
    fontFamily: fontFamily.bold,
    fontSize: 16,
    lineHeight: 24,
    letterSpacing: -0.08,
  },
  body16SemiBold: {
    fontFamily: fontFamily.semibold,
    fontSize: 16,
    lineHeight: 24,
    letterSpacing: -0.08,
  },
  body16: {
    fontFamily: fontFamily.regular,
    fontSize: 16,
    lineHeight: 24,
    letterSpacing: -0.08,
  },
  body15Bold: {
    fontFamily: fontFamily.bold,
    fontSize: 15,
    lineHeight: 22,
    letterSpacing: -0.07,
  },
  body15SemiBold: {
    fontFamily: fontFamily.semibold,
    fontSize: 15,
    lineHeight: 22,
    letterSpacing: -0.07,
  },
  body15Medium: {
    fontFamily: fontFamily.medium,
    fontSize: 15,
    lineHeight: 22,
    letterSpacing: -0.07,
  },
  body15: {
    fontFamily: fontFamily.regular,
    fontSize: 15,
    lineHeight: 22,
    letterSpacing: -0.07,
  },
  body14Bold: {
    fontFamily: fontFamily.bold,
    fontSize: 14,
    lineHeight: 20,
    letterSpacing: -0.06,
  },
  body14SemiBold: {
    fontFamily: fontFamily.semibold,
    fontSize: 14,
    lineHeight: 20,
    letterSpacing: -0.06,
  },
  body14Medium: {
    fontFamily: fontFamily.medium,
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
    letterSpacing: -0.06,
  },
  body13SemiBold: {
    fontFamily: fontFamily.semibold,
    fontSize: 13,
    lineHeight: 19,
    letterSpacing: -0.06,
  },
  body13Medium: {
    fontFamily: fontFamily.medium,
    fontSize: 13,
    lineHeight: 19,
    letterSpacing: -0.06,
  },
  body13: {
    fontFamily: fontFamily.regular,
    fontSize: 13,
    lineHeight: 19,
    letterSpacing: -0.06,
  },
  caption12Bold: {
    fontFamily: fontFamily.bold,
    fontSize: 12,
    lineHeight: 16,
    letterSpacing: -0.04,
  },
  caption12SemiBold: {
    fontFamily: fontFamily.semibold,
    fontSize: 12,
    lineHeight: 16,
    letterSpacing: -0.04,
  },
  caption12Medium: {
    fontFamily: fontFamily.medium,
    fontSize: 12,
    lineHeight: 16,
    letterSpacing: -0.04,
  },
  caption12: {
    fontFamily: fontFamily.regular,
    fontSize: 12,
    lineHeight: 16,
    letterSpacing: -0.04,
  },
  caption10Bold: {
    fontFamily: fontFamily.bold,
    fontSize: 10,
    lineHeight: 14,
    letterSpacing: 0,
  },
  caption10SemiBold: {
    fontFamily: fontFamily.semibold,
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
    weak: '#E6F0FF',
    normal: '#1B64DA',
    cta: '#0F4BB5',
    strong: '#0F4BB5',
    heavy: '#09327A',
    onBrand: '#FFFFFF',
  },
  background: {
    canvas: '#F6F7F9',
    layer1: '#FFFFFF',
    layer2: '#F8F9FB',
    layer3: '#F2F3F6',
    overlay: 'rgba(13, 14, 15, 0.48)',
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
    normal: '#E8EBF0',
    strong: '#D1D6DF',
    neutral: '#EFF1F5',
  },
  status: {
    eligible: { text: '#04784E', bg: '#ECF8F4' },
    info: { text: '#0369A1', bg: '#E9F4FB' },
    caution: { text: '#8F5600', bg: '#FAF3E8' },
    urgent: { text: '#C81E32', bg: '#FDF3F4' },
    star: '#F5B400',
  },
  departmentTones: {
    정보광장: { bg: '#EBF3FF', text: '#1453B8', border: '#D4E4FF' },
    인문사회과학대학: { bg: '#FFF1F2', text: '#BE123C', border: '#FFE4E6' },
    상경대학: { bg: '#ECFDF5', text: '#047857', border: '#D1FAE5' },
    미래융합대학: { bg: '#F0F9FF', text: '#0369A1', border: '#E0F2FE' },
    의료보건생활대학: { bg: '#F0FDFA', text: '#0F766E', border: '#CCFBF1' },
    한의과대학: { bg: '#FFFBEB', text: '#B45309', border: '#FEF3C7' },
    공과대학: { bg: '#EEF2FF', text: '#4338CA', border: '#E0E7FF' },
    소프트웨어융합대학: { bg: '#ECFEFF', text: '#0E7490', border: '#CFFAFE' },
    바이오응용공학대학: { bg: '#F7FEE7', text: '#4D7C0F', border: '#ECFCCB' },
    예술디자인체육대학: { bg: '#FDF4FF', text: '#A21CAF', border: '#FAE8FF' },
    자유전공학부: { bg: '#F5F3FF', text: '#6D28D9', border: '#EDE9FE' },
    default: { bg: '#F2F3F6', text: '#4B5563', border: '#E5E7EB' },
  },
}

export const darkTheme: AppTheme = {
  scheme: 'dark',
  isDark: true,
  brand: {
    bg: '#101D33',
    weak: '#172C4F',
    normal: '#4C94FF',
    cta: '#1B64DA',
    strong: '#85B6FF',
    heavy: '#C7DFFF',
    onBrand: '#FFFFFF',
  },
  background: {
    canvas: '#0D0E0F',
    layer1: '#1A1C20',
    layer2: '#22252B',
    layer3: '#2B2F37',
    overlay: 'rgba(0, 0, 0, 0.72)',
    elevated: '#242830',
  },
  text: {
    strong: '#F3F4F6',
    normal: '#E5E7EB',
    neutral: '#B0B7C3',
    alternative: '#8B93A1',
    disable: '#5C6370',
    onBrand: '#FFFFFF',
  },
  line: {
    normal: '#2B2F37',
    strong: '#3B414D',
    neutral: '#1F2228',
  },
  status: {
    eligible: { text: '#34D399', bg: '#012216' },
    info: { text: '#38BDF8', bg: '#021B2B' },
    caution: { text: '#FBBF24', bg: '#281B05' },
    urgent: { text: '#F87171', bg: '#2C0C0F' },
    star: '#FACC15',
  },
  departmentTones: {
    정보광장: { bg: '#152742', text: '#7AB3FF', border: '#1E3A63' },
    인문사회과학대학: { bg: '#2F151D', text: '#FDA4AF', border: '#4C1D2A' },
    상경대학: { bg: '#0D2920', text: '#6EE7B7', border: '#134232' },
    미래융합대학: { bg: '#0D2638', text: '#7DD3FC', border: '#153C57' },
    의료보건생활대학: { bg: '#0C2A29', text: '#5EEAD4', border: '#144442' },
    한의과대학: { bg: '#2E210A', text: '#FCD34D', border: '#4A3510' },
    공과대학: { bg: '#1B1F42', text: '#A5B4FC', border: '#2D346B' },
    소프트웨어융합대학: { bg: '#0D2930', text: '#67E8F9', border: '#15434E' },
    바이오응용공학대학: { bg: '#1D290D', text: '#BEF264', border: '#304416' },
    예술디자인체육대학: { bg: '#2B1533', text: '#F0ABFC', border: '#462252' },
    자유전공학부: { bg: '#22183B', text: '#C4B5FD', border: '#37275E' },
    default: { bg: '#262A31', text: '#B0B7C3', border: '#353A44' },
  },
}
