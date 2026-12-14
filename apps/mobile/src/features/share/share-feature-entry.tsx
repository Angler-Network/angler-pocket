import { useLocalSearchParams } from 'expo-router'

import { findMint } from '@/features/share/util/resolve-shared-text'
import { ShareFeatureLink } from '@/features/share/share-feature-link'
import { ShareFeatureText } from '@/features/share/share-feature-text'
import { firstLinkIn } from '@/features/share/util/shared-link'

/**
 * The screen that a share opens. A text with a news link shows what Angler holds about the link; any other text is
 * resolved to the stock, the token or the search that it is about.
 */
export function ShareFeatureEntry() {
  const { text = '' } = useLocalSearchParams<{ text?: string }>()
  // A Solana address wins over a link, as it does over everything else: an explorer link to a token opens the token.
  const link = findMint(text) === null ? firstLinkIn(text) : null
  return link === null ? <ShareFeatureText text={text} /> : <ShareFeatureLink link={link} text={text} />
}
