import { describe, expect, it } from 'vitest'

import { withAlpha } from './color'

describe('withAlpha', () => {
  it('rebuilds a space-separated rgb() token', () => {
    expect(withAlpha('rgb(19 35 58)', 0.045)).toBe('rgba(19, 35, 58, 0.045)')
  })

  it('accepts comma-separated and hex colors', () => {
    expect(withAlpha('rgb(38, 166, 154)', 0.5)).toBe('rgba(38, 166, 154, 0.5)')
    expect(withAlpha('#26a69a', 0.5)).toBe('rgba(38, 166, 154, 0.5)')
  })

  it('leaves a color it cannot read alone', () => {
    expect(withAlpha('transparent', 0.5)).toBe('transparent')
  })
})
