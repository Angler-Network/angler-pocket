import { describe, expect, it } from 'vitest'

import { connectFailureMessage } from './connect-failure'

describe('connectFailureMessage', () => {
  it('stays silent when the user declines the connect prompt', () => {
    expect(connectFailureMessage({ code: -1, message: 'declined' })).toBeNull()
  })

  it('stays silent when the user leaves the wallet before it opens', () => {
    expect(connectFailureMessage({ code: 'ERROR_ASSOCIATION_CANCELLED' })).toBeNull()
    expect(connectFailureMessage(new Error('Local association cancelled by user'))).toBeNull()
  })

  it('gives the reason of a wallet error', () => {
    expect(connectFailureMessage({ code: -32_603, message: 'Internal error during authorize: -1234' })).toBe(
      'The wallet could not connect: Internal error during authorize: -1234',
    )
  })

  it('asks to try again when there is no reason', () => {
    expect(connectFailureMessage({})).toBe('The wallet could not connect. Try again.')
  })
})
