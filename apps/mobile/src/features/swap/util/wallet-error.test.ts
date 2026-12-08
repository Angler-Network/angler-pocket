import { describe, expect, it } from 'vitest'

import { classifyWalletError, FeePayerMismatchError } from './wallet-error'

describe('classifyWalletError', () => {
  it('reads a declined prompt and a left wallet app as cancelled, by code', () => {
    expect(classifyWalletError(Object.assign(new Error('declined'), { code: -3 }))).toBe('cancelled')
    expect(classifyWalletError(Object.assign(new Error('closed'), { code: 'ERROR_ASSOCIATION_CANCELLED' }))).toBe(
      'cancelled',
    )
  })

  it('reads a failed authorization as a decline on the connect prompt only', () => {
    const declined = Object.assign(new Error('-1/authorization request failed'), { code: -1 })
    expect(classifyWalletError(declined, 'connect')).toBe('cancelled')
    expect(classifyWalletError(declined)).toBe('other')
    expect(classifyWalletError(Object.assign(new Error('not submitted'), { code: -4 }), 'connect')).toBe('other')
  })

  it('names a transaction for another wallet, and treats everything else as other', () => {
    expect(classifyWalletError(new FeePayerMismatchError())).toBe('wrong_wallet')
    expect(classifyWalletError(Object.assign(new Error('not submitted'), { code: -4 }))).toBe('other')
    expect(classifyWalletError(new Error('boom'))).toBe('other')
    expect(classifyWalletError('text')).toBe('other')
  })
})
