import { useLocalSearchParams } from 'expo-router'

import { ShareFeatureLink } from '@/features/share/share-feature-link'
import { ShareFeatureText } from '@/features/share/share-feature-text'
import { firstLinkIn } from '@/features/share/util/shared-link'

/**
 * The screen that a share opens. A text with a news link shows what Angler holds about the link; any other text is
 * resolved to the stock, the token or the search that it is about.
 */
export function ShareFeatureEntry() {
  const { text = '' } = useLocalSearchParams<{ text?: string }>()
  const link = firstLinkIn(text)
  return link === null ? <ShareFeatureText text={text} /> : <ShareFeatureLink link={link} text={text} />
}
