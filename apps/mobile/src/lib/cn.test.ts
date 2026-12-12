import { describe, expect, it } from 'vitest'

import { cn } from './cn'

describe('cn', () => {
  it('keeps the text color when a custom text size follows it', () => {
    expect(cn('text-body text-app-ink', 'text-display')).toBe('text-app-ink text-display')
    expect(cn('text-body text-app-ink', 'text-caption')).toBe('text-app-ink text-caption')
  })

  it('still lets a later color replace an earlier one', () => {
    expect(cn('text-body text-app-ink', 'text-app-muted')).toBe('text-body text-app-muted')
  })

  it('lets a later radius replace a custom one', () => {
    expect(cn('rounded-card', 'rounded-control')).toBe('rounded-control')
  })
})
