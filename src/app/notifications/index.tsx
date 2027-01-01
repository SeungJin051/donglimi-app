import { View } from 'react-native'

import { NotificationHeader } from '@/components/layout/NotificationHeader'
import { NotificationContent } from '@/components/notification/NotificationContent/NotificationContent'
import { useTheme } from '@/theme'

export default function NotificationsScreen() {
  const { theme } = useTheme()
  return (
    <View
      className="flex-1"
      style={{ backgroundColor: theme.background.canvas }}
    >
      <NotificationHeader />
      <NotificationContent />
    </View>
  )
}
