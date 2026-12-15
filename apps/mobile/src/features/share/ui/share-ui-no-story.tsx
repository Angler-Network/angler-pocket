import type { FirstPublicationScope } from '@angler-pocket/shared'

import { Text } from '@/components/ui/text'
import { Card } from '@/components/ui/data/card'
import { scopeLine } from '@/features/share/util/scope-line'

type ShareUiNoStoryProps = { scope: FirstPublicationScope }

/** The card of a link that Angler has in no story of a listed stock, with what was searched. */
export function ShareUiNoStory({ scope }: ShareUiNoStoryProps) {
  return (
    <Card className="gap-1 p-4" testID="first-publication-none">
      <Text weight="semibold">No matching story</Text>
      <Text className="text-label text-app-muted">{scopeLine(scope)}</Text>
    </Card>
  )
}
