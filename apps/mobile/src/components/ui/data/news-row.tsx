import type { ReactNode } from 'react'
import { Pressable, View } from 'react-native'

import { Text } from '@/components/ui/text'
import { formatAge } from '@/lib/format/time-ago'
import { TITLE_MEASURE_SLACK } from '@/lib/chart/text-measure'

type NewsRowProps = {
  title: string
  source: string | null
  publishedAt: string
  /** Epoch ms for the age; a prop so the row stays pure. */
  now: number
  /** Up to two lines under the headline. */
  summary?: string | null
  /** The row under the text: the symbol and its move, tags. */
  chips?: ReactNode
  /** A small image left of the source: the token logo of the story. */
  leading?: ReactNode
  onPress?: () => void
  /** Accessibility role of the press: a story opens a screen, an article a browser. */
  role?: 'button' | 'link'
  last?: boolean
  testID?: string
}

/**
 * A headline as a row of an Angler News feed: source and age on one line, the headline in 15 semibold, a muted summary,
 * then the symbol with its move. Rows sit in a card and a hairline parts them.
 */
export function NewsRow(props: NewsRowProps) {
  const { chips, leading, now, onPress, publishedAt, role = 'button', source, summary, testID, title } = props
  return (
    <Pressable
      accessibilityRole={onPress ? role : undefined}
      className={
        props.last === true
          ? 'px-4 py-4 active:bg-app-selected'
          : 'border-b border-app-hairline px-4 py-4 active:bg-app-selected'
      }
      disabled={!onPress}
      onPress={onPress}
      testID={testID}
    >
      <View className="flex-row items-center gap-2">
        {leading}
        <Text className="min-w-0 flex-1 text-caption text-app-ink/80" numberOfLines={1} weight="medium">
          {source ?? ''}
        </Text>
        <Text className="text-caption text-app-faint">{formatAge(publishedAt, now)}</Text>
      </View>
      <Text className="mt-1.5 text-body" numberOfLines={3} style={TITLE_MEASURE_SLACK} weight="semibold">
        {title}
      </Text>
      {summary ? (
        <Text className="mt-1.5 text-label text-app-muted" numberOfLines={2}>
          {summary}
        </Text>
      ) : null}
      {chips ? <View className="mt-2 flex-row flex-wrap items-center gap-x-2 gap-y-1">{chips}</View> : null}
    </Pressable>
  )
}
