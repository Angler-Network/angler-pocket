import { z } from 'zod'

import { UpstreamError } from '../core/upstream'
import { RPC_SERVICE } from './rpc'
import { MS_PER_SECOND } from '../core/time'

const NO_MULTIPLIER = '1'

const decimalString = z.string().regex(/^\d+(\.\d+)?$/)

const scaledSchema = z.object({
  multiplier: decimalString,
  newMultiplier: decimalString,
  newMultiplierEffectiveTimestamp: z.number(),
})

export const extensionSchema = z.object({ extension: z.string(), state: z.unknown().optional() })
export type Extension = z.infer<typeof extensionSchema>

/** The `scaledUiAmountConfig` of a Token-2022 mint: `multiplier` holds until the timestamp (in seconds), then `newMultiplier`. */
export type ScaledUiAmount = z.infer<typeof scaledSchema>

/** The scaled UI amount extension of a mint; null for a mint without it. */
export function scaledUiAmountOf(extensions: readonly Extension[] | undefined): ScaledUiAmount | null {
  const scaled = extensions?.find(({ extension }) => extension === 'scaledUiAmountConfig')
  if (scaled === undefined) return null
  const state = scaledSchema.safeParse(scaled.state)
  if (!state.success)
    throw new UpstreamError(RPC_SERVICE, `${RPC_SERVICE} sent a scaled UI amount that failed validation`)
  return state.data
}

/** The multiplier in force at `atMs`; "1" for a mint without a scaled UI amount. */
export function multiplierAt(scaled: ScaledUiAmount | null, atMs: number): string {
  if (scaled === null) return NO_MULTIPLIER
  return atMs >= scaled.newMultiplierEffectiveTimestamp * MS_PER_SECOND ? scaled.newMultiplier : scaled.multiplier
}
