import { View } from 'react-native'

import SettingContent from '@/components/setting/SettingContent/SettingContent'
import { useTheme } from '@/theme'

export default function SettingScreen() {
  const { theme } = useTheme()
  return (
    <View
      className="flex-1"
      style={{ backgroundColor: theme.background.canvas }}
    >
      <SettingContent />
    </View>
  )
}
