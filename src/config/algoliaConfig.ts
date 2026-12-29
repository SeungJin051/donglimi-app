import { algoliasearch, type SearchClient } from 'algoliasearch'

import { devWarn } from '@/utils/security'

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
  devWarn('[Algolia] 환경변수가 설정되지 않아 검색 기능이 비활성화됩니다.')
}

export const NOTICES_INDEX = 'notices'

// 필요한 필드만 프로젝션하여 응답 크기·네트워크 비용 절감
export const searchConfig = {
  hitsPerPage: 20,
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
