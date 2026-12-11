import { describe, expect, it } from 'vitest'

import { describeConnectFailure } from './connect-failure'

describe('describeConnectFailure', () => {
  it('says the connection was cancelled when the user declines the connect prompt', () => {
    expect(describeConnectFailure({ code: -1, message: 'declined' })).toEqual({
      kind: 'cancelled',
      message: 'Connection cancelled',
    })
  })

  it('says the connection was cancelled when the user leaves the wallet before it opens', () => {
    expect(describeConnectFailure({ code: 'ERROR_ASSOCIATION_CANCELLED' }).kind).toBe('cancelled')
    expect(describeConnectFailure(new Error('Local association cancelled by user')).kind).toBe('cancelled')
  })

  it('gives the reason of a wallet error', () => {
    expect(describeConnectFailure({ code: -32_603, message: 'Internal error during authorize: -1234' })).toEqual({
      kind: 'failed',
      message: 'The wallet could not connect: Internal error during authorize: -1234',
    })
  })

  it('drops the numeric code the adapter puts before the message', () => {
    expect(
      describeConnectFailure(new Error("-32603/Error while processing authorization request: 'Internal error'"))
        .message,
    ).toBe("The wallet could not connect: Error while processing authorization request: 'Internal error'")
  })

  it('asks to try again when there is no reason', () => {
    expect(describeConnectFailure({}).message).toBe('The wallet could not connect. Try again.')
  })
})
