import { Stack, useRouter } from 'expo-router'
import { useState } from 'react'

import { Button } from '@/components/ui/button'
import { ApiUiPending } from '@/components/api/api-ui-pending'
import { useFirstPublication } from '@/features/share/data-access/use-first-publication'
import { ShareFeatureText } from '@/features/share/share-feature-text'
import { ShareUiFirstPublication } from '@/features/share/ui/share-ui-first-publication'
import { ShareUiFooter } from '@/features/share/ui/share-ui-footer'
import { ShareUiNoStory } from '@/features/share/ui/share-ui-no-story'
import { ShellUiPage } from '@/components/shell/shell-ui-page'

type ShareFeatureLinkProps = {
  link: string
  /** The whole shared text, for the way out when the link has no story. */
  text: string
}

/**
 * The screen of a shared news link: the oldest publication that Angler found for its story, and the move of the stock
 * token since then. When the answer cannot be given (demo mode, the news is still being read, the backend is down) the
 * card is left out and the text is resolved as it was before links had a card.
 */
export function ShareFeatureLink({ link, text }: ShareFeatureLinkProps) {
  const router = useRouter()
  const { data, error, isPending } = useFirstPublication(link)
  const [searchText, setSearchText] = useState(false)

  if (searchText || error !== null || data?.status === 'unavailable') return <ShareFeatureText text={text} />
  if (isPending || data === null)
    return (
      <ShellUiPage>
        <ApiUiPending error={null} label="Looking for the story" onRetry={() => undefined} subject="The story" />
      </ShellUiPage>
    )

  return (
    <>
      <Stack.Screen options={{ title: 'Shared link' }} />
      {data.status === 'matched' ? (
        <ShellUiPage
          footer={
            <ShareUiFooter>
              <Button
                onPress={() => router.replace({ pathname: '/stock/[ticker]', params: { ticker: data.ticker } })}
                testID="first-publication-open-stock"
              >
                {`Open ${data.ticker}`}
              </Button>
            </ShareUiFooter>
          }
        >
          <ShareUiFirstPublication story={data} />
        </ShellUiPage>
      ) : (
        <ShellUiPage
          footer={
            <ShareUiFooter>
              <Button onPress={() => setSearchText(true)} variant="outline">
                Search Markets for the text
              </Button>
            </ShareUiFooter>
          }
        >
          <ShareUiNoStory scope={data.scope} />
        </ShellUiPage>
      )}
    </>
  )
}
