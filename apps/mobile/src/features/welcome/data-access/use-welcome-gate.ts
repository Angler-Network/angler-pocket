import { useLinkingURL } from 'expo-linking'
import { useLastNotificationResponse } from 'expo-notifications'
import { useEffect } from 'react'

import { links } from '@/config'
import { useWelcome } from '@/features/welcome/data-access/use-welcome'
import { openedByLink } from '@/features/welcome/util/opened-by-link'

/**
 * Whether the welcome screen stands in front of the app. `ready` is false until storage and the notification that may have
 * started the app are known, so the splash can wait. An app opened by a link or a notification skips the welcome screen for
 * good: its route would be lost behind it.
 */
export function useWelcomeGate() {
  const { markSeen, seen } = useWelcome()
  const url = useLinkingURL()
  const response = useLastNotificationResponse()
  const skip = openedByLink(url, links.appUrl, response !== undefined && response !== null)

  useEffect(() => {
    if (seen === false && skip) void markSeen()
  }, [markSeen, seen, skip])

  return { ready: seen !== undefined && response !== undefined, showWelcome: seen === false && !skip }
}
