import { View } from 'react-native'

import { Text } from '@/components/ui/text'
import { cn } from '@/lib/cn'

const tones = {
  accent: { box: 'bg-app-accent/15', text: 'text-app-accent' },
  muted: { box: 'bg-app-chip', text: 'text-app-muted' },
  warn: { box: 'bg-app-warn/15', text: 'text-app-warn' },
  danger: { box: 'bg-app-danger/15', text: 'text-app-danger' },
  outline: { box: 'border border-app-hairline-strong', text: 'text-app-ink' },
} as const

export type BadgeTone = keyof typeof tones

type BadgeProps = { label: string; tone?: BadgeTone; testID?: string }

/** The Angler badge: 20 tall, radius 6, a 15% tint of its hue with the hue as text. Short words: "Thin pool", "Demo". */
export function Badge({ label, testID, tone = 'muted' }: BadgeProps) {
  return (
    <View className={cn('h-5 flex-row items-center self-start rounded-md px-2', tones[tone].box)} testID={testID}>
      <Text className={cn('text-caption', tones[tone].text)} numberOfLines={1} weight="medium">
        {label}
      </Text>
    </View>
  )
}
