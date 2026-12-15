import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useCallback } from 'react'

import { readAlertRules, saveAlertRule } from '@/features/alerts/data-access/stores/alert-rules-store'
import { type AlertRule, NO_RULES } from '@/features/alerts/util/alert-rules'

const rulesKey = ['alert-rules'] as const

const OFF: AlertRule = { minMovePct: null, minLiquidityUsd: null }

/** The rule the user set for the alerts of one stock, kept on the phone; both conditions are off until set. */
export function useAlertRule(ticker: string) {
  const queryClient = useQueryClient()
  const { data } = useQuery({
    queryKey: rulesKey,
    queryFn: () => readAlertRules().catch(() => NO_RULES),
    staleTime: Infinity,
  })

  const rule = data?.[ticker] ?? OFF
  const change = useCallback(
    async (patch: Partial<AlertRule>) => {
      try {
        queryClient.setQueryData(rulesKey, await saveAlertRule(ticker, { ...rule, ...patch }))
      } catch {
        // Storage refused the write: the chips keep showing what is saved.
      }
    },
    [queryClient, rule, ticker],
  )

  return { change, loaded: data !== undefined, rule }
}
