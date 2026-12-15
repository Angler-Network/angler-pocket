import { describe, expect, it } from 'vitest'

import { testConfig } from '../../test-support/helpers'
import { byteRange } from './byte-range'
import { demoSectionHtml, embedUrl } from './demo-video'

const { embeds } = testConfig.landing

describe('the demo video of the landing page', () => {
  it('embeds a YouTube or Vimeo watch link through the player URL', () => {
    expect(embedUrl('https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=5s', embeds)).toBe(`${embeds.youtube}dQw4w9WgXcQ`)
    expect(embedUrl('https://youtu.be/dQw4w9WgXcQ', embeds)).toBe(`${embeds.youtube}dQw4w9WgXcQ`)
    expect(embedUrl('https://m.youtube.com/watch?v=dQw4w9WgXcQ', embeds)).toBe(`${embeds.youtube}dQw4w9WgXcQ`)
    expect(embedUrl('https://vimeo.com/123456789', embeds)).toBe(`${embeds.vimeo}123456789`)
  })

  // A page that only looks like a video link must not end up in a frame of the page.
  it('does not embed any other page', () => {
    expect(embedUrl('https://video.example.test/watch?v=dQw4w9WgXcQ', embeds)).toBeNull()
    expect(embedUrl('https://www.youtube.com/watch?v=not-an-id', embeds)).toBeNull()
    expect(embedUrl('https://www.youtube.com/channel/abc', embeds)).toBeNull()
    expect(embedUrl('https://vimeo.com/channels/staff', embeds)).toBeNull()
  })

  it('has no section without a video, a player for YouTube, and a link card for another host', () => {
    expect(demoSectionHtml(undefined, embeds)).toBe('')
    expect(demoSectionHtml('https://youtu.be/dQw4w9WgXcQ', embeds)).toContain(
      `<iframe src="${embeds.youtube}dQw4w9WgXcQ"`,
    )
    const card = demoSectionHtml('https://video.example.test/watch?a=1&b=2', embeds)
    expect(card).not.toContain('<iframe')
    expect(card).toContain('href="https://video.example.test/watch?a=1&#38;b=2"')
  })
})

describe('a byte range of a landing file', () => {
  it('reads the forms a video player sends', () => {
    expect(byteRange('bytes=0-', 1000)).toEqual({ start: 0, end: 999 })
    expect(byteRange('bytes=100-199', 1000)).toEqual({ start: 100, end: 199 })
    expect(byteRange('bytes=900-5000', 1000)).toEqual({ start: 900, end: 999 })
    expect(byteRange('bytes=-100', 1000)).toEqual({ start: 900, end: 999 })
  })

  it('serves the whole file for no range or several, and refuses a range past the end', () => {
    expect(byteRange(undefined, 1000)).toBeNull()
    expect(byteRange('bytes=0-1,5-6', 1000)).toBeNull()
    expect(byteRange('bytes=1000-', 1000)).toBe('unsatisfiable')
  })
})
