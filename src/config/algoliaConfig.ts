import { algoliasearch, type SearchClient } from 'algoliasearch'

import { devLog } from '@/utils/security'

const ALGOLIA_APPLICATION_ID = process.env.EXPO_PUBLIC_ALGOLIA_APPLICATION_ID
const ALGOLIA_SEARCH_ONLY_API_KEY =
  process.env.EXPO_PUBLIC_ALGOLIA_SEARCH_ONLY_API_KEY

export const isAlgoliaConfigured = Boolean(
  ALGOLIA_APPLICATION_ID && ALGOLIA_SEARCH_ONLY_API_KEY
)

// 환경변수 누락 시 모듈 로드 단계에서 앱 전체 크래시 방지
export const searchClient: SearchClient | null = isAlgoliaConfigured
  ? algoliasearch(ALGOLIA_APPLICATION_ID!, ALGOLIA_SEARCH_ONLY_API_KEY!)
  : null

if (!isAlgoliaConfigured) {
  devLog('[Algolia] 환경변수가 설정되지 않아 검색 기능이 비활성화됩니다.')
}

export const NOTICES_INDEX = 'notices'

// 2026년 1월 1일(KST) 이후 게시된 공지만 검색 결과에 노출
export const SEARCH_MIN_DATE_MS = new Date(
  '2026-01-01T00:00:00+09:00'
).getTime()

// 필요한 필드만 프로젝션하여 응답 크기·네트워크 비용 절감
// 최신순 정렬 시 최근 공지가 누락되지 않도록 충분한 후보군(100건)을 조회
export const searchConfig = {
  hitsPerPage: 100,
  attributesToRetrieve: [
    'objectID',
    'title',
    'department',
    'category',
    'link',
    'tags',
    'scrap_count',
    'content_hash',
    'target_id',
    'saved_at_ms',
    'saved_at',
    'published_at_ms',
    'published_at',
  ],
}
