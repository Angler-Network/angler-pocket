import Ionicons from '@expo/vector-icons/Ionicons'
import { cn } from 'heroui-native/utils'
import type { ComponentProps } from 'react'
import { Pressable, View } from 'react-native'

import { Text } from '@/components/text'
import type { Theme } from '@/features/shell/data-access/use-theme'
import { setTheme, useTheme } from '@/features/shell/data-access/use-theme'

type ThemeIcon = ComponentProps<typeof Ionicons>['name']

const themeIcons: Record<Theme, ThemeIcon> = {
  dark: 'moon-outline',
  light: 'sunny-outline',
  system: 'phone-portrait-outline',
}

export function ShellUiThemeSwitcher() {
  const { activeTheme, foregroundColor, mutedColor, themes } = useTheme()

  return (
    <View className="flex-row gap-1 rounded-card border border-app-hairline bg-app-chip p-1">
      {themes.map((theme) => {
        const isSelected = activeTheme === theme.name

        return (
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ selected: isSelected }}
            className={cn(
              'min-h-16 flex-1 items-center justify-center gap-1 rounded-inset px-2 py-2',
              isSelected && 'bg-app-card',
            )}
            key={theme.name}
            onPress={() => setTheme(theme.name)}
          >
            <Ionicons color={isSelected ? foregroundColor : mutedColor} name={themeIcons[theme.name]} size={22} />
            <Text className={cn('text-sm', isSelected ? 'text-app-ink' : 'text-app-muted')} weight="semibold">
              {theme.label}
            </Text>
          </Pressable>
        )
      })}
    </View>
  )
}
