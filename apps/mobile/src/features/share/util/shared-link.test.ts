import { describe, expect, it } from 'vitest'

import { firstLinkIn } from './shared-link'

describe('firstLinkIn', () => {
  it.each([
    ['a bare link', 'https://www.cnbc.com/2026/12/14/a.html', 'https://www.cnbc.com/2026/12/14/a.html'],
    [
      'a link after the headline, as an app shares it',
      "India's largest airline cancels flights https://www.cnbc.com/2026/12/14/a.html",
      'https://www.cnbc.com/2026/12/14/a.html',
    ],
    ['a link in a sentence', 'Read (https://example.com/a?id=1&b=2).', 'https://example.com/a?id=1&b=2'],
    ['the first of two links', 'http://a.example/x and https://b.example/y', 'http://a.example/x'],
    ['a link in capitals', 'HTTPS://EXAMPLE.COM/A', 'HTTPS://EXAMPLE.COM/A'],
    ['a link after a line break', 'Title\nhttps://example.com/a\n', 'https://example.com/a'],
  ])('finds %s', (_name, text, expected) => {
    expect(firstLinkIn(text)).toBe(expected)
  })

  it.each([
    ['no link', 'NVDA beats estimates'],
    ['a link of another scheme', 'ftp://example.com/a'],
    ['a scheme with nothing after it', 'see https:// for more'],
    ['no text', ''],
  ])('has none for %s', (_name, text) => {
    expect(firstLinkIn(text)).toBeNull()
  })
})
