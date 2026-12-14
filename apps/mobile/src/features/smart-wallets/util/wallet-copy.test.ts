import { describe, expect, it } from 'vitest'

import { walletsStatus } from './wallet-copy'

describe('walletsStatus', () => {
  it('says nothing for none and counts the rest', () => {
    expect(walletsStatus(0)).toBeNull()
    expect(walletsStatus(1)).toBe('Following 1 wallet')
    expect(walletsStatus(3)).toBe('Following 3 wallets')
  })
})
