import { View } from 'react-native'

import { Card, CardHeader } from '@/components/ui/data/card'
import { Segmented } from '@/components/ui/chips/segmented'
import { setTheme, useTheme } from '@/platform/shell/use-theme'

/** The theme of the app as a list card with the range control of Angler Trade: Dark, Light or System. */
export function ShellUiThemeSwitcher() {
  const { activeTheme, themes } = useTheme()

  return (
    <Card>
      <CardHeader title="Appearance" />
      <View className="px-4 py-3">
        <Segmented
          label="Theme"
          onChange={setTheme}
          options={themes.map((theme) => ({ id: theme.name, label: theme.label }))}
          value={activeTheme}
        />
      </View>
    </Card>
  )
}
