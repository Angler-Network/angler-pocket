import { View } from 'react-native'

import { Card, CardHeader } from '@/components/ui/card'
import { Segmented } from '@/components/ui/segmented'
import { setTheme, useTheme } from '@/features/shell/data-access/use-theme'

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
