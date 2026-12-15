import type { Publication } from '@angler-pocket/shared'
import { openBrowserAsync } from 'expo-web-browser'
import { Pressable } from 'react-native'

import { Text } from '@/components/ui/text'
import { TITLE_MEASURE_SLACK } from '@/lib/chart/text-measure'
import { formatUtcMoment } from '@/lib/market/utc-clock'

type ShareUiPublicationProps = {
  /** What the row is: "Earliest we found", "The link you shared". */
  label: string
  publication: Publication
  /** After what time the first publication it came, when it is not the first. */
  gap?: string
  testID?: string
}

/** One publication of the story: the source and the time of publication in UTC, the headline; a tap opens the source. */
export function ShareUiPublication({ gap, label, publication, testID }: ShareUiPublicationProps) {
  const { publishedAt, source, title, url } = publication
  return (
    <Pressable
      accessibilityHint={url === null ? undefined : 'Opens the article'}
      accessibilityRole={url === null ? undefined : 'link'}
      className="border-b border-app-hairline px-4 py-4 active:bg-app-selected"
      disabled={url === null}
      onPress={url === null ? undefined : () => void openBrowserAsync(url)}
      testID={testID}
    >
      <Text className="text-caption text-app-muted" weight="medium">
        {label}
      </Text>
      <Text className="mt-1 text-label text-app-ink/80" numberOfLines={1} weight="medium">
        {`${source ?? 'Unknown source'} · ${formatUtcMoment(publishedAt)}`}
      </Text>
      <Text className="mt-1.5 text-body" numberOfLines={3} style={TITLE_MEASURE_SLACK} weight="semibold">
        {title}
      </Text>
      {gap === undefined ? null : <Text className="mt-1 text-caption text-app-muted">{gap}</Text>}
    </Pressable>
  )
}
