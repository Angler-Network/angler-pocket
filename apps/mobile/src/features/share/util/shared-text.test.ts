import { describe, expect, it } from 'vitest'

import { sharedTextOf } from './shared-text'

describe('sharedTextOf', () => {
  it.each([
    ['keeps the text of a share', 'NVDA beats estimates', 'NVDA beats estimates'],
    ['puts lines and runs of spaces on one line', '  NVDA\n\nbeats   estimates ', 'NVDA beats estimates'],
    ['cuts a long text without a space at the end', 'NVDA beats estimates and more', 'NVDA beats estimates'],
    ['has none for blank text', ' \n ', null],
    ['has none for no text', null, null],
  ])('%s', (_name, text, expected) => {
    expect(sharedTextOf(text, 20)).toBe(expected)
  })
})
