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

const CACHE_TTL_MS = 3 * 60 * 1000 // 3분
const MAX_CACHE_ENTRIES = 30

interface CachedSearchEntry {
  results: Notice[]
  totalHits: number
  cachedAt: number
}

const searchResultCache = new Map<string, CachedSearchEntry>()

function getCachedSearch(key: string): CachedSearchEntry | null {
  const entry = searchResultCache.get(key)
  if (!entry) return null
  if (Date.now() - entry.cachedAt > CACHE_TTL_MS) {
    searchResultCache.delete(key)
    return null
  }
  // LRU 갱신
  searchResultCache.delete(key)
  searchResultCache.set(key, entry)
  return entry
}

function setCachedSearch(key: string, results: Notice[], totalHits: number) {
  if (searchResultCache.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = searchResultCache.keys().next().value
    if (oldestKey) searchResultCache.delete(oldestKey)
  }
  searchResultCache.set(key, { results, totalHits, cachedAt: Date.now() })
}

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

      const cacheKey = `${cleaned}|${options?.department ?? ''}|${options?.category ?? ''}|${options?.hitsPerPage ?? searchConfig.hitsPerPage}`
      const cached = getCachedSearch(cacheKey)
      if (cached) {
        latestReqIdRef.current += 1
        setResults(cached.results)
        setTotalHits(cached.totalHits)
        setError(null)
        setIsLoading(false)
        return
      }

      const reqId = ++latestReqIdRef.current
      setIsLoading(true)
      setError(null)

      try {
        const filters: string[] = []
        if (options?.department) {
          const safeDept = options.department.replace(/[\\"]/g, '')
          filters.push(`department:"${safeDept}"`)
        }
        if (options?.category) {
          const safeCat = options.category.replace(/[\\"]/g, '')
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
          const hitsCount = firstResult.nbHits ?? mapped.length
          setCachedSearch(cacheKey, mapped, hitsCount)
          setResults(mapped)
          setTotalHits(hitsCount)
        } else {
          setCachedSearch(cacheKey, [], 0)
          setResults([])
          setTotalHits(0)
        }
      } catch (err) {
        if (reqId !== latestReqIdRef.current) return
        devWarn('[useAlgoliaSearch] search failed:', err)
        setError('검색 중 오류가 발생했어요. 잠시 후 다시 시도해 주세요.')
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
    setIsLoading(false)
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
