import { z } from 'zod'

import raw from './coingecko-samples.json'

const sampleSchema = z.object({
  id: z.string(),
  symbol: z.string(),
  name: z.string(),
  image: z.string().nullable(),
  categories: z.array(z.string()),
  solanaMint: z.string().nullable(),
})

/** Coins as Coingecko sent them (one per issuer structure, plus the ones that do not fit), recorded on 8 December 2026. */
export const samples = z.array(sampleSchema).parse(raw)

export function sample(id: string) {
  const found = samples.find((coin) => coin.id === id)
  if (!found) throw new Error(`no sample ${id}`)
  return found
}
