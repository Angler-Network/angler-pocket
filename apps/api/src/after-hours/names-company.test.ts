import { describe, expect, it } from 'vitest'

import type { EquityEntity } from './equity-news'
import { namesCompany } from './names-company'
import { publisherOf } from './publisher'

const entity = (name: string, ticker: string): EquityEntity => ({
  type: 'equity',
  name,
  canonical_id: ticker,
  role: 'primary',
  confidence: 0.99,
})

describe('namesCompany', () => {
  it.each([
    ['the name without its legal suffix', 'Tesla ends talks to buy SpaceX', null, entity('Tesla, Inc.', 'TSLA'), true],
    ['the ticker in capitals', 'AMD jumps on a new chip', null, entity('Advanced Micro Devices', 'AMD'), true],
    ['a name in a headline in capitals', 'TESLA ENDS TALKS TO BUY SPACEX', null, entity('Tesla, Inc.', 'TSLA'), true],
    [
      'the name only in the summary',
      'Chip sales face a ban',
      'Nvidia said it would comply.',
      entity('NVIDIA Corporation', 'NVDA'),
      true,
    ],
    [
      'a story on AI rules that only tags the company',
      'EU agrees new rules for AI models',
      'Rules apply from 2027.',
      entity('Microsoft Corporation', 'MSFT'),
      false,
    ],
    [
      'a word that merely contains the ticker',
      'Gamma rays hit the Pacific',
      null,
      entity('Amazon.com, Inc.', 'AMZ'),
      false,
    ],
  ])('%s', (_label, title, summary, company, expected) => {
    expect(namesCompany({ title, summary_short: summary }, company)).toBe(expected)
  })
})

describe('publisherOf', () => {
  it.each([
    ['the name Angler gives', { source_name: ' Reuters ', url: 'https://www.example.com/a' }, 'Reuters'],
    ['the site of the link when there is no name', { source_name: null, url: 'https://www.cnbc.com/a/b' }, 'cnbc.com'],
    ['nothing when there is neither', { source_name: undefined, url: null }, null],
  ])('%s', (_label, item, expected) => {
    expect(publisherOf(item)).toBe(expected)
  })
})
