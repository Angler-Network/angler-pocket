import type { AfterHoursItem } from '@angler-pocket/shared'
import { z } from 'zod'

import { formatChange } from '../../../lib/format/change'
import { formatUsdCompact } from '../../../lib/format/format'

/** What the user wants of the alerts of one stock: null leaves that condition off. */
const alertRuleSchema = z.object({
  /** The alert waits until the token has moved this many percent, up or down, since the last close. */
  minMovePct: z.number().positive().nullable(),
  /** The alert waits until the top pool holds at least this many USD. */
  minLiquidityUsd: z.number().positive().nullable(),
})
export type AlertRule = z.infer<typeof alertRuleSchema>

/** The rules by ticker. A stock with no entry alerts as it always did. */
export const alertRulesSchema = z.record(z.string(), alertRuleSchema)
export type AlertRules = z.infer<typeof alertRulesSchema>

export const NO_RULES: AlertRules = {}

/** The rules with this ticker's rule replaced; a rule with both conditions off is removed. */
export function withRule(rules: AlertRules, ticker: string, rule: AlertRule): AlertRules {
  const { [ticker]: _removed, ...others } = rules
  return rule.minMovePct === null && rule.minLiquidityUsd === null ? others : { ...others, [ticker]: rule }
}

/** The two readings a rule looks at; an `AfterHoursItem` has both. */
type RuleSubject = {
  moveSinceLastClosePct: AfterHoursItem['moveSinceLastClosePct']
  token: { liquidityUsd: number | null }
}

/**
 * Whether a story passes the rule of its stock. A condition that is on and cannot be checked (no move since the close, no
 * liquidity reading) is not met: the alert waits instead of firing on a guess. With no rule, or both conditions off, it passes.
 */
export function passesRule(item: RuleSubject, rule: AlertRule | undefined): boolean {
  if (rule === undefined) return true
  if (rule.minMovePct !== null) {
    const move = item.moveSinceLastClosePct
    if (move === null || Math.abs(move) < rule.minMovePct) return false
  }
  if (rule.minLiquidityUsd !== null) {
    const liquidity = item.token.liquidityUsd
    if (liquidity === null || liquidity < rule.minLiquidityUsd) return false
  }
  return true
}

/**
 * The line that says why a story alerted under a rule, for example "Moved +3.10%, your threshold 2% · pool $2.35M, your
 * floor $1.00M". Null when there is no rule: nothing was asked for, so nothing is said.
 */
export function ruleReason(item: RuleSubject, rule: AlertRule | undefined): string | null {
  if (rule === undefined) return null
  const parts: string[] = []
  if (rule.minMovePct !== null && item.moveSinceLastClosePct !== null) {
    parts.push(`Moved ${formatChange(item.moveSinceLastClosePct)}, your threshold ${rule.minMovePct}%`)
  }
  if (rule.minLiquidityUsd !== null && item.token.liquidityUsd !== null) {
    parts.push(
      `pool ${formatUsdCompact(item.token.liquidityUsd)}, your floor ${formatUsdCompact(rule.minLiquidityUsd)}`,
    )
  }
  return parts.length === 0 ? null : parts.join(' · ')
}
