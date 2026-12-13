import { describe, expect, it } from 'vitest'

import { amountChips } from './amount-chips'

const config = { buyAmounts: ['10', '25', '50', '100'], sellPercents: [25, 50, 100] }

describe('amountChips', () => {
  it('offers dollar amounts on a buy, whatever the wallet holds', () => {
    expect(amountChips({ ...config, balance: 0, side: 'buy' }).map((chip) => chip.label)).toEqual([
      '$10',
      '$25',
      '$50',
      '$100',
    ])
  })

  it('offers shares of the position on a sell, and Max is the whole balance rounded down', () => {
    expect(amountChips({ ...config, balance: 1.86, side: 'sell' })).toEqual([
      { id: '25', label: '25%', amount: '0.465' },
      { id: '50', label: '50%', amount: '0.93' },
      { id: '100', label: 'Max', amount: '1.86' },
    ])
  })

  it('prints no float dust on the chips of a balance such as 4.35', () => {
    expect(amountChips({ ...config, balance: 4.35, side: 'sell' }).map((chip) => chip.amount)).toEqual([
      '1.0875',
      '2.175',
      '4.35',
    ])
  })

  it.each([0, null])('offers nothing to sell when the balance is %s', (balance) => {
    expect(amountChips({ ...config, balance, side: 'sell' })).toEqual([])
  })
})
