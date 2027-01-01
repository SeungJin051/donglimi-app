import { useMemo } from 'react'

import { useWindowDimensions } from 'react-native'

export type LayoutTier = 'compact' | 'medium' | 'expanded'

export interface ResponsiveLayout {
  width: number
  height: number
  tier: LayoutTier
  isLandscape: boolean
  /** 600px 이상 (폴더블 펼침 / 아이패드 세로 / Split View 1/2) */
  isTabletOrFoldable: boolean
  /** 720px 이상 (홈·일정 2컬럼 듀얼 뷰 활성화 기준) */
  isDualPane: boolean
  /** 단일 컬럼 읽기 화면(공지·스크랩·알림·설정·검색) 최대 폭 */
  readingMaxWidth: number
  /** 듀얼 뷰 화면(홈·일정) 및 헤더 내부 최대 폭 */
  dualMaxWidth: number
  /** 드로어 최대 폭 (아이패드에서 과도한 확장 방지) */
  drawerWidth: number
  /** 바텀시트/모달 카드 최대 폭 */
  sheetMaxWidth: number
  /** 화면 좌우 기본 패딩 */
  horizontalPadding: number
}

export function useResponsiveLayout(): ResponsiveLayout {
  const { width, height } = useWindowDimensions()

  return useMemo(() => {
    const tier: LayoutTier =
      width >= 840 ? 'expanded' : width >= 600 ? 'medium' : 'compact'
    const isLandscape = width > height
    const isTabletOrFoldable = width >= 600
    const isDualPane = width >= 720

    const readingMaxWidth = isTabletOrFoldable ? 740 : width
    const dualMaxWidth = isDualPane ? 1080 : width
    const drawerWidth = Math.min(Math.round(width * 0.82), 360)
    const sheetMaxWidth = isTabletOrFoldable ? 520 : width
    const horizontalPadding = width >= 840 ? 28 : width >= 600 ? 24 : 20

    return {
      width,
      height,
      tier,
      isLandscape,
      isTabletOrFoldable,
      isDualPane,
      readingMaxWidth,
      dualMaxWidth,
      drawerWidth,
      sheetMaxWidth,
      horizontalPadding,
    }
  }, [width, height])
}
