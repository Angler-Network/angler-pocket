import { describe, expect, it } from 'vitest'

import { quoteAgeLine, slippageText } from './quote-terms'

describe('slippageText', () => {
  it('turns basis points into the percent the wallet shows', () => {
    expect(slippageText(50)).toBe('0.50%')
    expect(slippageText(125)).toBe('1.25%')
  })
})

describe('quoteAgeLine', () => {
  it('counts the age up and the validity down', () => {
    expect(quoteAgeLine(30, 30)).toBe('Quoted 0 s ago · valid for 30 s')
    expect(quoteAgeLine(30, 18)).toBe('Quoted 12 s ago · valid for 18 s')
  })

  it('says so when the quote ran out', () => {
    expect(quoteAgeLine(30, 0)).toBe('Quote expired. Refresh it before you confirm.')
  })
})
