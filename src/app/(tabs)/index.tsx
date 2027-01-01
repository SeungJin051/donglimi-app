import { View } from 'react-native'

import { UtilContent } from '@/components/util/UtilContent/UtilContent'
import { useTheme } from '@/theme'

export default function HomeScreen() {
  const { theme } = useTheme()
  return (
    <View
      className="flex-1"
      style={{ backgroundColor: theme.background.canvas }}
    >
      <UtilContent />
    </View>
  )
}
