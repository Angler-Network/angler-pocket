import { describe, expect, it } from 'vitest'

import { routeForNotification } from './notification-route'

const MINT = 'So11111111111111111111111111111111111111112'
const story = { storyId: 'n1', mint: MINT }
const token = { mint: MINT }

describe('routeForNotification', () => {
  // A wrong screen here is the user's money: a Sell button must never open a buy, and a button never opens a token.
  it.each([
    ['buy', story, { pathname: '/swap/[id]', params: { id: 'n1', side: 'buy', prepared: '1' } }],
    ['sell', story, { pathname: '/swap/[id]', params: { id: 'n1', side: 'sell', prepared: '1' } }],
    ['expo.modules.notifications.actions.DEFAULT', story, { pathname: '/after-hours/[id]', params: { id: 'n1' } }],
    ['expo.modules.notifications.actions.DEFAULT', token, { pathname: '/token/[mint]', params: { mint: MINT } }],
    ['buy', token, null],
    ['sell', {}, null],
    ['expo.modules.notifications.actions.DEFAULT', { mint: 'not an address' }, null],
  ])('action %s with %j goes to %j', (action, data, route) => {
    expect(routeForNotification(action, data)).toEqual(route)
  })
})
