import { describe, expect, it } from 'vitest'

import { namesCompany } from './names-company'

describe('namesCompany', () => {
  it.each([
    ['the name without its legal suffix', 'Tesla ends talks to buy SpaceX', 'Tesla, Inc.', 'TSLA', true],
    ['the ticker in capitals', 'AMD jumps on a new chip', 'Advanced Micro Devices', 'AMD', true],
    ['a name in capitals', 'TESLA ENDS TALKS TO BUY SPACEX', 'Tesla, Inc.', 'TSLA', true],
    ['another company', 'EU agrees new rules for AI models', 'Microsoft Corporation', 'MSFT', false],
    ['a word that merely contains the ticker', 'Gamma rays hit the Pacific', 'Amazon.com, Inc.', 'AMZ', false],
  ])('%s', (_label, text, name, ticker, expected) => {
    expect(namesCompany(text, { name, ticker })).toBe(expected)
  })
})
