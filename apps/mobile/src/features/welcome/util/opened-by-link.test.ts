import { describe, expect, it } from 'vitest'

import { openedByLink } from './opened-by-link'

const SCHEME = 'anglerpocket://'

describe('openedByLink', () => {
  it.each([
    ['a plain launch', null, false, false],
    ['a link of the app', 'anglerpocket://after-hours/n1', false, true],
    ['the launcher of the development build', 'exp+angler-pocket://expo-development-client/?url=x', false, false],
    ['a link of another app', 'https://example.com/anglerpocket://', false, false],
    ['a tap on a notification', null, true, true],
  ])('%s', (_name, url, tapped, expected) => {
    expect(openedByLink(url, SCHEME, tapped)).toBe(expected)
  })
})
