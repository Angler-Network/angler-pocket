import type { ReactNode } from 'react'
import { View } from 'react-native'

import { Icon, type IconName } from '@/components/ui/icon'
import { Text } from '@/components/ui/text'
import { cn } from '@/lib/cn'

type StateFrameProps = {
  icon: IconName
  title: string
  description: string
  /** One action: a button or a link. */
  action?: ReactNode
  /** `danger` tints the icon tile for an error and announces the state to a screen reader. */
  tone?: 'neutral' | 'danger'
  /** False inside a card that already has the frame: the same layout without its own border. */
  framed?: boolean
}

/**
 * The Angler frame behind every empty, error and not-found state: an icon in a 44 rounded square, a title, one line of
 * body copy and at most one action, centred in a card.
 */
export function StateFrame({ action, description, framed = true, icon, title, tone = 'neutral' }: StateFrameProps) {
  const danger = tone === 'danger'
  return (
    <View
      accessibilityRole={danger ? 'alert' : undefined}
      className={cn('items-center gap-4 px-6 py-10', framed && 'rounded-card border border-app-hairline bg-app-card')}
    >
      <View
        className={cn('size-11 items-center justify-center rounded-inset', danger ? 'bg-app-danger/10' : 'bg-app-chip')}
      >
        <Icon colorClassName={danger ? 'accent-app-danger' : 'accent-app-muted'} name={icon} size={20} />
      </View>
      <View className="max-w-sm items-center gap-1">
        <Text className="text-center text-row" weight="semibold">
          {title}
        </Text>
        <Text className="text-center text-label text-app-muted">{description}</Text>
      </View>
      {action ? <View className="self-stretch">{action}</View> : null}
    </View>
  )
}
