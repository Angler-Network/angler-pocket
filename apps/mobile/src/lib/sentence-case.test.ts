import { describe, expect, it } from 'vitest'

import { sentenceCaseHeadline } from './sentence-case'

describe('sentenceCaseHeadline', () => {
  it.each([
    [
      'a wire headline in capitals keeps the names that the summary spells',
      'HOUSE NDAA TO BLOCK NVIDIA BLACKWELL CHINA SALES FOR 18 MONTHS ...',
      ['House NDAA would block Nvidia Blackwell chip sales to China for 18 months.', 'NVDA', 'NVIDIA'],
      'House NDAA to block NVIDIA Blackwell China sales for 18 months ...',
    ],
    [
      'a headline in normal case is not touched',
      'Nvidia shares slip after report on export curbs',
      ['Nvidia shares slip.'],
      'Nvidia shares slip after report on export curbs',
    ],
    ['a short headline is not touched', 'AI BOOM', [], 'AI BOOM'],
    [
      'a word that only starts a sentence in the summary is not capitalised in the middle',
      'SALES OF CHIPS RISE AS DEMAND GROWS',
      ['Demand grows. Sales of chips rise.'],
      'Sales of chips rise as demand grows',
    ],
  ])('%s', (_name, title, reference, expected) => {
    expect(sentenceCaseHeadline(title, reference)).toBe(expected)
  })
})
