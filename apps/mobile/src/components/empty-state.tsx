import type { ReactNode } from 'react'
import { View } from 'react-native'

import { Icon, type IconName } from '@/components/icon'
import { Text } from '@/components/text'
import { cn } from '@/lib/cn'

type EmptyStateProps = {
  action?: ReactNode
  description: string
  icon: IconName
  title: string
  /** `danger` tints the icon tile for an error and announces the state to a screen reader. */
  tone?: 'neutral' | 'danger'
}

export function EmptyState({ action, description, icon, title, tone = 'neutral' }: EmptyStateProps) {
  const danger = tone === 'danger'
  return (
    <View accessibilityRole={danger ? 'alert' : undefined} className="items-center gap-3 px-6 py-10">
      <View
        className={cn('size-11 items-center justify-center rounded-inset', danger ? 'bg-app-danger/10' : 'bg-app-chip')}
      >
        <Icon colorClassName={danger ? 'accent-app-danger' : 'accent-app-muted'} name={icon} size={20} />
      </View>
      <Text className="text-center text-title" weight="semibold">
        {title}
      </Text>
      <Text className="text-center text-body text-app-muted">{description}</Text>
      {action ? <View className="mt-2 self-stretch">{action}</View> : null}
    </View>
  )
}
