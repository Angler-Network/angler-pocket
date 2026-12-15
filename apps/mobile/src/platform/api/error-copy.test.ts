import { describe, expect, it } from 'vitest'

import { errorCopy, isLoadFailure } from './error-copy'

describe('errorCopy', () => {
  // A failed load names what did not load and the next step; the dead-server check of the app looks for that step.
  it.each([
    [{ kind: 'network' } as const, 'Cannot reach the server. Check your connection and try again.'],
    [{ kind: 'upstream_unavailable' } as const, 'Our data provider did not answer. Try again in a moment.'],
    [{ kind: 'http', status: 502 } as const, 'The server could not send it. Try again in a moment.'],
  ])('names what did not load for %j', (error, description) => {
    expect(errorCopy(error, 'Stocks')).toEqual({ title: 'Stocks did not load', description })
    expect(isLoadFailure(error)).toBe(true)
  })

  it('says what is wrong with a refused request, whatever was asked for', () => {
    expect(errorCopy({ kind: 'no_route' }, 'The quote').title).toBe('No route for this trade')
    expect(isLoadFailure({ kind: 'no_route' })).toBe(false)
  })
})
