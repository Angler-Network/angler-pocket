import { View } from 'react-native'

import { Card } from '@/components/ui/card'
import { Icon } from '@/components/icon'
import { Text } from '@/components/text'
import type { SeekerView } from '@/features/seeker/util/seeker-lines'

type SeekerUiCardProps = {
  view: SeekerView
  /** Adds the one-line explanation under each item, for Settings. */
  showHints: boolean
}

const QUIET_TEXT = {
  empty: 'On a Seeker: your .skr name, the Genesis badge and SKR show here.',
  checking: 'Checking for Seeker items...',
  unreadable: 'Could not check for Seeker items right now.',
} as const

/** Nothing to show is one quiet row, 56 dp high (more with a large font), with no title and no "none" lines. */
function QuietRow({ text }: { text: string }) {
  return (
    <Card className="min-h-14 flex-row items-center gap-3 px-4 py-2" testID="seeker-card">
      <Icon colorClassName="accent-app-muted" name="phone-portrait-outline" size={20} />
      <Text className="min-w-0 flex-1 text-label text-app-muted">{text}</Text>
    </Card>
  )
}

export function SeekerUiCard({ showHints, view }: SeekerUiCardProps) {
  if (view.kind !== 'items') return <QuietRow text={QUIET_TEXT[view.kind]} />

  return (
    <Card className="gap-3 p-4" testID="seeker-card">
      <Text className="text-title" weight="semibold">
        Seeker
      </Text>
      {view.lines.map((line) => (
        <View className="gap-0.5" key={line.id}>
          <Text testID={`seeker-${line.id}`} weight="medium">
            {line.text}
          </Text>
          {showHints ? <Text className="text-label text-app-muted">{line.hint}</Text> : null}
        </View>
      ))}
    </Card>
  )
}
