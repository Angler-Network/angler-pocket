import { z } from 'zod'

import raw from './coingecko-samples.json'

const sampleSchema = z.object({
  id: z.string(),
  symbol: z.string(),
  name: z.string(),
  image: z.string().nullable(),
  solanaMint: z.string().nullable(),
})

/** Coins as Coingecko sent them. `pnpm record-ticker-map-samples` writes the file from the live data. */
export const samples = z.array(sampleSchema).parse(raw)

export function sample(id: string) {
  const found = samples.find((coin) => coin.id === id)
  if (!found) throw new Error(`no sample ${id}`)
  return found
}
