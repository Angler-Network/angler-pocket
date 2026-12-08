import { describe, expect, it } from 'vitest'

import { newsItemSchema } from './schemas'

const item = {
  id: '1',
  title: 't',
  summary: null,
  source: null,
  coins: [],
  importance: 10,
  publishedAt: '2026-12-08T10:00:00.000Z',
  reaction: null,
}

// The app opens these links, so a link of another scheme (script, data, a file) must never get as far as a screen.
describe('the link of a news item', () => {
  it('is an http or https link, or none', () => {
    expect(newsItemSchema.safeParse({ ...item, url: 'https://example.com/a' }).success).toBe(true)
    expect(newsItemSchema.safeParse({ ...item, url: null }).success).toBe(true)
  })

  it.each(['javascript:alert(1)', 'data:text/html,x', 'file:///etc/passwd', 'intent://x#Intent;end'])(
    'is never %s',
    (url) => {
      expect(newsItemSchema.safeParse({ ...item, url }).success).toBe(false)
    },
  )
})
