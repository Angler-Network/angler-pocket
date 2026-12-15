import { useMemo } from 'react'

import { alerts } from '@/config'
import { useAfterHours } from '@/features/after-hours/data-access/use-after-hours'
import { type SinceAlert, sinceAlert } from '../util/notification/alert-snapshot'

import { useAlertSnapshot } from './use-alert-snapshot'

/** What changed since the alert of a story, from its snapshot and the feed read now; null when the story had no saved alert. */
export function useSinceAlert(storyId: string | undefined): { since: SinceAlert; checkedAt: string } | null {
  const snapshot = useAlertSnapshot(storyId)
  const feed = useAfterHours().data
  return useMemo(
    () =>
      snapshot === null || feed === undefined
        ? null
        : { since: sinceAlert(snapshot, feed, alerts.sinceStoriesMax), checkedAt: feed.asOf },
    [snapshot, feed],
  )
}
