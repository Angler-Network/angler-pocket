import { describe, expect, it } from 'vitest'

import { sentenceCaseHeadline } from './sentence-case'

describe('sentenceCaseHeadline', () => {
  it.each([
    [
      'a wire headline in capitals keeps the names that the summary spells',
      'HOUSE NDAA TO BLOCK NVIDIA BLACKWELL CHINA SALES FOR 18 MONTHS ...',
      {
        prose: ['House NDAA would block Nvidia Blackwell chip sales to China for 18 months.'],
        names: ['NVDA', 'NVIDIA'],
      },
      'House NDAA to block NVIDIA Blackwell China sales for 18 months ...',
    ],
    [
      'a headline with no capital at all gets one',
      'nasdaq adds anthropic to the nasdaq-100 index',
      { prose: ['Nasdaq said Anthropic joins.'], names: ['Anthropic PBC'] },
      'Nasdaq adds Anthropic to the nasdaq-100 index',
    ],
    [
      'a company name at the start of a sentence keeps its capital in the middle of a headline',
      'RECALLS HIT TESLA MODELS AGAIN',
      { names: ['Tesla, Inc.'] },
      'Recalls hit Tesla models again',
    ],
    [
      'a short word in capitals with no vowel is an acronym',
      'META EMPLOYEES TEST PREDICTION-MARKET APP: WSJ',
      {},
      'Meta employees test prediction-market app: WSJ',
    ],
    [
      'a headline in normal case is not touched',
      'Nvidia shares slip after report on export curbs',
      { prose: ['Nvidia shares slip.'] },
      'Nvidia shares slip after report on export curbs',
    ],
    ['a short headline is not touched', 'AI BOOM', {}, 'AI BOOM'],
    [
      'a word that only starts a sentence in the summary is not capitalised in the middle',
      'SALES OF CHIPS RISE AS DEMAND GROWS',
      { prose: ['Demand grows. Sales of chips rise.'] },
      'Sales of chips rise as demand grows',
    ],
  ])('%s', (_name, title, evidence, expected) => {
    expect(sentenceCaseHeadline(title, evidence)).toBe(expected)
  })
})
