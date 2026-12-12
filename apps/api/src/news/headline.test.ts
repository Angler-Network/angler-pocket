import { learnWordCasing } from '@angler-pocket/shared'
import { describe, expect, it } from 'vitest'

import { cleanHeadline } from './headline'

const anthropic = { ticker: 'ANT', name: 'Anthropic PBC' }
const coreweave = { ticker: 'CRWV', name: 'CoreWeave, Inc.' }
const wireLine =
  '*NASDAQ - ANTHROPIC INCLUDED IN NASDAQ-100 INDEX *NASDAQ - COREWEAVE REMOVED FROM NASDAQ-100 INDEX #ANT • #CRWV ...'
const wireSummary = 'Nasdaq said Anthropic was included in the Nasdaq-100 index and CoreWeave was removed.'

describe('cleanHeadline', () => {
  it.each([
    ['the item of a wire line that names the first company', anthropic, 'Anthropic included in Nasdaq-100 index'],
    ['the item of a wire line that names the second company', coreweave, 'CoreWeave removed from Nasdaq-100 index'],
  ])('keeps %s, with no mark, label, hashtag or capitals', (_label, company, expected) => {
    expect(cleanHeadline(wireLine, { company, summary: wireSummary })).toBe(expected)
  })

  it('puts a headline in capitals in sentence case and keeps what the summary spells', () => {
    expect(
      cleanHeadline('HOUSE NDAA TO BLOCK NVIDIA BLACKWELL CHINA SALES FOR 18 MONTHS ...', {
        company: { ticker: 'NVDA', name: 'NVIDIA Corporation' },
        summary: 'House NDAA would block Nvidia Blackwell chip sales to China for 18 months.',
      }),
    ).toBe('House NDAA to block NVIDIA Blackwell China sales for 18 months')
  })

  it('puts a headline in lower case in sentence case', () => {
    expect(
      cleanHeadline('apple unveils new vision headset in cupertino', {
        company: { ticker: 'AAPL', name: 'Apple Inc.' },
      }),
    ).toBe('Apple unveils new vision headset in cupertino')
  })

  it('keeps the evidence words of a headline in capitals: the acronyms of the feed, dotted initials and codes', () => {
    const learned = learnWordCasing({ headlines: ['Huang Says CEO Pay Is Fair', 'AI chip demand holds'] })
    expect(cleanHeadline('NVIDIA CEO SAYS AI DEMAND IS STRONG IN THE U.S. AND Q3 GUIDANCE', { learned })).toBe(
      'Nvidia CEO says AI demand is strong in the U.S. and Q3 guidance',
    )
  })

  it('strips a link at the end', () => {
    expect(cleanHeadline('TESLA STOCK RISES ON DELIVERY BEAT https://t.co/abc123')).toBe(
      'Tesla stock rises on delivery beat',
    )
  })

  it('strips the source label of a wire line in lower case, and keeps a name in front of a dash', () => {
    expect(cleanHeadline('*nasdaq - Anthropic included in Nasdaq-100 index')).toBe(
      'Anthropic included in Nasdaq-100 index',
    )
    expect(cleanHeadline('*Tesla - what the delivery numbers say')).toBe('Tesla - what the delivery numbers say')
  })

  it('keeps the ellipsis of a line that Angler cut in the middle of a word, and drops a spaced one', () => {
    expect(cleanHeadline('Chip sales face a ban for 18 MONTH…')).toBe('Chip sales face a ban for 18 MONTH…')
    expect(cleanHeadline('Chip sales face a ban for 18 months ...')).toBe('Chip sales face a ban for 18 months')
  })

  it.each([
    [
      'a trailing cashtag and channel handle',
      'Meta pushes back its smartwatch to 2027 - the Information. $META\n(@BreakingMarketNews)',
      'Meta pushes back its smartwatch to 2027 - the Information.',
    ],
    [
      'a leading cashtag',
      '$META | Ofcom fines Meta for wrong information in WhatsApp probe ...',
      'Ofcom fines Meta for wrong information in WhatsApp probe',
    ],
    [
      'a headline in normal case with a price',
      'Meta cut to $815 from $892 at UBS',
      'Meta cut to $815 from $892 at UBS',
    ],
  ])('%s', (_label, title, expected) => {
    expect(cleanHeadline(title)).toBe(expected)
  })
})
