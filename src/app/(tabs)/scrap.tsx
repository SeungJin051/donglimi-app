import { View } from 'react-native'

import { ScrapContent } from '@/components/scrap/ScrapContent/ScrapContent'
import { useTheme } from '@/theme'

export default function ScrapScreen() {
  const { theme } = useTheme()
  return (
    <View
      className="flex-1"
      style={{ backgroundColor: theme.background.canvas }}
    >
      <ScrapContent />
    </View>
  )
}
