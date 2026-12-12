import { describe, expect, it } from 'vitest'

import { searchQuery } from './stock-search'

const LIMITS = { minLength: 1, maxLength: 40 }
const ask = (text: string) => searchQuery(text, LIMITS)

describe('searchQuery', () => {
  it('asks nothing for an empty field or spaces', () => {
    expect(ask('')).toBeNull()
    expect(ask('   ')).toBeNull()
  })

  it('asks for one character, trimmed', () => {
    expect(ask('a')).toBe('a')
    expect(ask('  tesla ')).toBe('tesla')
  })

  it('asks for no more than the backend takes, never ending on the space that the cut leaves', () => {
    const long = `${'a'.repeat(39)} bbbbbb`
    expect(ask(long)).toBe('a'.repeat(39))
    expect(ask('x'.repeat(60))).toHaveLength(40)
  })
})
