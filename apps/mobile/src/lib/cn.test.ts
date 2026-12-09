import { describe, expect, it } from 'vitest'

import { cn } from './cn'

describe('cn', () => {
  it('keeps the text color when a custom text size follows it', () => {
    expect(cn('text-base text-app-ink', 'text-metric-lg')).toBe('text-app-ink text-metric-lg')
    expect(cn('text-base text-app-ink', 'text-metric')).toBe('text-app-ink text-metric')
  })

  it('still lets a later color replace an earlier one', () => {
    expect(cn('text-base text-app-ink', 'text-app-muted')).toBe('text-base text-app-muted')
  })

  it('lets a later radius replace a custom one', () => {
    expect(cn('rounded-card', 'rounded-control')).toBe('rounded-control')
  })

  it('skips falsy values', () => {
    expect(cn('min-h-16', false, undefined, null)).toBe('min-h-16')
  })
})
