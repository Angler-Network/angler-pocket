import { tickerKey } from '@angler-pocket/shared'
import { describe, expect, it } from 'vitest'

import { companyOf, deriveTicker } from './rules'
import { sample } from '../../test-support/samples/ticker-map'

describe('deriveTicker', () => {
  it.each([
    ['nvidia-xstock', 'NVDA', 'xstocks-ecosystem'],
    ['circle-internet-group-ondo-tokenized-stock', 'CRCL', 'ondo-tokenized-assets'],
    ['nvidia-rstock', 'NVDA', 'remora-markets-tokenized-rstocks'],
    ['spacex-backpack-securities', 'SPCX', 'backpack-securities'],
    ['apple-securitize-tokenized-stock', 'AAPL', 'securitize'],
  ])('takes the issuer suffix off %s and names the issuer of the rule', (id, ticker, issuer) => {
    expect(deriveTicker(sample(id))).toEqual({ ok: true, ticker, issuer })
  })

  it('writes a share class with a dot, as Angler does', () => {
    expect(deriveTicker(sample('berkshire-hathaway-xstock'))).toMatchObject({ ok: true, ticker: 'BRK.B' })
  })

  it.each(['securitize-corp', 'currenc-group-inc', 'ondo-high-growth-powered-by-blackrock'])(
    'does not guess a ticker for %s, whose name has no issuer structure',
    (id) => {
      expect(deriveTicker(sample(id))).toEqual({ ok: false, reason: 'no-issuer-rule' })
    },
  )

  it('does not guess when the symbol lacks the suffix of its issuer', () => {
    expect(deriveTicker({ name: 'NVIDIA xStock', symbol: 'nvda' })).toEqual({
      ok: false,
      reason: 'symbol-without-suffix',
    })
    expect(deriveTicker({ name: 'NVIDIA xStock', symbol: 'x' })).toEqual({ ok: false, reason: 'symbol-without-suffix' })
  })

  it('does not accept a ticker that has a shape no listing has', () => {
    expect(deriveTicker({ name: 'Odd xStock', symbol: 'a_b+x' })).toEqual({ ok: false, reason: 'ticker-shape' })
    expect(deriveTicker({ name: 'Long xStock', symbol: 'abcdefghx' })).toEqual({ ok: false, reason: 'ticker-shape' })
  })
})

describe('tickerKey', () => {
  it('gives one key to a share class written with a dot, a hyphen or nothing', () => {
    expect(new Set(['BF.B', 'bf-b', 'BFB'].map(tickerKey))).toEqual(new Set(['BFB']))
  })

  it('also gives one key to a London ticker and a US ticker, which is why callers pass US listings only', () => {
    expect(tickerKey('BP.L')).toBe(tickerKey('BPL'))
  })
})

describe('companyOf', () => {
  it.each([
    ['nvidia-xstock', 'NVIDIA'],
    ['circle-internet-group-ondo-tokenized-stock', 'Circle Internet Group'],
    ['spacex-backpack-securities', 'SpaceX'],
    ['apple-securitize-tokenized-stock', 'Apple'],
  ])('takes the issuer off the name of %s', (id, company) => {
    expect(companyOf(sample(id).name)).toBe(company)
  })

  it('keeps a name that has no issuer structure', () => {
    expect(companyOf('Securitize Corp')).toBe('Securitize Corp')
  })
})
