import { describe, expect, it } from 'vitest'

import { normalizeUrl } from './normalize-url'

describe('normalizeUrl', () => {
  const cnbc = 'cnbc.com/2026/12/14/india-indigo-flights-cancelled-microsoft-outage.html'

  it('keeps a fragment that is a route, which names a page of its own', () => {
    expect(normalizeUrl('https://example.com/read#/article/5')).toBe('example.com/read#/article/5')
    expect(normalizeUrl('https://example.com/read#!/a')).toBe('example.com/read#!/a')
    expect(normalizeUrl('https://example.com/read#comments')).toBe('example.com/read')
  })

  it('makes the scheme case, www, the fragment and a trailing slash irrelevant', () => {
    const links = [
      'https://www.cnbc.com/2026/12/14/india-indigo-flights-cancelled-microsoft-outage.html',
      'HTTPS://WWW.CNBC.COM/2026/12/14/india-indigo-flights-cancelled-microsoft-outage.html',
      'http://cnbc.com/2026/12/14/india-indigo-flights-cancelled-microsoft-outage.html#comments',
      'https://cnbc.com:443/2026/12/14/india-indigo-flights-cancelled-microsoft-outage.html/',
      '  https://www.cnbc.com/2026/12/14/india-indigo-flights-cancelled-microsoft-outage.html  ',
    ]
    for (const link of links) expect(normalizeUrl(link)).toBe(cnbc)
  })

  it('drops tracking parameters and keeps the others, in order', () => {
    expect(normalizeUrl('https://example.com/a?utm_source=rss&id=7&fbclid=x&UTM_Medium=m&b=2&gclid=y&mc_cid=z')).toBe(
      'example.com/a?b=2&id=7',
    )
    expect(normalizeUrl('https://example.com/a?b=2&id=7')).toBe(normalizeUrl('https://example.com/a?id=7&b=2'))
    expect(normalizeUrl('https://example.com/a?utm_source=rss')).toBe('example.com/a')
  })

  it('keeps what makes a page another page', () => {
    expect(normalizeUrl('https://example.com/A')).not.toBe(normalizeUrl('https://example.com/a'))
    expect(normalizeUrl('https://example.com/a?id=1')).not.toBe(normalizeUrl('https://example.com/a?id=2'))
    expect(normalizeUrl('https://example.com:8443/a')).toBe('example.com:8443/a')
    expect(normalizeUrl('https://a.example.com/x')).not.toBe(normalizeUrl('https://example.com/x'))
  })

  it('has no path for the root of a site', () => {
    expect(normalizeUrl('https://www.example.com/')).toBe('example.com')
  })

  it('refuses what is not an http link', () => {
    for (const text of ['', 'not a link', 'ftp://example.com/a', 'javascript:alert(1)', 'https://', 'mailto:a@b.co'])
      expect(normalizeUrl(text)).toBeNull()
  })
})
