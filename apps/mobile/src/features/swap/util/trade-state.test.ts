import { describe, expect, it } from 'vitest'

import { balanceNote, tradeButton } from './trade-state'

describe('balanceNote', () => {
  it.each([
    { held: 124.5, short: false, side: 'buy', symbol: 'USDC', note: 'Balance 124.50 USDC · USDC only' },
    { held: 0, short: true, side: 'buy', symbol: 'USDC', note: 'Balance 0.00 USDC. Add USDC to buy.' },
    { held: null, short: false, side: 'buy', symbol: 'USDC', note: 'USDC only' },
    { held: 1.86, short: false, side: 'sell', symbol: 'NVDAx', note: 'Balance 1.86 NVDAx' },
    {
      held: 1.86,
      short: true,
      side: 'sell',
      symbol: 'NVDAx',
      note: 'Balance 1.86 NVDAx. You cannot sell more than you hold.',
    },
    { held: null, short: false, side: 'sell', symbol: 'NVDAx', note: null },
  ] as const)('says "$note" for $side with $held', ({ note, ...input }) => {
    expect(balanceNote(input)).toBe(note)
  })
})

describe('tradeButton', () => {
  const ready = {
    expired: false,
    hasQuote: true,
    isDemo: false,
    isQuoting: false,
    isSigning: false,
    needs: null,
    quoteFailed: false,
    unfilled: false,
  }

  it.each([
    {
      name: 'no amount yet',
      input: { ...ready, hasQuote: false },
      button: { label: 'Enter an amount', kind: 'off' },
    },
    {
      name: 'an amount whose quote is on its way',
      input: { ...ready, hasQuote: false, isQuoting: true },
      button: { label: 'Getting a quote', kind: 'off' },
    },
    {
      name: 'a quote that did not load',
      input: { ...ready, hasQuote: false, quoteFailed: true },
      button: { label: 'No quote to confirm', kind: 'off' },
    },
    { name: 'a wallet that can pay', input: ready, button: { label: 'Confirm in wallet', kind: 'sign' } },
    {
      name: 'the wallet is open',
      input: { ...ready, isSigning: true },
      button: { label: 'Waiting for your wallet', kind: 'off' },
    },
    {
      name: 'an expired quote',
      input: { ...ready, expired: true },
      button: { label: 'Quote expired, get a new one', kind: 'refresh' },
    },
    {
      name: 'a demo quote',
      input: { ...ready, isDemo: true },
      button: { label: 'Demo mode: nothing is sent', kind: 'off' },
    },
    {
      name: 'a refusal although the wallet holds enough',
      input: { ...ready, unfilled: true },
      button: { label: 'Could not fill this, try again', kind: 'refresh' },
    },
    {
      name: 'an empty wallet, before any quote',
      input: { ...ready, hasQuote: false, needs: { amount: 10, symbol: 'USDC', kind: 'cash' as const } },
      button: { label: 'Needs 10.00 USDC', kind: 'off' },
    },
    {
      name: 'an empty wallet whose quote has expired: the shortfall comes first',
      input: { ...ready, expired: true, needs: { amount: 10, symbol: 'USDC', kind: 'cash' as const } },
      button: { label: 'Needs 10.00 USDC', kind: 'off' },
    },
  ])('for $name', ({ button, input }) => {
    expect(tradeButton(input)).toEqual(button)
  })
})
