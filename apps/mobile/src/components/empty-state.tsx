import Ionicons from '@expo/vector-icons/Ionicons'
import type { ComponentProps, ReactNode } from 'react'
import { View } from 'react-native'

import { Text } from '@/components/text'
import { useTheme } from '@/features/shell/data-access/use-theme'

type EmptyStateProps = {
  action?: ReactNode
  description: string
  icon: ComponentProps<typeof Ionicons>['name']
  title: string
}

export function EmptyState({ action, description, icon, title }: EmptyStateProps) {
  const { mutedColor } = useTheme()

  return (
    <View className="items-center gap-3 px-6 py-10">
      <View className="size-14 items-center justify-center rounded-full bg-app-chip">
        <Ionicons color={mutedColor} name={icon} size={26} />
      </View>
      <Text className="text-center text-lg" weight="semibold">
        {title}
      </Text>
      <Text className="text-center text-sm leading-5 text-app-muted">{description}</Text>
      {action ? <View className="mt-2 self-stretch">{action}</View> : null}
    </View>
  )
}
