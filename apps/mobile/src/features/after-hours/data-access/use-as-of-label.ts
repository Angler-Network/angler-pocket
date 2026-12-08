import { useApiHealth } from '@/features/api/data-access/use-api-health'
import { formatAsOf } from '@/features/after-hours/util/market-label'

/**
 * The "as of" label of the feed. Recorded data carries the market state of the recording, not of now, so it names its
 * time; live data is computed for now and needs no label. `null` while the feed or the health is not loaded.
 */
export function useAsOfLabel(asOf: string | undefined): string | null {
  const { data: health } = useApiHealth()
  return health?.demo === true && asOf !== undefined ? formatAsOf(asOf) : null
}
