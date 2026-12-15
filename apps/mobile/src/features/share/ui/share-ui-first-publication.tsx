import type { FirstPublicationMatched } from '@angler-pocket/shared'
import { View } from 'react-native'

import { Text } from '@/components/ui/text'
import { Card, CardHeader } from '@/components/ui/data/card'
import { shareTarget } from '@/config'
import { publicationGap } from '@/features/share/util/publication-gap'
import { scopeLine } from '@/features/share/util/scope-line'

import { ShareUiMove } from './share-ui-move'
import { ShareUiPublication } from './share-ui-publication'

type ShareUiFirstPublicationProps = { story: FirstPublicationMatched }

/**
 * The card of a shared news link: the oldest publication that Angler found for the story, the link that was shared, and
 * the move of the stock token since the first publication. It says what was searched and claims nothing about the world.
 */
export function ShareUiFirstPublication({ story }: ShareUiFirstPublicationProps) {
  const { earliest, move, publications, scope, shared, ticker } = story
  const sharedIsEarliest = shared.id === earliest.id
  // A link whose time is not after the earliest (a source that gives a date only) has no gap to name.
  const sharedIsLater = Date.parse(shared.publishedAt) > Date.parse(earliest.publishedAt)

  return (
    <Card testID="first-publication-card">
      <CardHeader meta={ticker} title="Earliest we found" />
      <ShareUiPublication
        label={sharedIsEarliest ? 'Earliest we found, and the link you shared' : 'Earliest we found'}
        publication={earliest}
        testID="first-publication-earliest"
      />
      {sharedIsEarliest ? null : (
        <ShareUiPublication
          gap={sharedIsLater ? publicationGap(earliest.publishedAt, shared.publishedAt) : undefined}
          label="The link you shared"
          publication={shared}
          testID="first-publication-shared"
        />
      )}
      {move === null ? null : <ShareUiMove move={move} ticker={ticker} />}
      <View className="gap-1 border-t border-app-hairline px-4 py-3">
        <Text className="text-caption text-app-muted">{`${publications.length} publications of this story found.`}</Text>
        <Text className="text-caption text-app-muted">{scopeLine(scope)}</Text>
        <Text className="text-caption text-app-muted">{shareTarget.languageCaption}</Text>
      </View>
    </Card>
  )
}
