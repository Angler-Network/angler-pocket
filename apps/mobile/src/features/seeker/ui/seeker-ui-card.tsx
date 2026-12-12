import { View } from 'react-native'

import { Card } from '@/components/card'
import { Text } from '@/components/text'
import type { SeekerLine } from '@/features/seeker/util/seeker-lines'

type SeekerUiCardProps = {
  lines: SeekerLine[]
  /** Drops the one-line explanations, for the top of the portfolio. */
  compact: boolean
}

/** A missing name, badge or balance is muted, never red: most wallets do not have them. */
export function SeekerUiCard({ lines, compact }: SeekerUiCardProps) {
  return (
    <Card className="gap-3 p-4" testID="seeker-card">
      <Text className="text-title" weight="semibold">
        Seeker
      </Text>
      {lines.map((line) => (
        <View className="gap-0.5" key={line.id}>
          <Text className={line.found ? undefined : 'text-app-muted'} testID={`seeker-${line.id}`} weight="medium">
            {line.text}
          </Text>
          {compact ? null : <Text className="text-label text-app-muted">{line.hint}</Text>}
        </View>
      ))}
    </Card>
  )
}
