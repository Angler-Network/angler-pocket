import { describe, expect, it } from 'vitest'

import { headlineAbout } from './story-about'

const amazon = { ticker: 'AMZN', name: 'Amazon.com, Inc.' }
const nvidia = { ticker: 'NVDA', name: 'NVIDIA Corporation' }

describe('headlineAbout', () => {
  it('drops a story that only mentions the company in a later sentence of the summary', () => {
    const story = {
      title: 'Blasts Rip Through Major Serbian Explosives Factory',
      summary_short:
        'Blasts ripped through a major explosives factory in Serbia. Amazon shares fell after the news reached markets.',
    }
    expect(headlineAbout(story, amazon)).toBeNull()
  })

  it.each([
    ['the headline', { title: 'Amazon opens a new hub', summary_short: 'The site hires 500.' }],
    ['the first sentence of the summary', { title: 'New hub opens', summary_short: 'Amazon said it will hire 500.' }],
    ['a headline in capitals', { title: 'AMAZON OPENS A NEW HUB', summary_short: null }],
  ])('keeps a story that names the company in %s', (_label, story) => {
    expect(headlineAbout(story, amazon)).not.toBeNull()
  })

  it('returns the headline cleaned', () => {
    expect(headlineAbout({ title: '*AMAZON - AMAZON OPENS A NEW HUB #AMZN', summary_short: null }, amazon)).toBe(
      'Amazon opens a new hub',
    )
  })

  it('keeps the capitals of another company that the story is tagged with', () => {
    const story = {
      title: 'TESLA AND SPACEX TERMINATE TALKS; TESLA SPECIAL COMMITTEE DISSOLVES',
      summary_short: null,
      entities: [
        { name: 'Tesla', canonical_id: 'TSLA' },
        { name: 'SpaceX', canonical_id: 'SPCX' },
      ],
    }
    expect(headlineAbout(story, { ticker: 'SPCX', name: 'SpaceX' })).toBe(
      'Tesla and SpaceX terminate talks; Tesla special committee dissolves',
    )
  })

  it('keeps a post that only the ticker of its lead cashtag names', () => {
    const story = {
      title: '$JNJ  - FY27 EPS GUIDANCE MISSES, TARGETS DOUBLE-DIGIT SALES GROWTH BY 2029',
      summary_short: 'J&J guides FY27 adjusted EPS below consensus.',
    }
    expect(headlineAbout(story, { ticker: 'JNJ', name: 'Johnson & Johnson' })).toBe(
      'FY27 EPS guidance misses, targets double-digit sales growth by 2029',
    )
  })

  it.each([
    ['a dotted initialism', 'The U.S. Commerce Department told Nvidia to stop shipments. Other firms followed.'],
    ['two initials', 'J.P. Morgan cut its target for Nvidia on Monday. Other firms followed.'],
    ['a title', 'Sen. Warren asked Nvidia about China sales. Other firms followed.'],
    ['a company suffix', 'Acme Corp. said Nvidia will supply chips. Other firms followed.'],
  ])('does not end the first sentence after %s', (_label, summary) => {
    expect(headlineAbout({ title: 'Chip curbs widen', summary_short: summary }, nvidia)).not.toBeNull()
  })

  it('ends the first sentence at a full stop that follows a word', () => {
    const story = { title: 'Chip curbs widen', summary_short: 'Curbs widen on Monday. Nvidia shares fell.' }
    expect(headlineAbout(story, nvidia)).toBeNull()
  })
})
