import { describe, expect, it } from 'vitest'

import { headlineAbout } from './story-about'

const amazon = { ticker: 'AMZN', name: 'Amazon.com, Inc.' }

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
      entities: [{ name: 'Tesla' }, { name: 'SpaceX' }],
    }
    expect(headlineAbout(story, { ticker: 'SPCX', name: 'SpaceX' })).toBe(
      'Tesla and SpaceX terminate talks; Tesla special committee dissolves',
    )
  })
})
