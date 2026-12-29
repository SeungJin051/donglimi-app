import type { RefObject } from 'react'

import type { FlatList } from 'react-native'

// eslint-disable-next-line @typescript-eslint/no-explicit-any
let currentHomeScrollRef: RefObject<FlatList<any> | null> | null = null

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const setHomeScrollRef = (
  ref: RefObject<FlatList<any> | null> | null
) => {
  currentHomeScrollRef = ref
}

export const scrollHomeToTop = () => {
  currentHomeScrollRef?.current?.scrollToOffset({ offset: 0, animated: true })
}

export const scrollToTop = scrollHomeToTop
