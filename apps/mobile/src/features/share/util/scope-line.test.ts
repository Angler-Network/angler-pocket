import { describe, expect, it } from 'vitest'

import { scopeLine } from './scope-line'

describe('scopeLine', () => {
  it('names the hours and the language that the answer covers', () => {
    expect(scopeLine({ hours: 48, language: 'en' })).toBe(
      'Searched the last 48 h of news (en) for stories about listed stocks.',
    )
  })
})
