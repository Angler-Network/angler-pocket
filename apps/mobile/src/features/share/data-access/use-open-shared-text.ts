import { useRootNavigationState, useRouter } from 'expo-router'
import { useShareIntentContext } from 'expo-share-intent'
import { useEffect, useRef } from 'react'

import { shareTarget } from '@/config'
import { sharedTextOf } from '@/features/share/util/shared-text'

/**
 * Text that another app shares into this one opens the share screen, which finds the stock or the token in it. `canOpen`
 * is false while the welcome screen stands in front of the app: the share waits there and lands when it is gone. After a
 * cold start the share is there before the navigator is, and a push then fails.
 */
export function useOpenSharedText(canOpen: boolean): void {
  const router = useRouter()
  const { hasShareIntent, resetShareIntent, shareIntent } = useShareIntentContext()
  const navigationReady = useRootNavigationState()?.key != null
  const opened = useRef<unknown>(null)

  useEffect(() => {
    const text = sharedTextOf(shareIntent.text, shareTarget.maxTextLength)
    if (!canOpen || !navigationReady || !hasShareIntent || text === null || opened.current === shareIntent) return
    opened.current = shareIntent
    // Without this the same share would open again whenever the app comes back to the front.
    resetShareIntent()
    router.push({ pathname: '/share', params: { text } })
  }, [canOpen, hasShareIntent, navigationReady, resetShareIntent, router, shareIntent])
}
