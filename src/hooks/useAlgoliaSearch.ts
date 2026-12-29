import { useCallback, useRef, useState } from 'react'

import {
  isAlgoliaConfigured,
  NOTICES_INDEX,
  searchClient,
  searchConfig,
} from '@/config/algoliaConfig'
import { Notice } from '@/types/notice.type'
import { mapAlgoliaHitsToNotices } from '@/utils/noticeMappers'
import { devWarn, sanitizeUserText } from '@/utils/security'

export const useAlgoliaSearch = () => {
  const [results, setResults] = useState<Notice[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [totalHits, setTotalHits] = useState(0)
  const latestReqIdRef = useRef(0)

  const search = useCallback(
    async (
      query: string,
      options?: {
        department?: string
        category?: string
        hitsPerPage?: number
      }
    ) => {
      const cleaned = sanitizeUserText(query, 80)

      if (!cleaned) {
        setResults([])
        setTotalHits(0)
        setError(null)
        return
      }

      if (!isAlgoliaConfigured || !searchClient) {
        setError('검색 서비스를 준비 중이에요.')
        setResults([])
        setTotalHits(0)
        return
      }

      const reqId = ++latestReqIdRef.current
      setIsLoading(true)
      setError(null)

      try {
        const filters: string[] = []
        if (options?.department) {
          const safeDept = options.department.replace(/"/g, '')
          filters.push(`department:"${safeDept}"`)
        }
        if (options?.category) {
          const safeCat = options.category.replace(/"/g, '')
          filters.push(`category:"${safeCat}"`)
        }

        const searchParams: {
          indexName: string
          query: string
          hitsPerPage: number
          attributesToRetrieve: string[]
          filters?: string
        } = {
          indexName: NOTICES_INDEX,
          query: cleaned,
          hitsPerPage: options?.hitsPerPage ?? searchConfig.hitsPerPage,
          attributesToRetrieve: searchConfig.attributesToRetrieve,
        }

        if (filters.length > 0) {
          searchParams.filters = filters.join(' AND ')
        }

        const response = await searchClient.search({
          requests: [searchParams],
        })

        // 오래된 비동기 응답 무시 (race condition 방지)
        if (reqId !== latestReqIdRef.current) return

        const firstResult = response.results[0]
        if (firstResult && 'hits' in firstResult) {
          const mapped = mapAlgoliaHitsToNotices(firstResult.hits)
          setResults(mapped)
          setTotalHits(firstResult.nbHits ?? mapped.length)
        } else {
          setResults([])
          setTotalHits(0)
        }
      } catch (err) {
        if (reqId !== latestReqIdRef.current) return
        devWarn('[useAlgoliaSearch] search failed:', err)
        setError('검색 중 오류가 발생했어요. 잠시 후 다시 시도해주세요.')
        setResults([])
        setTotalHits(0)
      } finally {
        if (reqId === latestReqIdRef.current) {
          setIsLoading(false)
        }
      }
    },
    []
  )

  const clearResults = useCallback(() => {
    latestReqIdRef.current += 1
    setResults([])
    setTotalHits(0)
    setError(null)
  }, [])

  return {
    results,
    isLoading,
    error,
    totalHits,
    search,
    clearResults,
  }
}
