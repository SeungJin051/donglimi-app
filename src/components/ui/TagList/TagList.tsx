import React from 'react'

import { View } from 'react-native'

import { AppText, Chip } from '@/components/ui/primitives'
import { useTheme } from '@/theme'

interface TagItem {
  id: string
  label: string
}

interface TagListProps {
  tags: TagItem[]
  onRemove?: (id: string) => void
  emptyText?: string
}

export function TagList({
  tags,
  onRemove,
  emptyText = '선택된 항목이 없어요',
}: TagListProps) {
  const { theme } = useTheme()

  if (tags.length === 0) {
    return (
      <View className="py-2">
        <AppText variant="body13" color={theme.text.alternative}>
          {emptyText}
        </AppText>
      </View>
    )
  }

  return (
    <View className="flex-row flex-wrap gap-2">
      {tags.map((tag) => (
        <Chip
          key={tag.id}
          label={tag.label}
          tier="control"
          active
          onRemove={onRemove ? () => onRemove(tag.id) : undefined}
        />
      ))}
    </View>
  )
}
