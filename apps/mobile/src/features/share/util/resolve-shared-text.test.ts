import type { StockHit } from '@angler-pocket/shared'
import { describe, expect, it, vi } from 'vitest'

import {
  bareTickersIn,
  cashtagsIn,
  findMint,
  nameWordsIn,
  resolveSharedText,
  type ShareLimits,
  type StockLookup,
} from './resolve-shared-text'

const limits: ShareLimits = { maxLookups: 8, minNameLength: 4, maxSearchLength: 40 }
const MINT = 'So11111111111111111111111111111111111111112'

const stock = (ticker: string, company: string): StockHit => ({ ticker, company, logoUrl: null, onBoard: true })
const STOCKS = [
  stock('NVDA', 'NVIDIA'),
  stock('AMD', 'Advanced Micro Devices'),
  stock('TSLA', 'Tesla'),
  stock('BRK.B', 'Berkshire Hathaway'),
  stock('META', 'Meta Platforms'),
  stock('MSFT', 'Microsoft'),
  stock('MSTR', 'Strategy'),
]
// What the backend search answers: tickers and company words that start with the query.
const lookup: StockLookup = (query) => {
  const needle = query.toLowerCase()
  return Promise.resolve(
    STOCKS.filter(
      (hit) =>
        hit.ticker.toLowerCase().startsWith(needle) ||
        hit.company
          .toLowerCase()
          .split(/\s+/)
          .some((word) => word.startsWith(needle)),
    ),
  )
}

describe('reading the text', () => {
  it('finds a Solana address and nothing that only looks like one', () => {
    expect(findMint(`Buy ${MINT} now`)).toBe(MINT)
    expect(findMint('https://example.com/ThisIsAVeryLongWordWithoutAnyMeaningAtAll1234567')).toBeNull()
    expect(findMint('0OIl0OIl0OIl0OIl0OIl0OIl0OIl0OIl0OIl')).toBeNull()
  })

  it('finds cashtags, bare tickers and name words', () => {
    expect(cashtagsIn('Long $nvda and $BRK.B, not $5 or US$')).toEqual(['NVDA', 'BRK.B'])
    expect(bareTickersIn('NVDA beats estimates, says CEO of AMD; not Apple or $TSLA')).toEqual(['NVDA', 'CEO', 'AMD'])
    expect(nameWordsIn("tesla's rival Nvidia and the Fed", 4)).toEqual(['Nvidia', 'tesla', 'rival'])
  })
})

describe('resolveSharedText', () => {
  it('opens the token screen for an address, without a search', async () => {
    const spy = vi.fn(lookup)
    expect(await resolveSharedText(`Look at ${MINT}`, spy, limits)).toEqual({ kind: 'token', mint: MINT })
    expect(spy).not.toHaveBeenCalled()
  })

  it('opens the stock of a bare ticker: "NVDA beats estimates"', async () => {
    expect(await resolveSharedText('NVDA beats estimates', lookup, limits)).toEqual({ kind: 'stock', ticker: 'NVDA' })
  })

  it('takes a cashtag before a ticker in capitals', async () => {
    expect(await resolveSharedText('AMD up, but $TSLA is the story', lookup, limits)).toEqual({
      kind: 'stock',
      ticker: 'TSLA',
    })
  })

  it('opens a share class written with a dot', async () => {
    expect(await resolveSharedText('Buffett adds to $BRK.B', lookup, limits)).toEqual({
      kind: 'stock',
      ticker: 'BRK.B',
    })
  })

  it('offers a list when several tickers are named', async () => {
    const outcome = await resolveSharedText('NVDA and AMD both up', lookup, limits)
    expect(outcome).toMatchObject({ kind: 'choose' })
    expect(outcome.kind === 'choose' && outcome.hits.map((hit) => hit.ticker)).toEqual(['NVDA', 'AMD'])
  })

  it('finds a company by the first word of its name, in any case', async () => {
    expect(await resolveSharedText('Nvidia reports record revenue', lookup, limits)).toEqual({
      kind: 'stock',
      ticker: 'NVDA',
    })
    expect(await resolveSharedText("tesla's deliveries", lookup, limits)).toEqual({ kind: 'stock', ticker: 'TSLA' })
  })

  it('does not take a word that is only the start of a ticker or of another word', async () => {
    // "MS" starts MSFT and MSTR, but is not one of them; "Micro" is not the first word of a name.
    expect(await resolveSharedText('MS says Micro caps lag', lookup, limits)).toMatchObject({ kind: 'search' })
  })

  it('leaves text with no asset for the search box, trimmed to what the box takes', async () => {
    expect(
      await resolveSharedText('  The   weather   is nice today and so is the whole week ahead  ', lookup, limits),
    ).toEqual({
      kind: 'search',
      text: 'The weather is nice today and so is the',
    })
  })

  it('stops asking after the budget of searches', async () => {
    const spy = vi.fn(lookup)
    await resolveSharedText('Alpha Bravo Charlie Delta Echo Foxtrot Golf Hotel India Juliet', spy, {
      ...limits,
      maxLookups: 3,
    })
    expect(spy).toHaveBeenCalledTimes(3)
  })

  it('fails when the search fails, so that the screen can say so', async () => {
    await expect(resolveSharedText('NVDA', () => Promise.reject(new Error('offline')), limits)).rejects.toThrow(
      'offline',
    )
  })
})
