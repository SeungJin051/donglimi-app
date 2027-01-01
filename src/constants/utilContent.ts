import type { ImageSourcePropType } from 'react-native'

import busIcon from '@/assets/icons/3d/bus.png'
import campusHomeIcon from '@/assets/icons/3d/campus_home.png'
import dapIcon from '@/assets/icons/3d/dap.png'
import doorIcon from '@/assets/icons/3d/door.png'
import dormIcon from '@/assets/icons/3d/dorm.png'
import libraryIcon from '@/assets/icons/3d/library.png'
import lostfoundIcon from '@/assets/icons/3d/lostfound.png'
import mapIcon from '@/assets/icons/3d/map.png'
import mealIcon from '@/assets/icons/3d/meal.png'

export interface QuickCampusItem {
  id: number
  title: string
  icon: ImageSourcePropType
  link: string
}

export const quickItem: QuickCampusItem[] = [
  {
    id: 1,
    title: '동의대학교 홈',
    icon: campusHomeIcon,
    link: 'https://www.deu.ac.kr/',
  },
  {
    id: 2,
    title: 'DAP',
    icon: dapIcon,
    link: 'https://dap.deu.ac.kr/',
  },
  {
    id: 3,
    title: 'DOOR',
    icon: doorIcon,
    link: 'https://door.deu.ac.kr/',
  },
  {
    id: 4,
    title: '동의대학교 지도',
    icon: mapIcon,
    link: 'https://www.deu.ac.kr/www/deu-campus-map.do',
  },
  {
    id: 5,
    title: '기숙사 식단표',
    icon: mealIcon,
    link: 'https://dorm.deu.ac.kr/60/6050.do',
  },
  {
    id: 6,
    title: '분실물 센터',
    icon: lostfoundIcon,
    link: 'https://www.deu.ac.kr/www/deu-lostfound.do',
  },
  {
    id: 7,
    title: '중앙 도서관',
    icon: libraryIcon,
    link: 'https://lib.deu.ac.kr/',
  },
  {
    id: 8,
    title: '기숙사',
    icon: dormIcon,
    link: 'https://dorm.deu.ac.kr',
  },
  {
    id: 9,
    title: '통학버스',
    icon: busIcon,
    link: 'https://www.deu.ac.kr/www/deu-sbus.do',
  },
]
