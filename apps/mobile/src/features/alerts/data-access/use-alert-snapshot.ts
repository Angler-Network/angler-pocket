import { useQuery } from '@tanstack/react-query'

import type { AlertSnapshot, AlertSnapshots } from '../util/notification/alert-snapshot'
import { readAlertSnapshots } from './stores/alert-snapshots-store'

/** What the alert of a story read when it was made; null when the story had no alert on this phone, or none that was saved. */
export function useAlertSnapshot(storyId: string | undefined): AlertSnapshot | null {
  const { data } = useQuery({
    queryKey: ['alert-snapshots'],
    queryFn: () => readAlertSnapshots().catch((): AlertSnapshots => ({})),
    // A new alert is saved by the background task: read again each time a screen opens.
    staleTime: 0,
  })
  return storyId === undefined ? null : (data?.[storyId] ?? null)
}
