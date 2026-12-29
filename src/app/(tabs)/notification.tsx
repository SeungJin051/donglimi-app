import { View } from 'react-native'

import { NotificationContent } from '@/components/notification/NotificationContent/NotificationContent'
import { useTheme } from '@/theme'

export default function NotificationScreen() {
  const { theme } = useTheme()
  return (
    <View
      className="flex-1"
      style={{ backgroundColor: theme.background.canvas }}
    >
      <NotificationContent />
    </View>
  )
}
