import { describe, expect, it } from 'vitest'

import { learnWordCasing, sentenceCaseHeadline } from './sentence-case'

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

describe('without evidence', () => {
  it.each([
    ['dotted initials', 'THE U.S. AND J.P. MORGAN CUT TARGETS', 'The U.S. and J.P. morgan cut targets'],
    [
      'codes with a digit or an ampersand',
      'J&J SEES FY27 EPS OF $10.90 AND Q3 SALES UP',
      'J&J sees FY27 eps of $10.90 and Q3 sales up',
    ],
    ['a short word with no vowel', 'WSJ SAYS CNBC AND TSMC AGREE ON TERMS', 'WSJ says CNBC and TSMC agree on terms'],
    [
      'a short word with a vowel, which may be plain',
      'NVIDIA CEO SAYS AI DEMAND IS STRONG',
      'Nvidia ceo says ai demand is strong',
    ],
  ])('%s', (_name, title, expected) => {
    expect(sentenceCaseHeadline(title)).toBe(expected)
  })
})

describe('learnWordCasing', () => {
  const learned = learnWordCasing({
    headlines: ['Nvidia CEO Says Demand Holds', 'SHOUTING HEADLINE ABOUT SALES', 'Falls Short On Sales'],
    names: ['NVIDIA Corporation', 'NVDA'],
    prose: ['The House NDAA would block sales. Shares fell as sales slowed.'],
  })

  it('gives acronyms of normal-case headlines, names and words of summaries back to a headline in capitals', () => {
    expect(sentenceCaseHeadline('NVIDIA CEO SAYS HOUSE NDAA HURTS SALES', { learned })).toBe(
      'NVIDIA CEO says House NDAA hurts sales',
    )
  })

  it('learns nothing from a text in capitals or from a word that also appears in lower case', () => {
    expect(learned.get('shouting')).toBeUndefined()
    expect(learned.get('sales')).toBeUndefined()
    expect(learned.get('falls')).toBeUndefined()
  })
})
