import { describe, expect, it } from 'vitest'

import { publisherOf } from './publisher'

describe('publisherOf', () => {
  it.each([
    ['the name Angler gives', { source_name: ' Reuters ', url: 'https://www.example.com/a' }, 'Reuters'],
    ['the site of the link when there is no name', { source_name: null, url: 'https://www.cnbc.com/a/b' }, 'cnbc.com'],
    ['the platform for a Telegram channel', { source_name: null, url: 'https://t.me/marketfeed/1095462' }, 'Telegram'],
    ['the platform for a post on X', { source_name: undefined, url: 'https://x.com/user/status/1' }, 'X'],
    [
      'the channel title when Angler gives it',
      { source_name: 'Walter Bloomberg', url: 'https://t.me/a/1' },
      'Walter Bloomberg',
    ],
    ['nothing when there is neither', { source_name: undefined, url: null }, null],
  ])('%s', (_label, item, expected) => {
    expect(publisherOf(item)).toBe(expected)
  })
})
