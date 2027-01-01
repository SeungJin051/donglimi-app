import { View } from 'react-native'

import { ScheduleContent } from '@/components/schedule/ScheduleContent'
import { useTheme } from '@/theme'

export default function ScheduleScreen() {
  const { theme } = useTheme()
  return (
    <View
      className="flex-1"
      style={{ backgroundColor: theme.background.canvas }}
    >
      <ScheduleContent />
    </View>
  )
}
